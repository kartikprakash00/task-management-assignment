import { extractBearerToken, verifyMockJwt } from "@/lib/mock-jwt";

export function requireValidToken(request: Request) {
  const token = extractBearerToken(request.headers.get("authorization"));
  const verification = verifyMockJwt(token);

  if (!verification.valid) {
    return {
      authorized: false as const,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return {
    authorized: true as const,
    payload: verification.payload,
  };
}
