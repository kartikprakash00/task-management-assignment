import { describe, expect, it } from "vitest";
import { authReducer, loginUser, logout, signupUser } from "@/store/authSlice";
import {
  createTask,
  deleteTask,
  fetchTasks,
  setFilter,
  tasksReducer,
  updateTask,
} from "@/store/tasksSlice";
import type { Task } from "@/lib/types";

const task: Task = {
  id: "task-1",
  title: "A task",
  description: "A task description",
  status: "todo",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-07-01T00:00:00.000Z",
};

describe("auth slice", () => {
  it("handles login lifecycle and logout", () => {
    const pending = authReducer(undefined, loginUser.pending("", { username: "test", password: "test123" }));
    const fulfilled = authReducer(
      pending,
      loginUser.fulfilled(
        {
          token: "token",
          user: { id: "user-1", username: "test", name: "Test User" },
        },
        "",
        { username: "test", password: "test123" },
      ),
    );
    const rejected = authReducer(
      undefined,
      loginUser.rejected(new Error("Nope"), "", { username: "test", password: "bad" }, "Invalid"),
    );

    expect(pending.status).toBe("loading");
    expect(fulfilled.status).toBe("authenticated");
    expect(fulfilled.token).toBe("token");
    expect(authReducer(fulfilled, logout()).token).toBeNull();
    expect(rejected.status).toBe("error");
    expect(rejected.error).toBe("Invalid");
  });

  it("handles signup lifecycle", () => {
    const pending = authReducer(
      undefined,
      signupUser.pending("", { name: "Kartik Prakash", username: "kartik", password: "test123" }),
    );
    const fulfilled = authReducer(
      pending,
      signupUser.fulfilled(
        {
          token: "token",
          user: { id: "user-2", username: "kartik", name: "Kartik Prakash" },
        },
        "",
        { name: "Kartik Prakash", username: "kartik", password: "test123" },
      ),
    );
    const rejected = authReducer(
      undefined,
      signupUser.rejected(
        new Error("Nope"),
        "",
        { name: "Kartik Prakash", username: "test", password: "test123" },
        "That username is already taken.",
      ),
    );

    expect(pending.status).toBe("loading");
    expect(fulfilled.user?.username).toBe("kartik");
    expect(rejected.error).toBe("That username is already taken.");
  });
});

describe("tasks slice", () => {
  it("handles fetch, filters, create, update, and delete", () => {
    const fetched = tasksReducer(undefined, fetchTasks.fulfilled({ items: [task], ownerId: "user-1" }, ""));
    const filtered = tasksReducer(fetched, setFilter("todo"));
    const createdTask = { ...task, id: "task-2", title: "New task" };
    const created = tasksReducer(
      filtered,
      createTask.fulfilled(createdTask, "", {
        title: "New task",
        description: "A task description",
        status: "todo",
      }),
    );
    const updatedTask = { ...createdTask, status: "done" as const };
    const updated = tasksReducer(
      created,
      updateTask.fulfilled(updatedTask, "", {
        id: createdTask.id,
        draft: {
          title: createdTask.title,
          description: createdTask.description,
          status: "done",
        },
      }),
    );
    const deleted = tasksReducer(updated, deleteTask.fulfilled(createdTask.id, "", createdTask.id));

    expect(fetched.items).toEqual([task]);
    expect(fetched.ownerId).toBe("user-1");
    expect(filtered.filter).toBe("todo");
    expect(created.items[0].id).toBe("task-2");
    expect(updated.items[0].status).toBe("done");
    expect(deleted.items.map((item) => item.id)).toEqual(["task-1"]);
  });

  it("stores async errors", () => {
    const fetchError = tasksReducer(undefined, fetchTasks.rejected(new Error("Nope"), "", undefined, "Unauthorized"));
    const createError = tasksReducer(
      fetchError,
      createTask.rejected(
        new Error("Nope"),
        "",
        { title: "A", description: "B", status: "todo" },
        "Bad draft",
      ),
    );
    const updateError = tasksReducer(
      createError,
      updateTask.rejected(
        new Error("Nope"),
        "",
        { id: "task-1", draft: { title: "A", description: "B", status: "todo" } },
        "Missing",
      ),
    );
    const deleteError = tasksReducer(
      updateError,
      deleteTask.rejected(new Error("Nope"), "", "task-1", "Delete failed"),
    );

    expect(fetchError.error).toBe("Unauthorized");
    expect(createError.error).toBe("Bad draft");
    expect(updateError.error).toBe("Missing");
    expect(deleteError.error).toBe("Delete failed");
  });
});
