/**
 * One service with three dependency lists, a region each. `docs-capture` type-checks each region as a file of its own,
 * and the home's demo shows what `tsc` printed.
 */
/* oxlint-disable no-unused-private-class-members -- the demo is about the constructor, so no method uses it */

// #region LoggerToken ClockToken nothing
import { injectable, token } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

interface Clock {
  now(): Date;
}

const LoggerToken = token<Logger>("shop:Logger");
const ClockToken = token<Clock>("shop:Clock");
// #endregion

{
  // #region LoggerToken
  @injectable([LoggerToken])
  class CheckoutService {
    constructor(private readonly logger: Logger) {}
  }
  // #endregion

  void CheckoutService;
}

{
  // @ts-expect-error -- a Clock where the constructor takes a Logger
  // #region ClockToken
  @injectable([ClockToken])
  class CheckoutService {
    constructor(private readonly logger: Logger) {}
  }
  // #endregion

  void CheckoutService;
}

{
  // @ts-expect-error -- nothing to pass to the constructor
  // #region nothing
  @injectable([])
  class CheckoutService {
    constructor(private readonly logger: Logger) {}
  }
  // #endregion

  void CheckoutService;
}
