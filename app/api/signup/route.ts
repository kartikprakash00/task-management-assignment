import { toServerError } from "@/lib/api-errors";
import { createUser } from "@/lib/mock-db";
import { createMockJwt } from "@/lib/mock-jwt";
import type { SignupRequest } from "@/lib/types";

export async function POST(request: Request) {
  const credentials = (await request.json().catch(() => null)) as SignupRequest | null;

  if (!credentials?.name || !credentials.username || !credentials.password) {
    return Response.json(
      { error: "Name, username, and password are required." },
      { status: 400 },
    );
  }

  try {
    const result = await createUser(credentials);

    if (!result.user) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json(
      {
        token: createMockJwt(result.user),
        user: result.user,
      },
      { status: 201 },
    );
  } catch (error) {
    const serverError = toServerError(error);
    return Response.json({ error: serverError.error }, { status: serverError.status });
  }
}
