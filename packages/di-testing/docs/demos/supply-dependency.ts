import { injectable, injectAll, injectOptional, token } from "@codefast/di";
import { createTestBed } from "@codefast/di-testing";
import { expect, it, vi } from "vitest";

// #region unit
interface Tax {
  rateFor(country: string): number;
}
interface Shop {
  readonly freeShippingFrom: number;
}
interface Club {
  discountFor(member: string): number;
}
interface Fee {
  on(amount: number): number;
}

const TaxToken = token<Tax>("shop:Tax");
const ShopToken = token<Shop>("shop:Shop");
const ClubToken = token<Club>("shop:Club");
const FeeToken = token<Fee>("shop:Fee");

@injectable([TaxToken, ShopToken, injectOptional(ClubToken), injectAll(FeeToken)])
class Cart {
  constructor(
    private readonly tax: Tax,
    private readonly shop: Shop,
    private readonly club: Club | undefined,
    private readonly fees: ReadonlyArray<Fee>,
  ) {}

  withTax(amount: number, country: string): number {
    return amount * (1 + this.tax.rateFor(country));
  }

  shipping(amount: number): number {
    return amount >= this.shop.freeShippingFrom ? 0 : 5;
  }

  discount(member: string): number {
    return this.club?.discountFor(member) ?? 0;
  }

  feesOn(amount: number): number {
    return this.fees.reduce((sum, fee) => sum + fee.on(amount), 0);
  }
}
// #endregion

const TestBed = createTestBed({ mockFactory: () => vi.fn() });

// #region stub
it("adds the tax of the country", () => {
  const { unit, mocks } = TestBed.solitary(Cart)
    .mock(TaxToken)
    .stub((fn) => ({ rateFor: fn().mockReturnValue(0.25) }))
    .compile();

  expect(unit.withTax(100, "SE")).toBe(125);
  expect(mocks.get(TaxToken).rateFor).toHaveBeenCalledWith("SE");
});
// #endregion

// #region using
it("ships for free from the amount the shop sets", () => {
  const shop = { freeShippingFrom: 50 };
  const { unit } = TestBed.solitary(Cart).mock(ShopToken).using(shop).compile();

  expect(unit.shipping(49)).toBe(5);
  expect(unit.shipping(50)).toBe(0);
});
// #endregion

// #region absent
it("gives no discount in a shop without a club", () => {
  const { unit } = TestBed.solitary(Cart).mock(ClubToken).absent().compile();

  expect(unit.discount("alice")).toBe(0);
});
// #endregion

// #region list
it("adds up every fee", () => {
  const { unit } = TestBed.solitary(Cart)
    .mock(FeeToken)
    .usingAll([{ on: () => 1 }, { on: (amount) => amount * 0.1 }])
    .compile();

  expect(unit.feesOn(20)).toBe(3);
});
// #endregion
