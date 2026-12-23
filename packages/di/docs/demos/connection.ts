/** A database connection opened at startup, shared by the app, and closed at shutdown. */
// #region bind
import { Container, injectable, token } from "@codefast/di";

interface Database {
  close(): Promise<void>;
  query(sql: string): string;
}

/** Stands in for your driver's own connect function. */
async function connect(url: string): Promise<Database> {
  console.log(`open ${url}`);

  return {
    close: async () => {
      console.log("close");
    },
    query: (sql) => `rows of ${sql}`,
  };
}

const DatabaseUrlToken = token<string>("shop:DatabaseUrl");
const DatabaseToken = token<Database>("shop:Database");

const container = Container.create();

container.bind(DatabaseUrlToken).toConstantValue("postgres://localhost/shop");
container
  .bind(DatabaseToken)
  .toResolvedAsync((url) => connect(url), [DatabaseUrlToken])
  .singleton()
  .onDeactivation((database) => database.close());
// #endregion

@injectable([DatabaseToken])
class Orders {
  constructor(private readonly database: Database) {}

  list(): string {
    return this.database.query("select * from orders");
  }
}

container.bind(Orders).toSelf().singleton();

// #region start
await container.initializeAsync(); // open postgres://localhost/shop

console.log(container.resolve(Orders).list()); // rows of select * from orders
// #endregion

// #region stop
await container.disposeAsync(); // close
// #endregion
