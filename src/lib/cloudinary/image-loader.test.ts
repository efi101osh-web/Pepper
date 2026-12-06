import { describe, expect, it } from "vitest";
import cloudinaryLoader from "./image-loader";

describe("cloudinaryLoader", () => {
  it("inserts a resize and auto-format transformation", () => {
    expect(
      cloudinaryLoader({ src: "https://res.cloudinary.com/demo/image/upload/v1712/store/pepper.jpg", width: 640 }),
    ).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_640/v1712/store/pepper.jpg");
  });

  it("leaves other images alone", () => {
    expect(cloudinaryLoader({ src: "/icon.png", width: 64 })).toBe("/icon.png");
  });
});
