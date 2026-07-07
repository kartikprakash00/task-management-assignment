import { requireValidToken } from "@/lib/api-auth";
import { createTask, getTasks, isTaskDraft } from "@/lib/mock-db";

export async function GET(request: Request) {
  const auth = requireValidToken(request);

  if (!auth.authorized) {
    return auth.response;
  }

  return Response.json({ tasks: await getTasks(auth.payload.sub) });
}

export async function POST(request: Request) {
  const auth = requireValidToken(request);

  if (!auth.authorized) {
    return auth.response;
  }

  const draft = await request.json().catch(() => null);

  if (!isTaskDraft(draft)) {
    return Response.json({ error: "A title, description, and valid status are required." }, { status: 400 });
  }

  const task = await createTask(auth.payload.sub, draft);

  if (!task) {
    return Response.json({ error: "Unable to create task." }, { status: 400 });
  }

  return Response.json({ task }, { status: 201 });
}
