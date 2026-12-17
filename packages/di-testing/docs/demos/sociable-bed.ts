import { injectable, token } from "@codefast/di";
import { createTestBed } from "@codefast/di-testing";
import { expect, it, vi } from "vitest";

// #region graph
interface TaxPolicy {
  rateFor(currency: string): number;
}
interface PaymentGateway {
  charge(orderId: string, amount: number): void;
}
interface Logger {
  log(message: string): void;
}

const TaxPolicyToken = token<TaxPolicy>("shop:TaxPolicy");
const PaymentGatewayToken = token<PaymentGateway>("shop:PaymentGateway");
const LoggerToken = token<Logger>("shop:Logger");

@injectable()
class DiscountPolicy {
  off(amount: number): number {
    return amount * 0.9;
  }
}

@injectable([TaxPolicyToken, DiscountPolicy])
class PricingService {
  constructor(
    private readonly tax: TaxPolicy,
    private readonly discount: DiscountPolicy,
  ) {}

  total(amount: number, currency: string): number {
    return this.discount.off(amount) * (1 + this.tax.rateFor(currency));
  }
}

@injectable([PricingService, PaymentGatewayToken, LoggerToken])
class CheckoutService {
  constructor(
    private readonly pricing: PricingService,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
  ) {}

  checkout(amount: number, currency: string): number {
    const total = this.pricing.total(amount, currency);
    this.gateway.charge("order-1", total);
    this.logger.log(`charged ${String(total)}`);
    return total;
  }
}
// #endregion

// #region mocked exposed
const VitestTestBed = createTestBed({ mockFactory: () => vi.fn() });

const bedFor = () =>
  VitestTestBed.sociable(CheckoutService)
    .expose(PricingService)
    .mock(TaxPolicyToken)
    .stub((fn) => ({ rateFor: fn().mockReturnValue(0.1) }));
// #endregion

// #region mocked
it("keeps the exposed collaborator real while tokens stay mocked", () => {
  const { unit, mocks } = bedFor()
    .mock(DiscountPolicy)
    .stub((fn) => ({ off: fn().mockReturnValue(50) }))
    .compile();

  const total = unit.checkout(100, "USD");

  // Real PricingService math runs over the stubbed tax boundary.
  expect(total).toBeCloseTo(55);
  expect(mocks.get(PaymentGatewayToken).charge).toHaveBeenCalledWith("order-1", total);
  expect(mocks.get(TaxPolicyToken).rateFor).toHaveBeenCalledWith("USD");
});
// #endregion

// #region exposed
it("exposes a whole real subtree when every class is exposed", () => {
  const { unit } = bedFor().expose(DiscountPolicy).compile();

  // The real discount and the real pricing both apply.
  expect(unit.checkout(100, "USD")).toBeCloseTo(99);
});
// #endregion
