import type { RootState } from "@/store/store";
import type { Task, TaskStatus } from "@/lib/types";

const STORAGE_KEY = "task-management-assignment-state";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return value === "todo" || value === "in-progress" || value === "done";
}

function isTask(value: unknown): value is Task {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.description === "string" &&
    isTaskStatus(value.status) &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}

function isTaskFilter(value: unknown): value is RootState["tasks"]["filter"] {
  return value === "all" || isTaskStatus(value);
}

function normalizePersistedState(value: unknown): Partial<RootState> | undefined {
  if (!isObject(value)) {
    return undefined;
  }

  const state: Partial<RootState> = {};

  if (isObject(value.auth)) {
    const persistedAuth = value.auth as Partial<RootState["auth"]>;

    state.auth = {
      user: persistedAuth.user ?? null,
      token: persistedAuth.token ?? null,
      status: persistedAuth.token ? "authenticated" : "idle",
      error: null,
      hasHydrated: true,
    };
  }

  if (isObject(value.tasks)) {
    const items = Array.isArray(value.tasks.items)
      ? value.tasks.items.filter(isTask)
      : [];

    state.tasks = {
      items,
      ownerId: typeof value.tasks.ownerId === "string" ? value.tasks.ownerId : null,
      status: "idle",
      mutationStatus: "idle",
      error: null,
      filter: isTaskFilter(value.tasks.filter) ? value.tasks.filter : "all",
    };
  }

  return state;
}

export function loadPersistedState(): Partial<RootState> | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  const rawState = window.localStorage.getItem(STORAGE_KEY);

  if (!rawState) {
    return undefined;
  }

  try {
    return normalizePersistedState(JSON.parse(rawState));
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return undefined;
  }
}

export function savePersistedState(state: RootState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      auth: {
        user: state.auth.user,
        token: state.auth.token,
        status: state.auth.token ? "authenticated" : "idle",
        error: null,
        hasHydrated: true,
      },
      tasks: {
        ...state.tasks,
        items: Array.isArray(state.tasks.items) ? state.tasks.items : [],
        status: "idle",
        mutationStatus: "idle",
        error: null,
      },
    }),
  );
}
