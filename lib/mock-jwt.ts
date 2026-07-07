import { createHmac, timingSafeEqual } from "crypto";
import type { User } from "@/lib/types";

const MOCK_JWT_SECRET = process.env.JWT_SECRET ?? "task-management-assignment-secret";
const TOKEN_TTL_SECONDS = Number(process.env.JWT_EXPIRES_IN_SECONDS ?? 60 * 60);

type JwtHeader = {
  alg: "HS256";
  typ: "JWT";
};

export type JwtPayload = {
  sub: string;
  username: string;
  name: string;
  exp: number;
};

export type JwtVerification =
  | { valid: true; payload: JwtPayload }
  | { valid: false; error: "missing" | "malformed" | "signature" | "expired" };

function toBase64Url(value: string) {
  return Buffer.from(value)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function fromBase64Url(value: string) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  return Buffer.from(normalized, "base64").toString("utf8");
}

function sign(message: string) {
  return createHmac("sha256", MOCK_JWT_SECRET)
    .update(message)
    .digest("base64url");
}

function signaturesMatch(expected: string, received: string) {
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function createMockJwt(user: User, issuedAtMs = Date.now()) {
  const header: JwtHeader = { alg: "HS256", typ: "JWT" };
  const payload: JwtPayload = {
    sub: user.id,
    username: user.username,
    name: user.name,
    exp: Math.floor(issuedAtMs / 1000) + TOKEN_TTL_SECONDS,
  };
  const encodedHeader = toBase64Url(JSON.stringify(header));
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;

  return `${unsignedToken}.${sign(unsignedToken)}`;
}

export function verifyMockJwt(
  token: string | null | undefined,
  nowMs = Date.now(),
): JwtVerification {
  if (!token) {
    return { valid: false, error: "missing" };
  }

  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => part.length === 0)) {
    return { valid: false, error: "malformed" };
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  const expectedSignature = sign(`${encodedHeader}.${encodedPayload}`);

  if (!signaturesMatch(expectedSignature, signature)) {
    return { valid: false, error: "signature" };
  }

  try {
    const header = JSON.parse(fromBase64Url(encodedHeader)) as JwtHeader;
    const payload = JSON.parse(fromBase64Url(encodedPayload)) as JwtPayload;

    if (header.alg !== "HS256" || header.typ !== "JWT" || !payload.sub) {
      return { valid: false, error: "malformed" };
    }

    if (payload.exp <= Math.floor(nowMs / 1000)) {
      return { valid: false, error: "expired" };
    }

    return { valid: true, payload };
  } catch {
    return { valid: false, error: "malformed" };
  }
}

export function extractBearerToken(authorization: string | null) {
  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice("Bearer ".length).trim();
}
