import { describe, expect, it } from "vitest";
import { extractBearerToken, createMockJwt, verifyMockJwt } from "@/lib/mock-jwt";
import type { User } from "@/lib/types";

const user: User = {
  id: "user-1",
  username: "test",
  name: "Test User",
};

describe("mock jwt", () => {
  it("creates and verifies a JWT-shaped token", () => {
    const token = createMockJwt(user, 1_000);
    const verification = verifyMockJwt(token, 1_500);

    expect(token.split(".")).toHaveLength(3);
    expect(verification.valid).toBe(true);
    if (verification.valid) {
      expect(verification.payload.sub).toBe(user.id);
      expect(verification.payload.username).toBe(user.username);
    }
  });

  it("rejects missing, malformed, tampered, and expired tokens", () => {
    const token = createMockJwt(user, 1_000);
    const tampered = token.replace(/.$/, "x");

    expect(verifyMockJwt(null)).toEqual({ valid: false, error: "missing" });
    expect(verifyMockJwt("not-a-jwt")).toEqual({ valid: false, error: "malformed" });
    expect(verifyMockJwt(tampered)).toEqual({ valid: false, error: "signature" });
    expect(verifyMockJwt(token, 60 * 60 * 1_000 + 1_001)).toEqual({
      valid: false,
      error: "expired",
    });
  });

  it("extracts bearer tokens from authorization headers", () => {
    expect(extractBearerToken("Bearer abc.def.ghi")).toBe("abc.def.ghi");
    expect(extractBearerToken("Token abc")).toBeNull();
    expect(extractBearerToken(null)).toBeNull();
  });
});
