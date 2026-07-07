import { toServerError } from "@/lib/api-errors";
import { authenticateUser } from "@/lib/mock-db";
import { createMockJwt } from "@/lib/mock-jwt";
import type { LoginRequest } from "@/lib/types";

export async function POST(request: Request) {
  const credentials = (await request.json().catch(() => null)) as LoginRequest | null;

  if (!credentials?.username || !credentials.password) {
    return Response.json({ error: "Username and password are required." }, { status: 400 });
  }

  try {
    const user = await authenticateUser(credentials);

    if (!user) {
      return Response.json({ error: "Invalid username or password." }, { status: 401 });
    }

    return Response.json({
      token: createMockJwt(user),
      user,
    });
  } catch (error) {
    const serverError = toServerError(error);
    return Response.json({ error: serverError.error }, { status: serverError.status });
  }
}
