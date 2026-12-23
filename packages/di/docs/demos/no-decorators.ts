/** The same mailer wired two ways that need no decorator: a factory with declared dependencies, and a list. */
// #region factory
import { binding, Container, Module, token } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

interface MailConfig {
  readonly host: string;
}

class SmtpMailer {
  constructor(
    private readonly logger: Logger,
    private readonly config: MailConfig,
  ) {}

  send(to: string): void {
    this.logger.info(`${to} through ${this.config.host}`);
  }
}

const LoggerToken = token<Logger>("mail:Logger");
const MailConfigToken = token<MailConfig>("mail:Config");

const container = Container.create();

container.bind(LoggerToken).toConstantValue({ info: console.log });
container.bind(MailConfigToken).toConstantValue({ host: "smtp.example.com" });
container
  .bind(SmtpMailer)
  .toResolved((logger, config) => new SmtpMailer(logger, config), [LoggerToken, MailConfigToken] as const)
  .singleton();

// ada@example.com through smtp.example.com
container.resolve(SmtpMailer).send("ada@example.com");
// #endregion

// #region list
const MailModule = Module.fromBindings("mail:Module", [
  binding(LoggerToken, { toConstantValue: { info: console.log } }),
  binding(MailConfigToken, { toConstantValue: { host: "smtp.example.com" } }),
  binding(SmtpMailer, {
    deps: [LoggerToken, MailConfigToken],
    scope: "singleton",
    toResolved: (logger, config) => new SmtpMailer(logger, config),
  }),
]);

Container.fromModules(MailModule).resolve(SmtpMailer).send("grace@example.com");
// #endregion
