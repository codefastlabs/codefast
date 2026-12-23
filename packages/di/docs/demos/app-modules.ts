/** A shop's bindings split by feature: one shared module, two that import it, and the app that loads them. */
// #region feature
import { Container, injectable, Module, token } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

const LoggerToken = token<Logger>("shop:Logger");

export const LoggingModule = Module.create("shop:Logging", (builder) => {
  builder.bind(LoggerToken).toConstantValue({ info: console.log });
});

@injectable([LoggerToken])
class Catalog {
  constructor(readonly logger: Logger) {}
}

export const CatalogModule = Module.create("shop:Catalog", (builder) => {
  builder.import(LoggingModule);
  builder.bind(Catalog).toSelf().singleton();
});
// #endregion

@injectable([Catalog, LoggerToken])
class Orders {
  constructor(
    readonly catalog: Catalog,
    readonly logger: Logger,
  ) {}
}

// #region app
export const OrdersModule = Module.create("shop:Orders", (builder) => {
  builder.import(CatalogModule, LoggingModule);
  builder.bind(Orders).toSelf().singleton();
});

const container = Container.fromModules(OrdersModule);

container.resolve(Orders).logger.info("ready"); // ready
// #endregion

// #region unload
const BetaToken = token<string>("shop:Beta");
const BetaModule = Module.create("shop:Beta", (builder) => {
  builder.import(LoggingModule);
  builder.bind(BetaToken).toConstantValue("on");
});

container.load(BetaModule);
console.log(container.has(BetaToken)); // true

container.unload(BetaModule);
console.log(container.has(BetaToken)); // false
console.log(container.has(LoggerToken)); // true: the orders still import it
// #endregion
