/** One binding of each scope, for the page on choosing one. */
import { Container, injectable } from "@codefast/di";

@injectable()
class Database {}

@injectable()
class RequestLog {}

@injectable()
class PriceFormatter {}

const container = Container.create();

// #region scopes
container.bind(Database).toSelf().singleton();
container.bind(RequestLog).toSelf().scoped();
container.bind(PriceFormatter).toSelf(); // transient
// #endregion

const request = container.createChild();

// true, true, false
console.log(
  request.resolve(Database) === container.resolve(Database),
  request.resolve(RequestLog) === request.resolve(RequestLog),
  request.resolve(PriceFormatter) === request.resolve(PriceFormatter),
);
