/**
 * The questions the di home puts to a container: which logger a service gets, and whether the graph is safe to serve.
 * `docs-capture` runs this file and commits the answers it prints, which the home's demo shows.
 */
import { Container, explain, injectable, ScopeViolationError, token, validate, whenParentIs } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

interface RequestContext {
  readonly requestId: string;
}

const LoggerToken = token<Logger>("shop:Logger");
const RequestContextToken = token<RequestContext>("shop:RequestContext");

const consoleLogger: Logger = { info: console.log };
const auditLogger: Logger = {
  info: (message) => {
    console.log(`[audit] ${message}`);
  },
};
const requestContext: RequestContext = { requestId: "req-1" };

@injectable([LoggerToken])
class PaymentGateway {
  constructor(readonly logger: Logger) {}
}

@injectable([RequestContextToken])
class OrderRepository {
  constructor(readonly context: RequestContext) {}
}

@injectable([PaymentGateway, OrderRepository, LoggerToken])
class CheckoutService {
  constructor(
    readonly payments: PaymentGateway,
    readonly orders: OrderRepository,
    readonly logger: Logger,
  ) {}
}

type CheckoutScope = "scoped" | "singleton";

function createShop(scope: CheckoutScope): Container {
  const container = Container.create();

  // #region scoped singleton
  container.bind(LoggerToken).toConstantValue(consoleLogger); // #1
  container
    .bind(LoggerToken) // #2
    .when(whenParentIs(PaymentGateway))
    .toConstantValue(auditLogger);
  container.bind(PaymentGateway).toSelf().singleton();
  container.bind(OrderRepository).toSelf().scoped();
  container.bind(RequestContextToken).toConstantValue(requestContext);
  // #endregion

  if (scope === "scoped") {
    // #region scoped
    container.bind(CheckoutService).toSelf().scoped();
    // #endregion
  } else {
    // #region singleton
    container.bind(CheckoutService).toSelf().singleton();
    // #endregion
  }

  return container;
}

function whichLogger(asker: typeof CheckoutService | typeof PaymentGateway) {
  const { outcome, selected, steps } = explain(createShop("scoped"), LoggerToken, {
    ancestors: [asker],
  });

  return {
    asker: asker.name,
    outcome,
    rule: steps[0]?.rule,
    candidates: steps[0]?.candidates.map(({ binding, verdict }) => ({
      kind: binding.kind,
      selected: binding.id === selected?.id,
      verdict,
    })),
  };
}

function isSafeToServe(scope: CheckoutScope) {
  try {
    validate(createShop(scope));

    return { scope, violation: null };
  } catch (error) {
    if (!(error instanceof ScopeViolationError)) {
      throw error;
    }

    return { scope, violation: { message: error.message, name: error.name } };
  }
}

console.log(
  JSON.stringify(
    {
      explain: [whichLogger(PaymentGateway), whichLogger(CheckoutService)],
      validate: [isSafeToServe("scoped"), isSafeToServe("singleton")],
    },
    null,
    2,
  ),
);
