/**
 * Demonstrates testing patterns: a fresh container per test, `rebind()` stubs, child-container overrides, module
 * overrides and `validate`.
 */

import {
  Container,
  inject,
  injectable,
  lookupBindings,
  Module,
  token,
  TokenNotBoundError,
  validate,
} from "@codefast/di";

import { IdSourceToken, SeededIdSource } from "#examples/support/ids";
import type { IdSource } from "#examples/support/ids";
import { fail, ok, section } from "#examples/support/log";

// ── Mini test harness ────────────────────────────────────────────────────────────────────────────────────────────────

type TestBody = () => void | Promise<void>;
const results: Array<{ name: string; passed: boolean; error?: unknown }> = [];

async function test(name: string, run: TestBody): Promise<void> {
  try {
    await run();
    results.push({ name, passed: true });
    ok(name);
  } catch (error) {
    results.push({ name, passed: false, error });
    fail(name);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

// ── Domain ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const LoggerToken = token<Logger>("testing-patterns:Logger");
const EmailServiceToken = token<EmailService>("testing-patterns:EmailService");
const UserServiceToken = token<UserService>("testing-patterns:UserService");
const PaymentGatewayToken = token<PaymentGateway>("testing-patterns:PaymentGateway");
const OrderServiceToken = token<OrderService>("testing-patterns:OrderService");

interface Logger {
  messages: Array<string>;
  log(message: string): void;
}

interface EmailService {
  sentEmails: Array<{ to: string; subject: string }>;
  send(to: string, subject: string): void;
}

interface UserService {
  findUser(id: string): { id: string; email: string } | undefined;
}

interface PaymentGateway {
  capturedPayments: Array<{ userId: string; amount: number }>;
  charge(userId: string, amount: number): { success: boolean; transactionId: string };
}

interface OrderService {
  placeOrder(userId: string, amount: number): { orderId: string; transactionId: string };
}

// ── Real implementations ─────────────────────────────────────────────────────────────────────────────────────────────

@injectable([])
class RealLogger implements Logger {
  messages: Array<string> = [];

  log(message: string): void {
    this.messages.push(message);
  }
}

@injectable([inject(LoggerToken)])
class SmtpEmailService implements EmailService {
  sentEmails: Array<{ to: string; subject: string }> = [];

  constructor(private readonly logger: Logger) {}

  send(to: string, subject: string): void {
    this.logger.log(`Sending "${subject}" to ${to}`);
    this.sentEmails.push({ to, subject });
  }
}

@injectable([inject(LoggerToken)])
class DatabaseUserService implements UserService {
  readonly #users = new Map([
    ["u1", { id: "u1", email: "alice@example.com" }],
    ["u2", { id: "u2", email: "bob@example.com" }],
  ]);

  constructor(private readonly logger: Logger) {}

  findUser(id: string): { id: string; email: string } | undefined {
    this.logger.log(`findUser(${id})`);
    return this.#users.get(id);
  }
}

@injectable([inject(LoggerToken), inject(IdSourceToken)])
class StripePaymentGateway implements PaymentGateway {
  capturedPayments: Array<{ userId: string; amount: number }> = [];

  constructor(
    private readonly logger: Logger,
    private readonly ids: IdSource,
  ) {}

  charge(userId: string, amount: number): { success: boolean; transactionId: string } {
    this.logger.log(`Charging $${amount} to user ${userId}`);
    this.capturedPayments.push({ userId, amount });
    return { success: true, transactionId: this.ids.next("txn-") };
  }
}

@injectable([inject(UserServiceToken), inject(PaymentGatewayToken), inject(EmailServiceToken), inject(IdSourceToken)])
class OrderProcessor implements OrderService {
  constructor(
    private readonly userService: UserService,
    private readonly paymentGateway: PaymentGateway,
    private readonly emailService: EmailService,
    private readonly ids: IdSource,
  ) {}

  placeOrder(userId: string, amount: number): { orderId: string; transactionId: string } {
    const user = this.userService.findUser(userId);
    if (user === undefined) {
      throw new Error(`User ${userId} not found`);
    }

    const payment = this.paymentGateway.charge(userId, amount);
    if (!payment.success) {
      throw new Error("Payment failed");
    }

    this.emailService.send(user.email, `Order confirmed — $${amount}`);
    return { orderId: this.ids.next("ord-"), transactionId: payment.transactionId };
  }
}

// ── Stubs (for tests only) ───────────────────────────────────────────────────────────────────────────────────────────

class StubLogger implements Logger {
  messages: Array<string> = [];

  log(message: string): void {
    this.messages.push(message);
  }
}

class StubEmailService implements EmailService {
  sentEmails: Array<{ to: string; subject: string }> = [];

  send(to: string, subject: string): void {
    this.sentEmails.push({ to, subject });
  }
}

class StubUserService implements UserService {
  readonly #fixture = new Map<string, { id: string; email: string }>();

  seed(id: string, email: string): this {
    this.#fixture.set(id, { id, email });
    return this;
  }

  findUser(id: string): { id: string; email: string } | undefined {
    return this.#fixture.get(id);
  }
}

class StubPaymentGateway implements PaymentGateway {
  capturedPayments: Array<{ userId: string; amount: number }> = [];
  #shouldFail = false;

  failNextCharge(): this {
    this.#shouldFail = true;
    return this;
  }

  charge(userId: string, amount: number): { success: boolean; transactionId: string } {
    if (this.#shouldFail) {
      this.#shouldFail = false;
      return { success: false, transactionId: "" };
    }
    this.capturedPayments.push({ userId, amount });
    return { success: true, transactionId: `stub-txn-${userId}-${amount}` };
  }
}

// ── Shared module (real infra) ───────────────────────────────────────────────────────────────────────────────────────

const CoreModule = Module.create("testing-patterns:Core", (builder) => {
  builder.bind(LoggerToken).to(RealLogger).singleton();
  builder.bind(UserServiceToken).to(DatabaseUserService).singleton();
  builder.bind(PaymentGatewayToken).to(StripePaymentGateway).singleton();
  builder.bind(EmailServiceToken).to(SmtpEmailService).singleton();
  builder.bind(OrderServiceToken).to(OrderProcessor).singleton();
  builder.bind(IdSourceToken).toConstantValue(new SeededIdSource());
});

// ─────────────────────────────────────────────────────────────────────────────
// Pattern A — Fresh container per test
//
// Safest isolation: each test builds its own container from scratch.
// No shared state, no teardown needed.
// ─────────────────────────────────────────────────────────────────────────────

section("Pattern A: Fresh container per test");

await test("places order and sends confirmation email", async () => {
  const stubUser = new StubUserService().seed("u1", "alice@example.com");
  const stubPayment = new StubPaymentGateway();
  const stubEmail = new StubEmailService();

  const testContainer = Container.create();
  testContainer.bind(LoggerToken).to(StubLogger).singleton();
  testContainer.bind(UserServiceToken).toConstantValue(stubUser);
  testContainer.bind(PaymentGatewayToken).toConstantValue(stubPayment);
  testContainer.bind(EmailServiceToken).toConstantValue(stubEmail);
  testContainer.bind(OrderServiceToken).to(OrderProcessor).singleton();
  // A seeded id source keeps the ids a test sees the same on every run.
  testContainer.bind(IdSourceToken).toConstantValue(new SeededIdSource());

  const orderService = testContainer.resolve(OrderServiceToken);
  const orderResult = orderService.placeOrder("u1", 49.99);

  assert(orderResult.orderId.startsWith("ord-"), "orderId should have ord- prefix");
  assert(orderResult.transactionId.startsWith("stub-txn-"), "transactionId should come from stub");
  assert(stubPayment.capturedPayments.length === 1, "payment captured once");
  assert(stubPayment.capturedPayments[0]?.amount === 49.99, "correct amount charged");
  assert(stubEmail.sentEmails.length === 1, "one email sent");
  assert(stubEmail.sentEmails[0]?.to === "alice@example.com", "email sent to correct address");
});

await test("throws when user is not found", async () => {
  const testContainer = Container.create();
  testContainer.bind(LoggerToken).to(StubLogger).singleton();
  testContainer.bind(UserServiceToken).toConstantValue(new StubUserService()); // empty — no users
  testContainer.bind(PaymentGatewayToken).toConstantValue(new StubPaymentGateway());
  testContainer.bind(EmailServiceToken).toConstantValue(new StubEmailService());
  testContainer.bind(OrderServiceToken).to(OrderProcessor).singleton();
  // A seeded id source keeps the ids a test sees the same on every run.
  testContainer.bind(IdSourceToken).toConstantValue(new SeededIdSource());

  const orderService = testContainer.resolve(OrderServiceToken);

  let threw = false;
  try {
    orderService.placeOrder("unknown", 10);
  } catch {
    threw = true;
  }
  assert(threw, "should throw for unknown user");
});

// ─────────────────────────────────────────────────────────────────────────────
// Pattern B — rebind() to swap a single binding mid-test
//
// Start from a fully-wired container, then override only what you need.
// rebind() atomically removes all existing bindings for the token before
// adding the new one, so stale bindings cannot leak into the test.
// ─────────────────────────────────────────────────────────────────────────────

section("Pattern B: rebind() for targeted override");

await test("payment failure causes placeOrder to throw", async () => {
  const testContainer = Container.fromModules(CoreModule);

  // Swap only the payment gateway — everything else stays real.
  const stubPayment = new StubPaymentGateway().failNextCharge();
  testContainer.rebind(PaymentGatewayToken).toConstantValue(stubPayment);
  testContainer.rebind(UserServiceToken).toConstantValue(new StubUserService().seed("u1", "alice@example.com"));

  const orderService = testContainer.resolve(OrderServiceToken);

  let threw = false;
  try {
    orderService.placeOrder("u1", 99);
  } catch {
    threw = true;
  }
  assert(threw, "should throw when payment gateway fails");
  assert(stubPayment.capturedPayments.length === 0, "no payment captured on failure");
});

// ─────────────────────────────────────────────────────────────────────────────
// Pattern C — Child container for test overrides
//
// The parent holds the production wiring; each test creates a child that
// shadows specific tokens. The parent is never mutated.
// ─────────────────────────────────────────────────────────────────────────────

section("Pattern C: child container override");

// #region child-override
// Production container — built once, never touched by tests.
const productionContainer = Container.fromModules(CoreModule);

await test("child container shadows PaymentGateway without mutating parent", async () => {
  const stubPayment = new StubPaymentGateway();
  const stubUser = new StubUserService().seed("u2", "bob@example.com");
  const stubEmail = new StubEmailService();

  const testChildContainer = productionContainer.createChild();
  testChildContainer.bind(UserServiceToken).toConstantValue(stubUser);
  testChildContainer.bind(PaymentGatewayToken).toConstantValue(stubPayment);
  testChildContainer.bind(EmailServiceToken).toConstantValue(stubEmail);
  testChildContainer.bind(OrderServiceToken).to(OrderProcessor).singleton();

  const orderService = testChildContainer.resolve(OrderServiceToken);
  orderService.placeOrder("u2", 25.0);

  assert(stubPayment.capturedPayments.length === 1, "child stub captured payment");

  // Parent's payment gateway is still the real Stripe one.
  const parentBindings = lookupBindings(productionContainer, PaymentGatewayToken);
  assert(parentBindings[0]?.kind === "class", "parent still holds real class binding");
});
// #endregion

await test("two independent child containers do not share state", async () => {
  const childAPayment = new StubPaymentGateway();
  const childBPayment = new StubPaymentGateway();

  const childAContainer = productionContainer.createChild();
  childAContainer.bind(UserServiceToken).toConstantValue(new StubUserService().seed("u1", "alice@example.com"));
  childAContainer.bind(PaymentGatewayToken).toConstantValue(childAPayment);
  childAContainer.bind(EmailServiceToken).toConstantValue(new StubEmailService());
  childAContainer.bind(OrderServiceToken).to(OrderProcessor).singleton();

  const childBContainer = productionContainer.createChild();
  childBContainer.bind(UserServiceToken).toConstantValue(new StubUserService().seed("u1", "alice@example.com"));
  childBContainer.bind(PaymentGatewayToken).toConstantValue(childBPayment);
  childBContainer.bind(EmailServiceToken).toConstantValue(new StubEmailService());
  childBContainer.bind(OrderServiceToken).to(OrderProcessor).singleton();

  childAContainer.resolve(OrderServiceToken).placeOrder("u1", 10);
  childBContainer.resolve(OrderServiceToken).placeOrder("u1", 20);

  assert(childAPayment.capturedPayments.length === 1, "child A has 1 payment");
  assert(childBPayment.capturedPayments.length === 1, "child B has 1 payment");
  assert(childAPayment.capturedPayments[0]?.amount === 10, "child A charged correct amount");
  assert(childBPayment.capturedPayments[0]?.amount === 20, "child B charged correct amount");
});

// ─────────────────────────────────────────────────────────────────────────────
// Pattern D — Factory helper that loads CoreModule then rebinds stubs
//
// ModuleBuilder only exposes bind() and import() — rebind() lives on Container.
// The pattern: load the production module first, then call container.rebind()
// for each stub. This is cleaner than a separate override module.
// ─────────────────────────────────────────────────────────────────────────────

section("Pattern D: factory helper with rebind");

function createTestContainer(
  stubUser: StubUserService,
  stubPayment: StubPaymentGateway,
): { container: ReturnType<typeof Container.create>; stubEmail: StubEmailService } {
  const stubEmail = new StubEmailService();
  const testContainer = Container.fromModules(CoreModule);
  testContainer.rebind(UserServiceToken).toConstantValue(stubUser);
  testContainer.rebind(PaymentGatewayToken).toConstantValue(stubPayment);
  testContainer.rebind(EmailServiceToken).toConstantValue(stubEmail);
  return { container: testContainer, stubEmail };
}

await test("module override replaces all three stubs", async () => {
  const stubUser = new StubUserService().seed("u1", "alice@example.com");
  const stubPayment = new StubPaymentGateway();
  const { container: testContainer, stubEmail } = createTestContainer(stubUser, stubPayment);

  const orderService = testContainer.resolve(OrderServiceToken);
  orderService.placeOrder("u1", 75);

  assert(stubPayment.capturedPayments[0]?.amount === 75, "correct amount charged via stub");
  assert(stubEmail.sentEmails[0]?.to === "alice@example.com", "email sent via stub");
});

// ─────────────────────────────────────────────────────────────────────────────
// Pattern E — validate(container) to catch wiring mistakes early
//
// validate() walks every singleton's declared dependencies and throws the error
// resolve() would for one that cannot resolve — a missing or mismatched binding,
// a captive scope or a cycle. Call it at suite start or at app startup.
// ─────────────────────────────────────────────────────────────────────────────

section("Pattern E: validate() for wiring checks");

await test("validate passes on a correctly wired container", async () => {
  const testContainer = Container.fromModules(CoreModule);
  validate(testContainer); // throws if any binding is broken
  assert(true, "validate() passed without throwing");
});

await test("an incomplete singleton graph fails validate() before any resolve", async () => {
  const testContainer = Container.create();
  testContainer.bind(OrderServiceToken).to(OrderProcessor).singleton();
  // Intentionally missing: UserService, PaymentGateway, EmailService

  let thrown: unknown;
  try {
    validate(testContainer);
  } catch (error) {
    thrown = error;
  }

  assert(thrown instanceof TokenNotBoundError, "validate() reports the first unbound dependency");
  assert(
    thrown instanceof TokenNotBoundError &&
      thrown.path.join(" → ") === "testing-patterns:OrderService → testing-patterns:UserService",
    "the error names the path from the singleton down to it",
  );
});

// ── Summary ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const passed = results.filter((testResult) => testResult.passed).length;
const failed = results.filter((testResult) => !testResult.passed).length;
console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
