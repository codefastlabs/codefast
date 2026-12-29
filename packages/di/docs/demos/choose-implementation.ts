/** Several bindings of one token, told apart by a name, by a tag, by who asks, or taken all together. */
import type { BindingConstraint } from "@codefast/di";
import { Container, inject, injectable, tag, token, whenAnyAncestorIs, whenParentIs } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

const labelled = (label: string): Logger => ({
  info: (message) => {
    console.log(`[${label}] ${message}`);
  },
});

const container = Container.create();

// #region named
const LoggerToken = token<Logger, "audit">("shop:Logger");

container.bind(LoggerToken).toConstantValue(labelled("console"));
container.bind(LoggerToken).whenNamed("audit").toConstantValue(labelled("audit"));

@injectable([LoggerToken, inject(LoggerToken, { name: "audit" })])
class Payments {
  constructor(
    readonly logger: Logger,
    readonly audit: Logger,
  ) {}
}
// #endregion

container.bind(Payments).toSelf();
container.resolve(Payments).logger.info("paid");
container.resolve(Payments).audit.info("paid");

// #region tagged
interface Storage {
  readonly url: string;
}

const StorageToken = token<Storage>("shop:Storage");
const region = tag<"eu" | "us">("shop:region");

container.bind(StorageToken).whenTagged(region.of("eu")).toConstantValue({ url: "s3://shop-eu" });
container.bind(StorageToken).whenTagged(region.of("us")).toConstantValue({ url: "s3://shop-us" });

console.log(container.resolve(StorageToken, { tag: region.of("eu") }).url); // s3://shop-eu
// #endregion

// #region parent
const ClockToken = token<string>("shop:Clock");

@injectable([ClockToken])
class Reports {
  constructor(readonly clock: string) {}
}

container.bind(ClockToken).toConstantValue("local time");
container.bind(ClockToken).when(whenParentIs(Reports)).toConstantValue("UTC");
container.bind(Reports).toSelf();

console.log(container.resolve(Reports).clock); // UTC
console.log(container.resolve(ClockToken)); // local time
// #endregion

// #region anywhere
const insideReports: BindingConstraint = (context) =>
  whenParentIs(Reports)(context) || whenAnyAncestorIs(Reports)(context);
// #endregion

const reporting = Container.create();

reporting.bind(ClockToken).toConstantValue("local time");
reporting.bind(ClockToken).when(insideReports).toConstantValue("UTC");
reporting.bind(Reports).toSelf();

console.log(reporting.resolve(Reports).clock); // UTC

// #region all
type Check = (total: number) => boolean;

const CheckToken = token<Check>("shop:Check");

container
  .bind(CheckToken)
  .many()
  .toConstantValue((total) => total > 0);
container
  .bind(CheckToken)
  .many()
  .toConstantValue((total) => total < 10_000);

console.log(container.resolveAll(CheckToken).every((check) => check(25))); // true
// #endregion
