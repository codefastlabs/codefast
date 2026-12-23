/** What a synchronous resolve does when something on its path is async, before and after the singletons are built. */
import { AsyncResolutionError, Container, injectable, Module, token } from "@codefast/di";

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

const ShopModule = Module.create("shop:Prices", (builder) => {
  builder
    .bind(RatesToken)
    .toDynamicAsync(async () => new Map([["EUR", 1.1]]))
    .singleton();
  builder.bind(Prices).toSelf().singleton();
  builder.bind(Checkout).toSelf();
});

const container = Container.fromModules(ShopModule);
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
const warmed = Container.fromModules(ShopModule);

await warmed.initializeAsync();

console.log(warmed.resolve(Checkout).prices.rates.get("EUR")); // 1.1
// #endregion
