/** Demonstrates the container's errors and their `code`: how to catch each, and the fix where there is one. */

import {
  AsyncModuleLoadError,
  AsyncResolutionError,
  CircularDependencyError,
  Container,
  inject,
  injectable,
  MissingMetadataError,
  Module,
  NoMatchingBindingError,
  ScopeViolationError,
  token,
  TokenNotBoundError,
  validate,
} from "@codefast/di";

import { IdSourceToken, SeededIdSource } from "#examples/support/ids";
import type { IdSource } from "#examples/support/ids";
import { caughtError, item, ok, section } from "#examples/support/log";

// ── Tokens ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const LoggerToken = token<Logger>("error-handling:Logger");
const CircularServiceAToken = token<CircularServiceA>("error-handling:CircularServiceA");
const CircularServiceBToken = token<CircularServiceB>("error-handling:CircularServiceB");
const DatabaseToken = token<Database>("error-handling:Database");

interface Logger {
  log(message: string): void;
}

// ── 1. TokenNotBoundError ────────────────────────────────────────────────────────────────────────────────────────────

// #region token-not-bound
section("1. TokenNotBoundError");

const emptyContainer = Container.create();

try {
  emptyContainer.resolve(LoggerToken);
} catch (error) {
  caughtError("resolve unbound token", error);
  item("Is TokenNotBoundError", error instanceof TokenNotBoundError);
}

// resolveOptional never throws — returns undefined instead
const optionalLogger = emptyContainer.resolveOptional(LoggerToken);
item("resolveOptional on unbound", optionalLogger); // undefined

// A miss deep in the graph names the path from the request down to the unbound token
@injectable([LoggerToken])
class AuditTrail {
  constructor(readonly logger: Logger) {}
}

const nestedContainer = Container.create();
nestedContainer.bind(AuditTrail).toSelf();

try {
  nestedContainer.resolve(AuditTrail);
} catch (error) {
  caughtError("resolve a class whose dependency is unbound", error);
  item("path", error instanceof TokenNotBoundError ? error.path.join(" → ") : undefined); // AuditTrail → error-handling:Logger
}
// #endregion

// ── 2. NoMatchingBindingError ────────────────────────────────────────────────────────────────────────────────────────

section("2. NoMatchingBindingError");

const namedBindingContainer = Container.create();
namedBindingContainer
  .bind(LoggerToken)
  .whenNamed("console")
  .toConstantValue({ log: (message: string) => console.log(message) });

try {
  // Binding exists for name "console" but not "file"
  namedBindingContainer.resolve(LoggerToken, { name: "file" });
} catch (error) {
  caughtError("resolve with non-matching name hint", error);
  item("Is NoMatchingBindingError", error instanceof NoMatchingBindingError);
}

// ── 3. AsyncResolutionError ──────────────────────────────────────────────────────────────────────────────────────────

section("3. AsyncResolutionError");

class Database {
  async connect(): Promise<void> {}
}

const asyncBindingContainer = Container.create();
asyncBindingContainer
  .bind(DatabaseToken)
  .toDynamicAsync(async () => {
    const database = new Database();
    await database.connect();
    return database;
  })
  .singleton();

try {
  // resolve() is sync — cannot await the async factory
  asyncBindingContainer.resolve(DatabaseToken);
} catch (error) {
  caughtError("sync resolve on async binding", error);
  item("Is AsyncResolutionError", error instanceof AsyncResolutionError);
}

// Correct: use resolveAsync()
const asyncDatabase = await asyncBindingContainer.resolveAsync(DatabaseToken);
item("resolveAsync succeeded", asyncDatabase instanceof Database);

// ── 4. CircularDependencyError ───────────────────────────────────────────────────────────────────────────────────────

section("4. CircularDependencyError");

// ServiceA → ServiceB → ServiceA (cycle)
class CircularServiceA {
  constructor(public dependencyB: CircularServiceB) {}
}
class CircularServiceB {
  constructor(public dependencyA: CircularServiceA) {}
}

const circularContainer = Container.create();
circularContainer
  .bind(CircularServiceAToken)
  .toDynamic((context) => new CircularServiceA(context.resolve(CircularServiceBToken)));
circularContainer
  .bind(CircularServiceBToken)
  .toDynamic((context) => new CircularServiceB(context.resolve(CircularServiceAToken)));

try {
  circularContainer.resolve(CircularServiceAToken);
} catch (error) {
  caughtError("circular dependency A → B → A", error);
  item("Is CircularDependencyError", error instanceof CircularDependencyError);

  if (error instanceof CircularDependencyError) {
    // .cycle shows the full dependency path
    item("Cycle path", error.cycle?.join(" → "));
  }
}

// ── 5. MissingMetadataError ──────────────────────────────────────────────────────────────────────────────────────────

section("5. MissingMetadataError");

// Class with constructor deps but no @injectable — container cannot auto-resolve
class UnmarkedService {
  constructor(private readonly logger: Logger) {}

  run(): void {
    this.logger.log("running");
  }
}

const UnmarkedServiceToken = token<UnmarkedService>("error-handling:UnmarkedService");
const missingMetadataContainer = Container.create();
missingMetadataContainer.bind(LoggerToken).toConstantValue({ log: console.log });
missingMetadataContainer.bind(UnmarkedServiceToken).to(UnmarkedService); // no @injectable on class

try {
  missingMetadataContainer.resolve(UnmarkedServiceToken);
} catch (error) {
  caughtError("resolve class without @injectable", error);
  item("Is MissingMetadataError", error instanceof MissingMetadataError);
}

// Fix: add @injectable, or use toDynamic / toResolved instead
missingMetadataContainer
  .rebind(UnmarkedServiceToken)
  .toDynamic((context) => new UnmarkedService(context.resolve(LoggerToken)));
const repairedService = missingMetadataContainer.resolve(UnmarkedServiceToken);
item("Fixed with toDynamic", repairedService instanceof UnmarkedService);

// ── 6. ScopeViolationError ───────────────────────────────────────────────────────────────────────────────────────────

section("6. ScopeViolationError — captive dependency");

// Captive dependency: a singleton depends on a scoped binding. The root owns the singleton and has no scoped instance to
// give it, so resolving it would throw MissingScopeContextError; validate() finds the mistake before that.

const ScopedServiceToken = token<ScopedService>("error-handling:ScopedService");
const SingletonConsumerToken = token<SingletonConsumer>("error-handling:SingletonConsumer");

@injectable([inject(IdSourceToken)])
class ScopedService {
  readonly id: string;

  constructor(ids: IdSource) {
    this.id = ids.next("scoped_");
  }
}

@injectable([inject(ScopedServiceToken)])
class SingletonConsumer {
  constructor(private readonly scoped: ScopedService) {}

  scopedId(): string {
    return this.scoped.id;
  }
}

const scopeViolationContainer = Container.create();
scopeViolationContainer.bind(IdSourceToken).toConstantValue(new SeededIdSource());
scopeViolationContainer.bind(ScopedServiceToken).to(ScopedService).scoped();
scopeViolationContainer.bind(SingletonConsumerToken).to(SingletonConsumer).singleton();

try {
  // validate() checks the dependency graph for scope violations
  validate(scopeViolationContainer);
} catch (error) {
  caughtError("singleton depends on scoped (captive dependency)", error);
  item("Is ScopeViolationError", error instanceof ScopeViolationError);
}

// ── 7. AsyncModuleLoadError ──────────────────────────────────────────────────────────────────────────────────────────

section("7. AsyncModuleLoadError");

const AsyncDatabaseModule = Module.createAsync("error-handling:Database", async (builder) => {
  const DatabaseSetupToken = token<string>("error-handling:DatabaseSetup");
  builder.bind(DatabaseSetupToken).toConstantValue("connected");
});

const asyncModuleContainer = Container.create();

try {
  // load() only accepts sync modules — must use loadAsync() for AsyncModule
  asyncModuleContainer.load(AsyncDatabaseModule as never);
} catch (error) {
  caughtError("load() called with AsyncModule", error);
  item("Is AsyncModuleLoadError", error instanceof AsyncModuleLoadError);
}

// Correct: use loadAsync()
await asyncModuleContainer.loadAsync(AsyncDatabaseModule);
ok("loadAsync succeeded");
