/** Two ways to give a test another value for one binding, and what each of them leaves as it was. */
import { Container, injectable, Module, token } from "@codefast/di";

interface Clock {
  now(): string;
}

const ClockToken = token<Clock>("shop:Clock");

@injectable([ClockToken])
class Receipt {
  constructor(private readonly clock: Clock) {}

  print(): string {
    return `paid at ${this.clock.now()}`;
  }
}

// #region module
const ShopModule = Module.create("shop:Module", (builder) => {
  builder.bind(ClockToken).toConstantValue({ now: () => new Date().toISOString() });
  builder.bind(Receipt).toSelf().singleton();
});
// #endregion

// #region fresh
function createTestContainer(): Container {
  const container = Container.fromModules(ShopModule);

  container.rebind(ClockToken).toConstantValue({ now: () => "noon" });

  return container;
}

const container = createTestContainer();

console.log(container.resolve(Receipt).print()); // paid at noon

await container.disposeAsync();
// #endregion

// #region child
const shared = Container.fromModules(ShopModule);
const child = shared.createChild();

child.bind(ClockToken).toConstantValue({ now: () => "noon" });
// The parent's receipt is a singleton and keeps the parent's clock, so the child needs its own.
child.bind(Receipt).toSelf().singleton();

console.log(child.resolve(Receipt).print()); // paid at noon

await child.disposeAsync();
// #endregion
