/** One graph with a dependency nobody binds, and the ways to find it. */
import {
  Container,
  explain,
  generateDependencyGraph,
  injectable,
  token,
  TokenNotBoundError,
  toMermaidGraph,
  validate,
} from "@codefast/di";

interface Logger {
  info(message: string): void;
}

const LoggerToken = token<Logger>("app:Logger");

@injectable([LoggerToken])
class UserRepository {
  constructor(readonly logger: Logger) {}
}

@injectable([UserRepository])
class UserService {
  constructor(readonly users: UserRepository) {}
}

const container = Container.create();

container.bind(UserRepository).toSelf().singleton();
container.bind(UserService).toSelf().singleton();

// #region path
try {
  container.resolve(UserService);
} catch (error) {
  if (error instanceof TokenNotBoundError) {
    console.log(error.code); // TOKEN_NOT_BOUND
    // UserService → UserRepository → app:Logger
    console.log(error.path.join(" → "));
  }
}
// #endregion

// #region validate
if (process.env["NODE_ENV"] !== "production") {
  try {
    validate(container);
  } catch (error) {
    console.log(error instanceof Error ? error.message : error);
  }
}
// #endregion

// #region explain
container.bind(LoggerToken).whenNamed("audit").toConstantValue({ info: console.log });

const { outcome, steps } = explain(container, LoggerToken);

console.log(outcome); // unmatched
console.log(steps[0]?.candidates[0]?.verdict); // slot-mismatch
// #endregion

// #region graph
container.bind(LoggerToken).toConstantValue({ info: console.log });
console.log(toMermaidGraph(generateDependencyGraph(container)));
// #endregion
