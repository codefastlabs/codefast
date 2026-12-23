/** What a synchronous resolve does when something on its path is async, before and after the singletons are built. */
import { AsyncResolutionError, Container, injectable, token } from "@codefast/di";

// #region chain
const RatesToken = token<ReadonlyMap<string, number>>("shop:Rates");

@injectable([RatesToken])
class Prices {
  constructor(readonly rates: ReadonlyMap<string, number>) {}
}

@injectable([Prices])
class Checkout {
  constructor(readonly prices: Prices) {}
}

const container = Container.create();

container
  .bind(RatesToken)
  .toDynamicAsync(async () => new Map([["EUR", 1.1]]))
  .singleton();
container.bind(Prices).toSelf().singleton();
container.bind(Checkout).toSelf();
// #endregion

// #region refused
try {
  container.resolve(Checkout);
} catch (error) {
  if (error instanceof AsyncResolutionError) {
    console.log(error.asyncSourceToken); // shop:Rates
  }
}
// #endregion

// #region awaited
const checkout = await container.resolveAsync(Checkout);

console.log(checkout.prices.rates.get("EUR")); // 1.1
// #endregion

// #region warm
await container.initializeAsync();

container.resolve(Checkout); // works: the rates are already there
// #endregion
