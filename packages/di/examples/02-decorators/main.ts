/**
 * Demonstrates class injection with `@injectable`, `inject()` and `injectOptional()`, bound through `.to()` and
 * `.toSelf()`.
 */

import { Container, inject, injectable, injectOptional, token } from "@codefast/di";

import { item } from "#examples/support/log";

// ── Tokens ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const AppConfigToken = token<AppConfig>("decorators:AppConfig");
const CacheToken = token<Cache>("decorators:Cache");
const LoggerToken = token<Logger>("decorators:Logger");
const UserServiceToken = token<UserService>("decorators:UserService");

// ── Types ────────────────────────────────────────────────────────────────────────────────────────────────────────────

interface AppConfig {
  databaseUrl: string;
  isDebug: boolean;
}

interface Cache {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}

interface Logger {
  log(message: string): void;
}

// ── Implementations ──────────────────────────────────────────────────────────────────────────────────────────────────

// @injectable declares constructor dependencies in order.
// inject() marks a required dependency; injectOptional() marks optional.
@injectable([inject(AppConfigToken), injectOptional(LoggerToken)])
class Database {
  readonly url: string;

  constructor(config: AppConfig, logger?: Logger) {
    this.url = config.databaseUrl;
    logger?.log(`Database connected to ${config.databaseUrl}`);
  }
}

@injectable([inject(AppConfigToken)])
class InMemoryCache implements Cache {
  readonly #store = new Map<string, string>();

  constructor(config: AppConfig) {
    if (config.isDebug) {
      console.log("[Cache] initialized");
    }
  }

  get(key: string): string | undefined {
    return this.#store.get(key);
  }

  set(key: string, value: string): void {
    this.#store.set(key, value);
  }
}

// #region injectable
// Multiple required dependencies
@injectable([inject(Database), inject(CacheToken), injectOptional(LoggerToken)])
class UserService {
  constructor(
    private readonly database: Database,
    private readonly cache: Cache,
    private readonly logger?: Logger,
  ) {}

  findUser(id: string): string {
    const cached = this.cache.get(id);

    if (cached) {
      this.logger?.log(`[UserService] cache hit for ${id}`);
      return cached;
    }

    const user = `User(${id}) from ${this.database.url}`;
    this.cache.set(id, user);
    this.logger?.log(`[UserService] loaded ${id} from db`);
    return user;
  }
}

// ── Container setup ──────────────────────────────────────────────────────────────────────────────────────────────────

const container = Container.create();

container.bind(AppConfigToken).toConstantValue({ databaseUrl: "postgres://localhost/app", isDebug: true });
container.bind(LoggerToken).toConstantValue({ log: (message) => console.log(message) });

container.bind(Database).toSelf().singleton();
container.bind(CacheToken).to(InMemoryCache).singleton();
container.bind(UserServiceToken).to(UserService);
// #endregion

// ── Usage ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const userService = container.resolve(UserServiceToken);

console.log(userService.findUser("42")); // loads from db
console.log(userService.findUser("42")); // cache hit

// Verify singleton — same Database instance across resolutions
const firstDatabaseResolve = container.resolve(Database);
const secondDatabaseResolve = container.resolve(Database);
item("Same Database singleton", firstDatabaseResolve === secondDatabaseResolve); // true
