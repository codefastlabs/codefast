/** An InversifyJS setup after its move: each comment holds the line that was there before. */
// #region tokens
import { Container, inject, injectable, Module, token } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

// was: const TYPES = { Logger: Symbol.for("Logger"), Check: Symbol.for("Check") };
const LoggerToken = token<Logger, "audit">("shop:Logger");
const CheckToken = token<(total: number) => boolean>("shop:Check");
// #endregion

// #region class
// was: @injectable()
@injectable([LoggerToken, inject(LoggerToken, { name: "audit" })])
class Payments {
  constructor(
    // was: @inject(TYPES.Logger)
    readonly logger: Logger,
    // was: @inject(TYPES.Logger) @named("audit")
    readonly audit: Logger,
  ) {}
}
// #endregion

// #region bindings
// was: new ContainerModule(({ bind }) => { … })
const ShopModule = Module.create("shop:Module", (builder) => {
  builder.bind(LoggerToken).toConstantValue({ info: console.log });
  // was: bind(TYPES.Logger).toConstantValue(audit).whenNamed("audit")
  builder.bind(LoggerToken).whenNamed("audit").toConstantValue({ info: console.log });
  // was: bind(Payments).toSelf().inSingletonScope()
  builder.bind(Payments).toSelf().singleton();
  // was: two bind(TYPES.Check) calls, read with getAll
  builder
    .bind(CheckToken)
    .many()
    .toConstantValue((total) => total > 0);
  builder
    .bind(CheckToken)
    .many()
    .toConstantValue((total) => total < 10_000);
});
// #endregion

// #region use
// was: container.load(shopModule)
const container = Container.fromModules(ShopModule);

// was: container.get(Payments)
container.resolve(Payments).logger.info("ready"); // ready

// was: container.getAll(TYPES.Check)
console.log(container.resolveAll(CheckToken).length); // 2
// #endregion
