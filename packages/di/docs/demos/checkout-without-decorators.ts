/**
 * The program of `checkout.ts` without a decorator: the binding names what the constructor takes.
 */
// #region hero
import { Container, token } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

const LoggerToken = token<Logger>("shop:Logger");

class CheckoutService {
  constructor(private readonly logger: Logger) {}

  complete(orderId: string): void {
    this.logger.info(`Order ${orderId} completed`);
  }
}

const container = Container.create();
container.bind(LoggerToken).toConstantValue({ info: console.log });
container
  .bind(CheckoutService)
  .toResolved((logger) => new CheckoutService(logger), [LoggerToken]);

container.resolve(CheckoutService).complete("ORD-1001");
// #endregion
