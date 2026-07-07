import { beforeEach, describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/login/route";
import { POST as signup } from "@/app/api/signup/route";
import { GET as getTasks, POST as postTask } from "@/app/api/tasks/route";
import { DELETE as deleteTask, PUT as putTask } from "@/app/api/tasks/[id]/route";
import { resetMockTasks, resetMockUsers } from "@/lib/mock-db";

async function signIn() {
  const response = await login(
    new Request("http://localhost/api/login", {
      method: "POST",
      body: JSON.stringify({ username: "test", password: "test123" }),
    }),
  );
  const body = (await response.json()) as { token: string };
  return body.token;
}

function authedRequest(url: string, token: string, init?: RequestInit) {
  return new Request(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

describe("mock API routes", () => {
  beforeEach(() => {
    resetMockTasks();
    resetMockUsers();
  });

  it("logs in with static credentials and rejects invalid credentials", async () => {
    const success = await login(
      new Request("http://localhost/api/login", {
        method: "POST",
        body: JSON.stringify({ username: "test", password: "test123" }),
      }),
    );
    const failure = await login(
      new Request("http://localhost/api/login", {
        method: "POST",
        body: JSON.stringify({ username: "test", password: "wrong" }),
      }),
    );

    expect(success.status).toBe(200);
    await expect(success.json()).resolves.toMatchObject({ user: { username: "test" } });
    expect(failure.status).toBe(401);
  });

  it("creates a user and rejects duplicate usernames", async () => {
    const success = await signup(
      new Request("http://localhost/api/signup", {
        method: "POST",
        body: JSON.stringify({
          name: "Kartik Prakash",
          username: "kartik",
          password: "test123",
        }),
      }),
    );
    const duplicate = await signup(
      new Request("http://localhost/api/signup", {
        method: "POST",
        body: JSON.stringify({
          name: "Someone Else",
          username: "kartik",
          password: "test123",
        }),
      }),
    );
    const invalid = await signup(
      new Request("http://localhost/api/signup", {
        method: "POST",
        body: JSON.stringify({
          name: "",
          username: "new-user",
          password: "test123",
        }),
      }),
    );

    expect(success.status).toBe(201);
    await expect(success.json()).resolves.toMatchObject({
      user: { username: "kartik", name: "Kartik Prakash" },
    });
    expect(duplicate.status).toBe(400);
    await expect(duplicate.json()).resolves.toEqual({ error: "That username is already taken." });
    expect(invalid.status).toBe(400);
  });

  it("requires auth for task requests", async () => {
    const response = await getTasks(new Request("http://localhost/api/tasks"));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("lists, creates, updates, and deletes tasks", async () => {
    const token = await signIn();
    const list = await getTasks(authedRequest("http://localhost/api/tasks", token));
    const listBody = (await list.json()) as { tasks: Array<{ id: string }> };

    expect(list.status).toBe(200);
    expect(listBody.tasks).toHaveLength(3);

    const created = await postTask(
      authedRequest("http://localhost/api/tasks", token, {
        method: "POST",
        body: JSON.stringify({
          title: "Ship assignment",
          description: "Finish the implementation.",
          status: "todo",
        }),
      }),
    );
    const createdBody = (await created.json()) as { task: { id: string } };

    expect(created.status).toBe(201);
    expect(createdBody.task.id).toBe("task-4");

    const updated = await putTask(
      authedRequest(`http://localhost/api/tasks/${createdBody.task.id}`, token, {
        method: "PUT",
        body: JSON.stringify({
          title: "Ship assignment",
          description: "Finish and verify the implementation.",
          status: "done",
        }),
      }),
      { params: Promise.resolve({ id: createdBody.task.id }) },
    );
    const updatedBody = (await updated.json()) as { task: { status: string } };

    expect(updated.status).toBe(200);
    expect(updatedBody.task.status).toBe("done");

    const deleted = await deleteTask(
      authedRequest(`http://localhost/api/tasks/${createdBody.task.id}`, token, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: createdBody.task.id }) },
    );

    expect(deleted.status).toBe(200);
    await expect(deleted.json()).resolves.toEqual({ id: createdBody.task.id });
  });

  it("keeps task data isolated per user", async () => {
    const testUserToken = await signIn();
    const signupResponse = await signup(
      new Request("http://localhost/api/signup", {
        method: "POST",
        body: JSON.stringify({
          name: "Kartik Prakash",
          username: "kartik",
          password: "test123",
        }),
      }),
    );
    const signupBody = (await signupResponse.json()) as { token: string };

    const newUserList = await getTasks(authedRequest("http://localhost/api/tasks", signupBody.token));
    const newUserListBody = (await newUserList.json()) as { tasks: Array<{ id: string }> };

    expect(newUserListBody.tasks).toHaveLength(0);

    await postTask(
      authedRequest("http://localhost/api/tasks", signupBody.token, {
        method: "POST",
        body: JSON.stringify({
          title: "Private task",
          description: "Only visible to the signed-up user.",
          status: "todo",
        }),
      }),
    );

    const testUserList = await getTasks(authedRequest("http://localhost/api/tasks", testUserToken));
    const testUserListBody = (await testUserList.json()) as { tasks: Array<{ title: string }> };
    const updatedNewUserList = await getTasks(
      authedRequest("http://localhost/api/tasks", signupBody.token),
    );
    const updatedNewUserListBody = (await updatedNewUserList.json()) as {
      tasks: Array<{ title: string }>;
    };

    expect(updatedNewUserListBody.tasks).toHaveLength(1);
    expect(updatedNewUserListBody.tasks[0].title).toBe("Private task");
    expect(testUserListBody.tasks.map((task) => task.title)).not.toContain("Private task");
  });

  it("returns validation and not-found errors", async () => {
    const token = await signIn();
    const invalidCreate = await postTask(
      authedRequest("http://localhost/api/tasks", token, {
        method: "POST",
        body: JSON.stringify({ title: "", description: "", status: "blocked" }),
      }),
    );
    const missingUpdate = await putTask(
      authedRequest("http://localhost/api/tasks/missing", token, {
        method: "PUT",
        body: JSON.stringify({
          title: "Missing",
          description: "Task does not exist.",
          status: "todo",
        }),
      }),
      { params: Promise.resolve({ id: "missing" }) },
    );
    const missingDelete = await deleteTask(
      authedRequest("http://localhost/api/tasks/missing", token, { method: "DELETE" }),
      { params: Promise.resolve({ id: "missing" }) },
    );

    expect(invalidCreate.status).toBe(400);
    expect(missingUpdate.status).toBe(404);
    expect(missingDelete.status).toBe(404);
  });
});
