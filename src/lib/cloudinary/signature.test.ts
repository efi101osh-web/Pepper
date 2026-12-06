import { describe, expect, it } from "vitest";
import { signUploadParams } from "./signature";

describe("signUploadParams", () => {
  it("matches the example in Cloudinary's signed-upload documentation", () => {
    const signature = signUploadParams(
      {
        eager: "w_400,h_300,c_pad|w_260,h_200,c_crop",
        public_id: "sample_image",
        timestamp: 1315060510,
      },
      "abcd",
    );
    expect(signature).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("ignores parameters Cloudinary excludes from the signature", () => {
    const base = { public_id: "x", timestamp: 1 };
    expect(signUploadParams({ ...base, api_key: "k", cloud_name: "c", resource_type: "image", file: "f" }, "s")).toBe(
      signUploadParams(base, "s"),
    );
  });
});
