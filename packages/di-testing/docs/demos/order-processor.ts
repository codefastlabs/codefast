import { injectable, token } from "@codefast/di";
// #region hero
import { createTestBed } from "@codefast/di-testing";
import { expect, it, vi } from "vitest";
// #endregion

// #region unit
interface UserService {
  findUser(id: string): { id: string; email: string };
}
interface PaymentGateway {
  charge(userId: string, amount: number): void;
}
interface EmailService {
  send(to: string, body: string): void;
}

const UserServiceToken = token<UserService>("app:UserService");
const PaymentGatewayToken = token<PaymentGateway>("app:PaymentGateway");
const EmailServiceToken = token<EmailService>("app:EmailService");

@injectable([UserServiceToken, PaymentGatewayToken, EmailServiceToken])
class OrderProcessor {
  constructor(
    private readonly users: UserService,
    private readonly payments: PaymentGateway,
    private readonly email: EmailService,
  ) {}

  placeOrder(userId: string, amount: number): string {
    const user = this.users.findUser(userId);
    this.payments.charge(userId, amount);
    this.email.send(user.email, `Order confirmed — ${String(amount)}`);
    return `ord-${userId}`;
  }
}
// #endregion

// #region hero entry
// The suite's entry point on Vitest spies.
const TestBed = createTestBed({ mockFactory: () => vi.fn() });
// #endregion

// #region hero test
it("charges then emails a confirmation", () => {
  const { unit, mocks } = TestBed.solitary(OrderProcessor)
    .mock(UserServiceToken)
    .stub((fn) => ({
      findUser: fn().mockReturnValue({ id: "u1", email: "alice@example.com" }),
    }))
    .compile();

  unit.placeOrder("u1", 42);

  expect(mocks.get(PaymentGatewayToken).charge).toHaveBeenCalledWith("u1", 42);
});
// #endregion
