/**
 * Four bindings of one token and five requests for it: what the container makes of each binding, and which one answers.
 * `docs-capture` runs this file and commits what it prints, which the binding picker shows.
 */
import { Container, explain, NoMatchingBindingError, tag, token } from "@codefast/di";
import type { ResolveOptions } from "@codefast/di";

interface Logger {
  readonly name: string;
}

const consoleLogger: Logger = { name: "consoleLogger" };
const auditLogger: Logger = { name: "auditLogger" };
const euLogger: Logger = { name: "euLogger" };
const euAuditLogger: Logger = { name: "euAuditLogger" };

const container = Container.create();

// #region bindings
const LoggerToken = token<Logger>("orders:Logger");
const region = tag<"eu" | "us">("orders:region");

container.bind(LoggerToken).toConstantValue(consoleLogger);
container.bind(LoggerToken).whenNamed("audit").toConstantValue(auditLogger);
container.bind(LoggerToken).whenTagged(region.of("eu")).toConstantValue(euLogger);
container.bind(LoggerToken).whenNamed("audit").whenTagged(region.of("eu")).toConstantValue(euAuditLogger);
// #endregion

const loggers = [consoleLogger, auditLogger, euLogger, euAuditLogger];

const requests: ReadonlyArray<{ readonly id: string; readonly options?: ResolveOptions; readonly written: string }> = [
  { id: "nothing", written: "container.resolve(LoggerToken);" },
  { id: "name", options: { name: "audit" }, written: 'container.resolve(LoggerToken, { name: "audit" });' },
  {
    id: "tag",
    options: { tag: region.of("eu") },
    written: 'container.resolve(LoggerToken, { tag: region.of("eu") });',
  },
  {
    id: "both",
    options: { name: "audit", tag: region.of("eu") },
    written: 'container.resolve(LoggerToken, { name: "audit", tag: region.of("eu") });',
  },
  { id: "unknown", options: { name: "debug" }, written: 'container.resolve(LoggerToken, { name: "debug" });' },
];

function answerTo(options: ResolveOptions | undefined): { readonly error?: string; readonly name?: string } {
  try {
    return { name: container.resolve(LoggerToken, options).name };
  } catch (error) {
    if (!(error instanceof NoMatchingBindingError)) {
      throw error;
    }

    return { error: error.message };
  }
}

console.log(
  JSON.stringify(
    requests.map(({ id, options, written }) => {
      const { steps } = explain(container, LoggerToken, options);

      return {
        id,
        written,
        // Candidates come in registration order, which is the order of `loggers`.
        bindings: steps[0]?.candidates.map(({ verdict }, index) => ({ name: loggers[index]?.name, verdict })),
        ...answerTo(options),
      };
    }),
    null,
    2,
  ),
);
