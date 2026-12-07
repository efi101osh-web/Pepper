import { describe, expect, it } from "vitest";
import { repeatTarget } from "./repeat-target";

const site = "https://shop.test";

describe("repeatTarget", () => {
  it("finds the section when the visitor is already at that section's address", () => {
    expect(repeatTarget(`${site}/#contact`, `${site}/#contact`)).toBe("contact");
  });

  it("means the top of the page when the link has no section", () => {
    expect(repeatTarget(`${site}/products`, `${site}/products`)).toBe("");
  });

  it("leaves a link to a different section alone", () => {
    expect(repeatTarget(`${site}/#contact`, `${site}/#how-to-order`)).toBeNull();
    expect(repeatTarget(`${site}/#contact`, `${site}/`)).toBeNull();
  });

  it("leaves a link to a different page alone", () => {
    expect(repeatTarget(`${site}/#contact`, `${site}/products#contact`)).toBeNull();
    expect(repeatTarget(`${site}/`, `${site}/?from=advert`)).toBeNull();
  });
});
