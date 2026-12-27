import { productionOrigin, resolveSiteOrigin } from "#site/site-origin";

describe("productionOrigin", () => {
  it("puts the hub on the apex and a package on its subdomain", () => {
    expect(productionOrigin("hub")).toBe("https://codefastlabs.com");
    expect(productionOrigin("di-testing")).toBe("https://di-testing.codefastlabs.com");
  });
});

describe("resolveSiteOrigin", () => {
  it("uses the site's VITE_SITE_URL_<ID> override without its trailing slash", () => {
    expect(resolveSiteOrigin("di-testing", { VITE_SITE_URL_DI_TESTING: "https://preview.example/" })).toBe(
      "https://preview.example",
    );
  });

  it("falls back to production when the override is unset, empty or another site's", () => {
    expect(resolveSiteOrigin("ui", {})).toBe("https://ui.codefastlabs.com");
    expect(resolveSiteOrigin("ui", { VITE_SITE_URL_UI: "" })).toBe("https://ui.codefastlabs.com");
    expect(resolveSiteOrigin("ui", { VITE_SITE_URL_DI: "https://preview.example" })).toBe(
      "https://ui.codefastlabs.com",
    );
  });
});
