/** One small app in layers: a domain that knows nothing of the container, a use case, an adapter, and the root. */
import { Container, injectable, Module, token, validate } from "@codefast/di";

// #region domain
class Account {
  constructor(
    readonly id: string,
    readonly balance: number,
  ) {}

  withdraw(amount: number): Account {
    if (amount > this.balance) {
      throw new Error("Not enough money");
    }

    return new Account(this.id, this.balance - amount);
  }
}
// #endregion

// #region use-case
interface AccountRepository {
  find(id: string): Account;
  save(account: Account): void;
}

const AccountRepositoryToken = token<AccountRepository>("bank:AccountRepository");

@injectable([AccountRepositoryToken])
class WithdrawMoney {
  constructor(private readonly accounts: AccountRepository) {}

  execute(id: string, amount: number): number {
    const account = this.accounts.find(id).withdraw(amount);

    this.accounts.save(account);

    return account.balance;
  }
}
// #endregion

// #region adapter
class InMemoryAccounts implements AccountRepository {
  readonly #accounts = new Map([["ada", new Account("ada", 100)]]);

  find(id: string): Account {
    const account = this.#accounts.get(id);

    if (account === undefined) {
      throw new Error(`No account ${id}`);
    }

    return account;
  }

  save(account: Account): void {
    this.#accounts.set(account.id, account);
  }
}
// #endregion

// #region root
const BankModule = Module.create("bank:Module", (builder) => {
  builder
    .bind(AccountRepositoryToken)
    .toDynamic(() => new InMemoryAccounts())
    .singleton();
  builder.bind(WithdrawMoney).toSelf().singleton();
});

function createApp(): Container {
  const container = Container.fromModules(BankModule);

  validate(container);

  return container;
}

console.log(createApp().resolve(WithdrawMoney).execute("ada", 30)); // 70
// #endregion
