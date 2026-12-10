/**
 * Wires a web application end to end: async infrastructure modules, a scoped container per request, a middleware
 * pipeline, validation and shutdown.
 */

import {
  Container,
  generateDependencyGraph,
  inject,
  injectable,
  Module,
  toDotGraph,
  token,
  validate,
} from "@codefast/di";

import { ClockToken, SimulatedClock } from "#examples/support/clock";
import type { Clock } from "#examples/support/clock";

// ── Domain types ─────────────────────────────────────────────────────────────────────────────────────────────────────

interface AppConfig {
  env: "development" | "production";
  databaseUrl: string;
  jwtSecret: string;
}

interface HttpRequest {
  requestId: string;
  method: string;
  path: string;
  headers: Record<string, string>;
}

interface HttpResponse {
  status: number;
  body: unknown;
}

// ── Tokens ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const AppConfigToken = token<AppConfig>("real-world-web-app:AppConfig");
const DatabaseToken = token<Database>("real-world-web-app:Database");
const UserRepositoryToken = token<UserRepository>("real-world-web-app:UserRepository");
const AuthServiceToken = token<AuthService>("real-world-web-app:AuthService");
const MiddlewareToken = token<Middleware>("real-world-web-app:Middleware");
const HttpRequestToken = token<HttpRequest>("real-world-web-app:HttpRequest");
const UserControllerToken = token<UserController>("real-world-web-app:UserController");

// ── Infrastructure ───────────────────────────────────────────────────────────────────────────────────────────────────

class Database {
  #connected = false;

  constructor(
    private readonly url: string,
    private readonly clock: Clock,
  ) {}

  async connect(): Promise<void> {
    await this.clock.sleep(5);
    this.#connected = true;
    console.log(`[DB] connected: ${this.url}`);
  }

  async disconnect(): Promise<void> {
    await this.clock.sleep(5);
    this.#connected = false;
    console.log(`[DB] disconnected`);
  }

  async query<Row>(sql: string, parameters?: Array<unknown>): Promise<Array<Row>> {
    if (!this.#connected) {
      throw new Error("Database not connected");
    }
    await this.clock.sleep(5);
    console.log(`  [DB] ${sql}${parameters?.length ? ` (${parameters.length} params)` : ""}`);
    return [] as Array<Row>;
  }
}

// ── Repositories ─────────────────────────────────────────────────────────────────────────────────────────────────────

interface User {
  id: string;
  email: string;
  role: "admin" | "user";
}

interface UserRepository {
  findById(id: string): Promise<User | undefined>;
}

@injectable([inject(DatabaseToken)])
class UserPostgresRepository implements UserRepository {
  constructor(private readonly database: Database) {}

  async findById(id: string): Promise<User | undefined> {
    const rows = await this.database.query<User>("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0] ?? { id, email: `user${id}@example.com`, role: "user" };
  }
}

// ── Services ─────────────────────────────────────────────────────────────────────────────────────────────────────────

interface AuthService {
  authenticate(token: string): Promise<User | undefined>;
  issueToken(userId: string): string;
}

@injectable([inject(AppConfigToken), inject(UserRepositoryToken)])
class AuthManager implements AuthService {
  constructor(
    private readonly config: AppConfig,
    private readonly users: UserRepository,
  ) {}

  async authenticate(token: string): Promise<User | undefined> {
    const userId = token.replace("bearer-", ""); // simplified
    return this.users.findById(userId);
  }

  issueToken(userId: string): string {
    return `bearer-${userId}`;
  }
}

// ── Middleware pipeline (multi-binding) ──────────────────────────────────────────────────────────────────────────────

interface Middleware {
  name: string;
  process(request: HttpRequest, next: () => Promise<HttpResponse>): Promise<HttpResponse>;
}

@injectable([inject(ClockToken)])
class LoggingMiddleware implements Middleware {
  name = "logging";

  constructor(private readonly clock: Clock) {}

  async process(request: HttpRequest, next: () => Promise<HttpResponse>): Promise<HttpResponse> {
    const start = this.clock.now();
    console.log(`→ ${request.method} ${request.path} [${request.requestId}]`);
    const response = await next();
    console.log(`← ${response.status} (${this.clock.now() - start}ms) [${request.requestId}]`);
    return response;
  }
}

@injectable([inject(AuthServiceToken)])
class AuthMiddleware implements Middleware {
  name = "auth";

  constructor(private readonly authService: AuthService) {}

  async process(request: HttpRequest, next: () => Promise<HttpResponse>): Promise<HttpResponse> {
    const authHeader = request.headers["authorization"];

    if (!authHeader) {
      return { status: 401, body: { error: "Unauthorized" } };
    }

    const user = await this.authService.authenticate(authHeader);

    if (!user) {
      return { status: 403, body: { error: "Forbidden" } };
    }

    return next();
  }
}

// ============================================================================
// Controllers (scoped — one per request via scoped child container)
// ============================================================================

@injectable([inject(HttpRequestToken), inject(UserRepositoryToken), inject(AuthServiceToken)])
class UserController {
  constructor(
    private readonly httpRequest: HttpRequest,
    private readonly userRepository: UserRepository,
    private readonly authService: AuthService,
  ) {}

  async profile(): Promise<HttpResponse> {
    const token = this.httpRequest.headers["authorization"] ?? "";
    const user = await this.authService.authenticate(token);

    if (!user) {
      return { status: 401, body: { error: "Unauthorized" } };
    }

    return { status: 200, body: { user } };
  }

  issueToken(userId: string): HttpResponse {
    return { status: 200, body: { token: this.authService.issueToken(userId) } };
  }
}

// ── Modules ──────────────────────────────────────────────────────────────────────────────────────────────────────────

// #region infrastructure
const InfrastructureModule = Module.createAsync("real-world-web-app:Infra", async (builder) => {
  const config = await loadConfig();
  builder.bind(AppConfigToken).toConstantValue(config);
  // Every time the app reads comes from this clock, so the logged durations are the same on every run.
  builder.bind(ClockToken).toConstantValue(new SimulatedClock());

  builder
    .bind(DatabaseToken)
    .toDynamicAsync(async (context) => {
      const appConfig = context.resolve(AppConfigToken);
      return new Database(appConfig.databaseUrl, context.resolve(ClockToken));
    })
    .singleton()
    .onActivation(async (_context, database) => {
      await database.connect();
      return database;
    })
    .onDeactivation(async (database) => {
      await database.disconnect();
    });
});
// #endregion

const RepositoryModule = Module.create("real-world-web-app:Repository", (builder) => {
  builder.bind(UserRepositoryToken).to(UserPostgresRepository).singleton();
});

const ServiceModule = Module.create("real-world-web-app:Service", (builder) => {
  builder.import(RepositoryModule);
  builder.bind(AuthServiceToken).to(AuthManager).singleton();
});

const MiddlewareModule = Module.create("real-world-web-app:Middleware", (builder) => {
  builder.import(ServiceModule);
  // Multi-binding: each middleware uses a distinct binding slot via whenNamed()
  builder.bind(MiddlewareToken).whenNamed("logging").to(LoggingMiddleware);
  builder.bind(MiddlewareToken).whenNamed("auth").to(AuthMiddleware);
});

const ControllerModule = Module.create("real-world-web-app:Controller", (builder) => {
  builder.import(ServiceModule);
  builder.bind(UserControllerToken).to(UserController).scoped();
});

const AppModule = Module.create("real-world-web-app:App", (builder) => {
  builder.import(RepositoryModule, ServiceModule, MiddlewareModule, ControllerModule);
  builder.bind(HttpRequestToken).toConstantValue({
    requestId: "bootstrap",
    method: "GET",
    path: "/bootstrap",
    headers: {},
  });
});

// ── Application server ───────────────────────────────────────────────────────────────────────────────────────────────

async function createServer() {
  const container = await Container.fromModulesAsync(InfrastructureModule, AppModule);

  // Eagerly initialize all singletons before accepting traffic
  await container.initializeAsync();

  // Validate scope rules (singleton → scoped violations, etc.)
  validate(container);
  console.log("[Server] container validated, ready to serve\n");

  async function handleRequest(request: HttpRequest): Promise<HttpResponse> {
    // Each request gets its own scoped child container
    const requestContainer = container.createChild();

    requestContainer.bind(HttpRequestToken).toConstantValue(request);

    // Collect middleware pipeline
    const middlewarePipeline = requestContainer.resolveAll(MiddlewareToken);

    // Build next() chain
    const dispatch = (index: number): (() => Promise<HttpResponse>) => {
      return async () => {
        if (index >= middlewarePipeline.length) {
          // Reached end of middleware: resolve and call controller
          const controller = requestContainer.resolve(UserControllerToken);
          return controller.profile();
        }

        return middlewarePipeline[index]!.process(request, dispatch(index + 1));
      };
    };

    return dispatch(0)();
  }

  return { container, handleRequest };
}

// ── Main ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  await using server = {
    ...(await createServer()),
    [Symbol.asyncDispose]: async function () {
      await this.container.disposeAsync();
      console.log("\n[Server] gracefully shut down");
    },
  };

  // Simulate requests
  const authorizedResponse = await server.handleRequest({
    requestId: "req-001",
    method: "GET",
    path: "/profile",
    headers: { authorization: "bearer-42" },
  });
  console.log("Response 1:", JSON.stringify(authorizedResponse));

  const unauthorizedResponse = await server.handleRequest({
    requestId: "req-002",
    method: "GET",
    path: "/profile",
    headers: {}, // no auth
  });
  console.log("Response 2:", JSON.stringify(unauthorizedResponse));

  // Introspect dependency graph
  const dotGraph = toDotGraph(generateDependencyGraph(server.container));
  console.log(`\nDOT graph (${dotGraph.split("\n").length} lines, paste at graphviz.org)`);
}

// ── Utilities ────────────────────────────────────────────────────────────────────────────────────────────────────────

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 5));
}

async function loadConfig(): Promise<AppConfig> {
  await tick();
  return { env: "development", databaseUrl: "postgres://localhost/app", jwtSecret: "dev-secret" };
}

main().catch(console.error);
