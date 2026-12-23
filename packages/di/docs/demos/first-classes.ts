/** The classes the first-classes tutorial wires: declared dependencies, one of them optional. */
// #region classes
import { Container, inject, injectable, injectOptional, token } from "@codefast/di";

interface Mailer {
  send(to: string, body: string): void;
}

interface Logger {
  info(message: string): void;
}

const MailerToken = token<Mailer>("signup:Mailer");
const LoggerToken = token<Logger>("signup:Logger");

@injectable()
class UserStore {
  readonly #emails = new Set<string>();

  add(email: string): boolean {
    if (this.#emails.has(email)) {
      return false;
    }

    this.#emails.add(email);

    return true;
  }
}

@injectable([UserStore, inject(MailerToken), injectOptional(LoggerToken)])
class SignUp {
  constructor(
    private readonly users: UserStore,
    private readonly mailer: Mailer,
    private readonly logger: Logger | undefined,
  ) {}

  register(email: string): void {
    if (this.users.add(email)) {
      this.mailer.send(email, "Welcome!");
      this.logger?.info(`registered ${email}`);
    }
  }
}
// #endregion

// #region bind
const container = Container.create();

container.bind(MailerToken).toConstantValue({
  send: (to, body) => {
    console.log(`to ${to}: ${body}`);
  },
});
container.bind(UserStore).toSelf().singleton();
container.bind(SignUp).toSelf();
// #endregion

// #region use
// to ada@example.com: Welcome!
container.resolve(SignUp).register("ada@example.com");
// Prints nothing: the address is already registered.
container.resolve(SignUp).register("ada@example.com");
// #endregion

// #region logger
container.bind(LoggerToken).toConstantValue({ info: console.log });
// to grace@example.com: Welcome!
// registered grace@example.com
container.resolve(SignUp).register("grace@example.com");
// #endregion
