/**
 * Bootstraps and shuts down a microservice — configuration, connection pools, health checks — through one container.
 */

import { Container, inject, injectable, Module, token, validate } from "@codefast/di";

import { ClockToken, SimulatedClock } from "#examples/support/clock";
import type { Clock } from "#examples/support/clock";
import { IdSourceToken, SeededIdSource } from "#examples/support/ids";
import type { IdSource } from "#examples/support/ids";
import { banner } from "#examples/support/log";

// ── Tokens ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const ServiceConfigToken = token<ServiceConfig>("production-microservice:ServiceConfig");
const DatabasePoolToken = token<DatabasePool>("production-microservice:DatabasePool");
const RedisClientToken = token<RedisClient>("production-microservice:RedisClient");
const JobQueueToken = token<JobQueue>("production-microservice:JobQueue");
const JobWorkerToken = token<JobWorker>("production-microservice:JobWorker");
const HealthRegistryToken = token<HealthRegistry>("production-microservice:HealthRegistry");
const HttpServerToken = token<HttpServer>("production-microservice:HttpServer");
const JobRepositoryToken = token<JobRepository>("production-microservice:JobRepository");
const JobServiceToken = token<JobService>("production-microservice:JobService");
const MetricsCollectorToken = token<MetricsCollector>("production-microservice:MetricsCollector");

// ── Domain types ─────────────────────────────────────────────────────────────────────────────────────────────────────

interface ServiceConfig {
  readonly port: number;
  readonly databaseUrl: string;
  readonly redisUrl: string;
  readonly workerConcurrency: number;
  readonly serviceName: string;
  readonly version: string;
}

interface HealthCheckResult {
  readonly status: "healthy" | "degraded" | "unhealthy";
  readonly latencyMs: number;
  readonly detail?: string;
}

interface HealthReport {
  readonly status: "healthy" | "degraded" | "unhealthy";
  readonly service: string;
  readonly version: string;
  readonly uptimeSeconds: number;
  readonly checks: Record<string, HealthCheckResult>;
}

interface Job {
  readonly id: string;
  readonly type: string;
  readonly payload: unknown;
  readonly status: "pending" | "running" | "completed" | "failed";
  readonly createdAt: Date;
  readonly completedAt?: Date;
  readonly error?: string;
}

// ── Infrastructure: DatabasePool ─────────────────────────────────────────────────────────────────────────────────────

interface DatabasePool {
  query<Row>(sql: string, parameters?: Array<unknown>): Promise<Array<Row>>;
  healthCheck(): Promise<HealthCheckResult>;
  close(): Promise<void>;
}

class PostgresDatabasePool implements DatabasePool {
  #connected = false;
  #connectedAt = 0;
  #queryCount = 0;

  constructor(
    private readonly connectionString: string,
    private readonly maxConnections: number,
    private readonly clock: Clock,
  ) {}

  static async connect(connectionString: string, maxConnections: number, clock: Clock): Promise<PostgresDatabasePool> {
    const pool = new PostgresDatabasePool(connectionString, maxConnections, clock);
    await clock.sleep(30); // simulate connection handshake
    pool.#connected = true;
    pool.#connectedAt = clock.now();
    return pool;
  }

  async query<Row>(sql: string, parameters?: Array<unknown>): Promise<Array<Row>> {
    if (!this.#connected) {
      throw new Error("Database pool is closed");
    }
    this.#queryCount++;
    await this.clock.sleep(5);
    const parameterInfo = parameters?.length ? ` [$${parameters.join(", $")}]` : "";
    console.log(`    [DB] query #${this.#queryCount}: ${sql.slice(0, 60)}${parameterInfo}`);
    return [] as Array<Row>;
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const start = this.clock.now();
    if (!this.#connected) {
      return { status: "unhealthy", latencyMs: 0, detail: "pool closed" };
    }
    await this.clock.sleep(2);
    const now = this.clock.now();
    return { status: "healthy", latencyMs: now - start, detail: `up ${now - this.#connectedAt}ms` };
  }

  async close(): Promise<void> {
    await this.clock.sleep(20);
    this.#connected = false;
    console.log(`    [DB] pool closed after ${this.#queryCount} queries`);
  }
}

// ── Infrastructure: RedisClient ──────────────────────────────────────────────────────────────────────────────────────

interface RedisClient {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string, exSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  healthCheck(): Promise<HealthCheckResult>;
  quit(): Promise<void>;
}

class StubRedisClient implements RedisClient {
  #connected = true;
  readonly #store = new Map<string, { value: string; expiresAt?: number }>();
  readonly #url: string;
  readonly #clock: Clock;

  private constructor(url: string, clock: Clock) {
    this.#url = url;
    this.#clock = clock;
  }

  static async connect(redisUrl: string, clock: Clock): Promise<StubRedisClient> {
    await clock.sleep(15);
    const client = new StubRedisClient(redisUrl, clock);
    console.log(`    [Redis] connected to ${client.#url}`);
    return client;
  }

  async get(key: string): Promise<string | undefined> {
    const entry = this.#store.get(key);
    if (!entry) {
      return undefined;
    }
    if (entry.expiresAt && this.#clock.now() > entry.expiresAt) {
      this.#store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  async set(key: string, value: string, exSeconds?: number): Promise<void> {
    this.#store.set(
      key,
      exSeconds !== undefined ? { value, expiresAt: this.#clock.now() + exSeconds * 1000 } : { value },
    );
  }

  async del(key: string): Promise<void> {
    this.#store.delete(key);
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const start = this.#clock.now();
    if (!this.#connected) {
      return { status: "unhealthy", latencyMs: 0, detail: "disconnected" };
    }
    await this.#clock.sleep(1);
    return { status: "healthy", latencyMs: this.#clock.now() - start };
  }

  async quit(): Promise<void> {
    this.#connected = false;
    console.log("    [Redis] connection closed");
  }
}

// ── Infrastructure: JobQueue + JobWorker ─────────────────────────────────────────────────────────────────────────────

interface JobQueue {
  enqueue(type: string, payload: unknown): Promise<Job>;
  job(id: string): Promise<Job | undefined>;
  size(): number;
}

interface JobWorker {
  start(): void;
  stop(): Promise<void>;
  processedCount(): number;
}

type JobHandler = (job: Job) => Promise<void>;

class InMemoryJobQueue implements JobQueue {
  readonly #jobs = new Map<string, Job>();
  readonly #pending: Array<Job> = [];
  readonly #handlers = new Map<string, JobHandler>();

  constructor(
    private readonly clock: Clock,
    private readonly ids: IdSource,
  ) {}

  registerHandler(type: string, handler: JobHandler): void {
    this.#handlers.set(type, handler);
  }

  async enqueue(type: string, payload: unknown): Promise<Job> {
    const job: Job = {
      id: this.ids.next("job_", 4),
      type,
      payload,
      status: "pending",
      createdAt: this.clock.date(),
    };
    this.#jobs.set(job.id, job);
    this.#pending.push(job);
    return job;
  }

  async job(id: string): Promise<Job | undefined> {
    return this.#jobs.get(id);
  }

  size(): number {
    return this.#pending.length;
  }

  dequeue(): Job | undefined {
    return this.#pending.shift();
  }

  updateJob(id: string, updates: Partial<Job>): void {
    const existingJob = this.#jobs.get(id);
    if (existingJob) {
      this.#jobs.set(id, { ...existingJob, ...updates });
    }
  }
}

class PollingJobWorker implements JobWorker {
  #running = false;
  #processed = 0;
  #polling: Promise<void> = Promise.resolve();

  constructor(
    private readonly queue: InMemoryJobQueue,
    private readonly concurrency: number,
    private readonly clock: Clock,
  ) {}

  start(): void {
    this.#running = true;
    this.#polling = this.#pollEvery(50);
    console.log(`    [Worker] started (concurrency: ${this.concurrency})`);
  }

  async #pollEvery(intervalMs: number): Promise<void> {
    while (this.#running) {
      await this.clock.sleep(intervalMs);
      await this.#poll();
    }
  }

  async #poll(): Promise<void> {
    if (!this.#running) {
      return;
    }
    const job = this.queue.dequeue();
    if (!job) {
      return;
    }

    this.queue.updateJob(job.id, { status: "running" });
    try {
      await this.clock.sleep(20); // simulate job processing
      this.queue.updateJob(job.id, { status: "completed", completedAt: this.clock.date() });
      this.#processed++;
      console.log(`    [Worker] completed job ${job.id} (type: ${job.type})`);
    } catch (error) {
      this.queue.updateJob(job.id, {
        status: "failed",
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  async stop(): Promise<void> {
    this.#running = false;
    await this.#polling;
    // Drain remaining jobs
    while (this.queue.size() > 0) {
      await this.#poll();
    }
    console.log(`    [Worker] stopped after processing ${this.#processed} jobs`);
  }

  processedCount(): number {
    return this.#processed;
  }
}

// ── Infrastructure: HealthRegistry ───────────────────────────────────────────────────────────────────────────────────

interface HealthRegistry {
  register(name: string, check: () => Promise<HealthCheckResult>): void;
  runChecks(): Promise<HealthReport>;
}

class ServiceHealthRegistry implements HealthRegistry {
  readonly #checks = new Map<string, () => Promise<HealthCheckResult>>();
  readonly #startedAt: number;

  constructor(
    private readonly config: ServiceConfig,
    private readonly clock: Clock,
  ) {
    this.#startedAt = clock.now();
  }

  register(name: string, check: () => Promise<HealthCheckResult>): void {
    this.#checks.set(name, check);
  }

  async runChecks(): Promise<HealthReport> {
    const results: Record<string, HealthCheckResult> = {};
    await Promise.all(
      Array.from(this.#checks.entries()).map(async ([name, check]) => {
        results[name] = await check();
      }),
    );

    const statuses = Object.values(results).map((check) => check.status);
    const overallStatus = statuses.includes("unhealthy")
      ? "unhealthy"
      : statuses.includes("degraded")
        ? "degraded"
        : "healthy";

    return {
      status: overallStatus,
      service: this.config.serviceName,
      version: this.config.version,
      uptimeSeconds: Math.round((this.clock.now() - this.#startedAt) / 1000),
      checks: results,
    };
  }
}

// ── Infrastructure: HttpServer (simplified) ──────────────────────────────────────────────────────────────────────────

interface HttpServer {
  addRoute(method: string, path: string, handler: (request: MockRequest) => Promise<MockResponse>): void;
  handle(method: string, path: string, body?: unknown): Promise<MockResponse>;
  start(): void;
  stop(): Promise<void>;
}

interface MockRequest {
  method: string;
  path: string;
  body?: unknown;
  parameters: Record<string, string>;
}

interface MockResponse {
  status: number;
  body: unknown;
}

class MockHttpServer implements HttpServer {
  #running = false;
  readonly #routes = new Map<string, (request: MockRequest) => Promise<MockResponse>>();

  constructor(private readonly clock: Clock) {}

  addRoute(method: string, path: string, handler: (request: MockRequest) => Promise<MockResponse>): void {
    this.#routes.set(`${method} ${path}`, handler);
  }

  async handle(method: string, path: string, body?: unknown): Promise<MockResponse> {
    if (!this.#running) {
      return { status: 503, body: { error: "Service Unavailable" } };
    }

    // exact match first, then parameterised match
    const exactHandler = this.#routes.get(`${method} ${path}`);
    if (exactHandler) {
      return exactHandler({ method, path, body, parameters: {} });
    }

    for (const [routeKey, routeHandler] of this.#routes) {
      // Use space as separator — colon is reserved for :param segments
      const spaceIndex = routeKey.indexOf(" ");
      const routeMethod = routeKey.slice(0, spaceIndex);
      const routePath = routeKey.slice(spaceIndex + 1);
      if (routeMethod !== method) {
        continue;
      }
      const parameters = matchRoute(routePath, path);
      if (parameters) {
        return routeHandler({ method, path, body, parameters });
      }
    }

    return { status: 404, body: { error: "Not Found" } };
  }

  start(): void {
    this.#running = true;
    console.log(`    [HTTP] server listening (mock)`);
  }

  async stop(): Promise<void> {
    this.#running = false;
    await this.clock.sleep(10);
    console.log("    [HTTP] server stopped");
  }
}

function matchRoute(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split("/");
  const pathParts = path.split("/");
  if (patternParts.length !== pathParts.length) {
    return null;
  }
  const parameters: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const patternPart = patternParts[i] ?? "";
    const pathPart = pathParts[i] ?? "";
    if (patternPart.startsWith(":")) {
      parameters[patternPart.slice(1)] = pathPart;
    } else if (patternPart !== pathPart) {
      return null;
    }
  }
  return parameters;
}

// ── Metrics collector ────────────────────────────────────────────────────────────────────────────────────────────────

interface MetricsCollector {
  increment(metric: string, tags?: Record<string, string>): void;
  gauge(metric: string, value: number, tags?: Record<string, string>): void;
  summary(): Record<string, number>;
}

class InMemoryMetricsCollector implements MetricsCollector {
  readonly #counters = new Map<string, number>();

  increment(metric: string, tags?: Record<string, string>): void {
    const key = tags
      ? `${metric}{${Object.entries(tags)
          .map(([k, v]) => `${k}="${v}"`)
          .join(",")}}`
      : metric;
    this.#counters.set(key, (this.#counters.get(key) ?? 0) + 1);
  }

  gauge(metric: string, value: number): void {
    this.#counters.set(metric, value);
  }

  summary(): Record<string, number> {
    return Object.fromEntries(this.#counters);
  }
}

// ── Domain: JobRepository + JobService ───────────────────────────────────────────────────────────────────────────────

interface JobRepository {
  create(type: string, payload: unknown): Promise<Job>;
  findById(id: string): Promise<Job | undefined>;
}

@injectable([inject(JobQueueToken), inject(RedisClientToken)])
class JobQueueBackedRepository implements JobRepository {
  constructor(
    private readonly queue: JobQueue,
    private readonly redisClient: RedisClient,
  ) {}

  async create(type: string, payload: unknown): Promise<Job> {
    const job = await this.queue.enqueue(type, payload);
    await this.redisClient.set(`job:${job.id}`, JSON.stringify(job), 3600);
    return job;
  }

  async findById(id: string): Promise<Job | undefined> {
    // Queue is the live source of truth — worker updates happen here in real time.
    // Redis holds only the initial snapshot; checking it first would return stale status.
    const liveJob = await this.queue.job(id);
    if (liveJob) {
      return liveJob;
    }
    // Fall back to Redis for jobs that have been evicted from memory.
    const cached = await this.redisClient.get(`job:${id}`);
    if (cached) {
      return JSON.parse(cached) as Job;
    }
    return undefined;
  }
}

interface JobService {
  enqueueEmailJob(to: string, subject: string, body: string): Promise<Job>;
  enqueueReportJob(reportType: string, parameters: Record<string, unknown>): Promise<Job>;
  jobStatus(id: string): Promise<Job | undefined>;
}

@injectable([inject(JobRepositoryToken), inject(MetricsCollectorToken), inject(DatabasePoolToken)])
class JobManager implements JobService {
  constructor(
    private readonly repository: JobRepository,
    private readonly metrics: MetricsCollector,
    private readonly databasePool: DatabasePool,
  ) {}

  async enqueueEmailJob(to: string, subject: string, body: string): Promise<Job> {
    const job = await this.repository.create("send_email", { to, subject, body });
    this.metrics.increment("jobs.enqueued", { type: "send_email" });

    await this.databasePool.query("INSERT INTO job_audit (job_id, type, enqueued_at) VALUES ($1, $2, $3)", [
      job.id,
      job.type,
      job.createdAt.toISOString(),
    ]);

    console.log(`    [JobService] enqueued email job ${job.id} → ${to}`);
    return job;
  }

  async enqueueReportJob(reportType: string, parameters: Record<string, unknown>): Promise<Job> {
    const job = await this.repository.create("generate_report", { reportType, params: parameters });
    this.metrics.increment("jobs.enqueued", { type: "generate_report" });
    console.log(`    [JobService] enqueued report job ${job.id} (${reportType})`);
    return job;
  }

  async jobStatus(id: string): Promise<Job | undefined> {
    return this.repository.findById(id);
  }
}

// ── Modules ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const ConfigModule = Module.createAsync("production-microservice:Config", async (builder) => {
  // In production, read from process.env / secrets manager
  builder.bind(ServiceConfigToken).toConstantValue({
    port: 3000,
    databaseUrl: "postgres://localhost:5432/jobservice",
    redisUrl: "redis://localhost:6379",
    workerConcurrency: 4,
    serviceName: "job-service",
    version: "1.5.0",
  });
  // Every time and id the service reads comes from these two, so every run prints the same output.
  builder.bind(ClockToken).toConstantValue(new SimulatedClock());
  builder.bind(IdSourceToken).toConstantValue(new SeededIdSource());
});

const DatabaseModule = Module.createAsync("production-microservice:Database", async (builder) => {
  builder.import(ConfigModule);

  builder
    .bind(DatabasePoolToken)
    .toDynamicAsync(async (context) => {
      const config = context.resolve(ServiceConfigToken);
      console.log("    [DB] connecting...");
      const pool = await PostgresDatabasePool.connect(config.databaseUrl, 20, context.resolve(ClockToken));
      console.log("    [DB] connected ✓");
      return pool;
    })
    .singleton()
    .onDeactivation(async (pool) => {
      await (pool as PostgresDatabasePool).close();
    });
});

const RedisModule = Module.createAsync("production-microservice:Redis", async (builder) => {
  builder.import(ConfigModule);

  builder
    .bind(RedisClientToken)
    .toDynamicAsync(async (context) => {
      const config = context.resolve(ServiceConfigToken);
      console.log("    [Redis] connecting...");
      const client = await StubRedisClient.connect(config.redisUrl, context.resolve(ClockToken));
      console.log("    [Redis] connected ✓");
      return client;
    })
    .singleton()
    .onDeactivation(async (client) => {
      await client.quit();
    });
});

// #region worker-module
const WorkerModule = Module.createAsync("production-microservice:Worker", async (builder) => {
  builder.import(ConfigModule);

  builder
    .bind(JobQueueToken)
    .toDynamic((context) => new InMemoryJobQueue(context.resolve(ClockToken), context.resolve(IdSourceToken)))
    .singleton();

  builder
    .bind(JobWorkerToken)
    .toDynamic((context) => {
      const config = context.resolve(ServiceConfigToken);
      const queue = context.resolve(JobQueueToken) as InMemoryJobQueue;
      return new PollingJobWorker(queue, config.workerConcurrency, context.resolve(ClockToken));
    })
    .singleton()
    .onActivation((_context, worker) => {
      worker.start();
      return worker;
    })
    .onDeactivation(async (worker) => {
      await worker.stop();
    });
});
// #endregion

const MetricsModule = Module.create("production-microservice:Metrics", (builder) => {
  builder
    .bind(MetricsCollectorToken)
    .toDynamic(() => new InMemoryMetricsCollector())
    .singleton();
});

// HealthModule imports async modules → must be async itself
const HealthModule = Module.createAsync("production-microservice:Health", async (builder) => {
  builder.import(ConfigModule);

  // DatabasePool and RedisClient have async factories — use toDynamicAsync
  // and resolveAsync so the sync resolver is never called on async bindings.
  builder
    .bind(HealthRegistryToken)
    .toDynamicAsync(async (context) => {
      const config = context.resolve(ServiceConfigToken);
      const registry = new ServiceHealthRegistry(config, context.resolve(ClockToken));

      // Resolve async infrastructure deps via resolveAsync
      const databasePool = await context.resolveAsync(DatabasePoolToken);
      const redisClient = await context.resolveAsync(RedisClientToken);

      registry.register("database", () => databasePool.healthCheck());
      registry.register("redis", () => redisClient.healthCheck());
      registry.register("worker", async () => {
        const worker = context.resolve(JobWorkerToken);
        const queue = context.resolve(JobQueueToken);
        return {
          status: "healthy",
          latencyMs: 0,
          detail: `processed=${worker.processedCount()} queued=${queue.size()}`,
        };
      });

      return registry;
    })
    .singleton();
});

// HttpModule imports async modules → must be async itself
const HttpModule = Module.createAsync("production-microservice:Http", async (builder) => {
  builder.import(ConfigModule, HealthModule);

  // HealthRegistry is toDynamicAsync → HttpServer must also use toDynamicAsync
  // and resolve its async deps via resolveAsync before wiring routes.
  builder
    .bind(HttpServerToken)
    .toDynamicAsync(async (context) => {
      const healthRegistry = await context.resolveAsync(HealthRegistryToken);
      const jobService = await context.resolveAsync(JobServiceToken);
      const server = new MockHttpServer(context.resolve(ClockToken));

      // GET /health
      server.addRoute("GET", "/health", async () => {
        const report = await healthRegistry.runChecks();
        return {
          status: report.status === "healthy" ? 200 : report.status === "degraded" ? 207 : 503,
          body: report,
        };
      });

      // POST /jobs
      server.addRoute("POST", "/jobs", async (request) => {
        const { type, payload } = request.body as { type: string; payload: Record<string, unknown> };
        let job: Job;
        if (type === "send_email") {
          const emailPayload = payload as { to: string; subject: string; body: string };
          job = await jobService.enqueueEmailJob(emailPayload.to, emailPayload.subject, emailPayload.body);
        } else {
          job = await jobService.enqueueReportJob(type, payload);
        }
        return { status: 202, body: { jobId: job.id, status: job.status } };
      });

      // GET /jobs/:id
      server.addRoute("GET", "/jobs/:id", async (request) => {
        const jobId = request.parameters["id"] ?? "";
        const jobRecord = await jobService.jobStatus(jobId);
        if (!jobRecord) {
          return { status: 404, body: { error: "Job not found" } };
        }
        return { status: 200, body: jobRecord };
      });

      return server;
    })
    .singleton()
    .onActivation((_context, server) => {
      server.start();
      return server;
    })
    .onDeactivation(async (server) => {
      await server.stop();
    });
});

// ServiceModule imports async modules → must be async itself
const ServiceModule = Module.createAsync("production-microservice:Service", async (builder) => {
  builder.import(DatabaseModule, RedisModule, MetricsModule);
  builder.bind(JobRepositoryToken).to(JobQueueBackedRepository).singleton();
  builder.bind(JobServiceToken).to(JobManager).singleton();
});

// AppModule composes everything — async because it imports async modules
const AppModule = Module.createAsync("production-microservice:App", async (builder) => {
  builder.import(
    ConfigModule,
    DatabaseModule,
    RedisModule,
    WorkerModule,
    MetricsModule,
    HealthModule,
    ServiceModule,
    HttpModule,
  );
});

// ── Bootstrap ────────────────────────────────────────────────────────────────────────────────────────────────────────

async function bootstrap(): Promise<void> {
  banner("🏗 Bootstrapping job-service v1.5.0");

  // await using: container.disposeAsync() fires automatically when main() returns
  await using serviceContainer = await Container.fromModulesAsync(AppModule);

  // Eager init: resolve all singletons now, fail fast before binding port
  console.log("  Initialising infrastructure...");
  await serviceContainer.initializeAsync();

  // Validate scope rules — no captive dependencies
  validate(serviceContainer);

  // HttpServer is toDynamicAsync (depends on async HealthRegistry) → resolveAsync
  const httpServer = await serviceContainer.resolveAsync(HttpServerToken);
  const metricsCollector = serviceContainer.resolve(MetricsCollectorToken);

  console.log("\n  ✅ Service ready — simulating traffic\n");
  console.log("═══════════════════════════════════════════════════════════\n");

  // ── GET /health ────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log("  → GET /health");
  const healthResponse = await httpServer.handle("GET", "/health");
  const healthReport = healthResponse.body as HealthReport;
  console.log(`  ← ${healthResponse.status} status=${healthReport.status} uptime=${healthReport.uptimeSeconds}s`);
  console.log(
    "     checks:",
    Object.entries(healthReport.checks)
      .map(([name, check]) => `${name}=${check.status}(${check.latencyMs}ms)`)
      .join("  "),
  );

  // ── POST /jobs (enqueue email) ─────────────────────────────────────────────────────────────────────────────────────
  console.log("\n  → POST /jobs (send_email)");
  const emailJobResponse = await httpServer.handle("POST", "/jobs", {
    type: "send_email",
    payload: {
      to: "ceo@example.com",
      subject: "Monthly Report",
      body: "Please find attached the monthly report.",
    },
  });
  const emailJobResult = emailJobResponse.body as { jobId: string; status: string };
  console.log(`  ← ${emailJobResponse.status} jobId=${emailJobResult.jobId} status=${emailJobResult.status}`);

  // ── POST /jobs (generate report) ───────────────────────────────────────────────────────────────────────────────────
  console.log("\n  → POST /jobs (generate_report)");
  const reportJobResponse = await httpServer.handle("POST", "/jobs", {
    type: "generate_report",
    payload: { reportType: "revenue", params: { month: "2026-04", currency: "USD" } },
  });
  const reportJobResult = reportJobResponse.body as { jobId: string; status: string };
  console.log(`  ← ${reportJobResponse.status} jobId=${reportJobResult.jobId} status=${reportJobResult.status}`);

  // Wait for worker to process jobs
  await serviceContainer.resolve(ClockToken).sleep(150);

  // ── GET /jobs/:id ──────────────────────────────────────────────────────────────────────────────────────────────────
  console.log(`\n  → GET /jobs/${emailJobResult.jobId}`);
  const jobStatusResponse = await httpServer.handle("GET", `/jobs/${emailJobResult.jobId}`);
  const jobStatus = jobStatusResponse.body as Job;
  console.log(
    `  ← ${jobStatusResponse.status} status=${jobStatus.status} completedAt=${jobStatus.completedAt?.toISOString() ?? "pending"}`,
  );

  // ── Metrics summary ────────────────────────────────────────────────────────────────────────────────────────────────
  console.log("\n  📊 Metrics summary:");
  const metricsSummary = metricsCollector.summary();
  Object.entries(metricsSummary).forEach(([metricKey, metricValue]) => {
    console.log(`     ${metricKey}: ${metricValue}`);
  });

  // ── Graceful shutdown ──────────────────────────────────────────────────────────────────────────────────────────────
  banner("🛑 Initiating graceful shutdown...");
  // container.disposeAsync() called automatically by `await using`:
  // Deactivation order (reverse of activation):
  //   HttpServer.stop() → JobWorker.stop() → Redis.quit() → Database.close()
}

bootstrap().catch(console.error);
