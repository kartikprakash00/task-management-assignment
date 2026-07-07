import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ApiError, Task, TaskDraft, TaskStatus } from "@/lib/types";
import type { RootState } from "@/store/store";

export type TaskFilter = "all" | TaskStatus;

export type TasksState = {
  items: Task[];
  ownerId: string | null;
  status: "idle" | "loading" | "succeeded" | "error";
  mutationStatus: "idle" | "loading" | "error";
  error: string | null;
  filter: TaskFilter;
};

const initialState: TasksState = {
  items: [],
  ownerId: null,
  status: "idle",
  mutationStatus: "idle",
  error: null,
  filter: "all",
};

function authHeaders(state: RootState) {
  return {
    Authorization: `Bearer ${state.auth.token ?? ""}`,
    "Content-Type": "application/json",
  };
}

async function parseApiError(response: Response) {
  const body = (await response.json().catch(() => null)) as ApiError | null;
  return body?.error ?? "Something went wrong.";
}

type FetchTasksResult = {
  items: Task[];
  ownerId: string | null;
};

export const fetchTasks = createAsyncThunk<FetchTasksResult, void, { state: RootState; rejectValue: string }>(
  "tasks/fetchTasks",
  async (_value, { getState, rejectWithValue }) => {
    const state = getState();
    const response = await fetch("/api/tasks", {
      headers: authHeaders(state),
    });

    if (!response.ok) {
      return rejectWithValue(await parseApiError(response));
    }

    const data = (await response.json()) as { tasks: Task[] };
    return {
      items: data.tasks,
      ownerId: state.auth.user?.id ?? null,
    };
  },
);

export const createTask = createAsyncThunk<Task, TaskDraft, { state: RootState; rejectValue: string }>(
  "tasks/createTask",
  async (draft, { getState, rejectWithValue }) => {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: authHeaders(getState()),
      body: JSON.stringify(draft),
    });

    if (!response.ok) {
      return rejectWithValue(await parseApiError(response));
    }

    const data = (await response.json()) as { task: Task };
    return data.task;
  },
);

export const updateTask = createAsyncThunk<
  Task,
  { id: string; draft: TaskDraft },
  { state: RootState; rejectValue: string }
>("tasks/updateTask", async ({ id, draft }, { getState, rejectWithValue }) => {
  const response = await fetch(`/api/tasks/${id}`, {
    method: "PUT",
    headers: authHeaders(getState()),
    body: JSON.stringify(draft),
  });

  if (!response.ok) {
    return rejectWithValue(await parseApiError(response));
  }

  const data = (await response.json()) as { task: Task };
  return data.task;
});

export const deleteTask = createAsyncThunk<string, string, { state: RootState; rejectValue: string }>(
  "tasks/deleteTask",
  async (id, { getState, rejectWithValue }) => {
    const response = await fetch(`/api/tasks/${id}`, {
      method: "DELETE",
      headers: authHeaders(getState()),
    });

    if (!response.ok) {
      return rejectWithValue(await parseApiError(response));
    }

    const data = (await response.json()) as { id: string };
    return data.id;
  },
);

const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    setFilter: (state, action: PayloadAction<TaskFilter>) => {
      state.filter = action.payload;
    },
    restoreTasks: (_state, action: PayloadAction<TasksState>) => action.payload,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.items = [];
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.items = action.payload.items;
        state.ownerId = action.payload.ownerId;
        state.status = "succeeded";
        state.error = null;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.status = "error";
        state.error = action.payload ?? "Unable to load tasks.";
      })
      .addCase(createTask.pending, (state) => {
        state.mutationStatus = "loading";
        state.error = null;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.items = [action.payload, ...state.items];
        state.mutationStatus = "idle";
        state.error = null;
      })
      .addCase(createTask.rejected, (state, action) => {
        state.mutationStatus = "error";
        state.error = action.payload ?? "Unable to create task.";
      })
      .addCase(updateTask.pending, (state) => {
        state.mutationStatus = "loading";
        state.error = null;
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        state.items = state.items.map((task) =>
          task.id === action.payload.id ? action.payload : task,
        );
        state.mutationStatus = "idle";
        state.error = null;
      })
      .addCase(updateTask.rejected, (state, action) => {
        state.mutationStatus = "error";
        state.error = action.payload ?? "Unable to update task.";
      })
      .addCase(deleteTask.pending, (state) => {
        state.mutationStatus = "loading";
        state.error = null;
      })
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.items = state.items.filter((task) => task.id !== action.payload);
        state.mutationStatus = "idle";
        state.error = null;
      })
      .addCase(deleteTask.rejected, (state, action) => {
        state.mutationStatus = "error";
        state.error = action.payload ?? "Unable to delete task.";
      });
  },
});

export const { restoreTasks, setFilter } = tasksSlice.actions;
export const tasksReducer = tasksSlice.reducer;
