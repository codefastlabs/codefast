/**
 * One service with three dependency lists: the compiler accepts the first and refuses the other two.
 */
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
