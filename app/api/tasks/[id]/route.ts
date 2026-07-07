import { requireValidToken } from "@/lib/api-auth";
import { deleteTask, isTaskDraft, updateTask } from "@/lib/mock-db";

type TaskRouteContext = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, context: TaskRouteContext) {
  const auth = requireValidToken(request);

  if (!auth.authorized) {
    return auth.response;
  }

  const draft = await request.json().catch(() => null);

  if (!isTaskDraft(draft)) {
    return Response.json({ error: "A title, description, and valid status are required." }, { status: 400 });
  }

  const { id } = await context.params;
  const task = await updateTask(auth.payload.sub, id, draft);

  if (!task) {
    return Response.json({ error: "Task not found." }, { status: 404 });
  }

  return Response.json({ task });
}

export async function DELETE(request: Request, context: TaskRouteContext) {
  const auth = requireValidToken(request);

  if (!auth.authorized) {
    return auth.response;
  }

  const { id } = await context.params;

  if (!(await deleteTask(auth.payload.sub, id))) {
    return Response.json({ error: "Task not found." }, { status: 404 });
  }

  return Response.json({ id });
}
