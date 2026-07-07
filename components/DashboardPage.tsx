"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { logout } from "@/store/authSlice";
import {
  createTask,
  deleteTask,
  fetchTasks,
  setFilter,
  updateTask,
  type TaskFilter,
} from "@/store/tasksSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Task, TaskDraft, TaskStatus } from "@/lib/types";
import { Navbar } from "@/components/Navbar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const statusOptions: Array<{ value: TaskStatus; label: string }> = [
  { value: "todo", label: "Todo" },
  { value: "in-progress", label: "In progress" },
  { value: "done", label: "Done" },
];

const filterOptions: Array<{ value: TaskFilter; label: string }> = [
  { value: "all", label: "All" },
  ...statusOptions,
];

const emptyDraft: TaskDraft = {
  title: "",
  description: "",
  status: "todo",
};

function statusClasses(status: TaskStatus) {
  switch (status) {
    case "done":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:border-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-100";
    case "in-progress":
      return "bg-amber-50 text-amber-700 border-amber-200 dark:border-amber-600 dark:bg-amber-950/70 dark:text-amber-100";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200 dark:border-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-100";
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function TaskListSkeleton() {
  return (
    <div aria-label="Loading tasks" className="grid gap-4" role="status">
      {[0, 1, 2].map((item) => (
        <article
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-cyan-900/60 dark:bg-[#111c2f] dark:shadow-cyan-950/20"
          key={item}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-4 h-4 w-full max-w-xl" />
              <Skeleton className="mt-2 h-4 w-4/5 max-w-lg" />
              <Skeleton className="mt-4 h-3 w-28" />
            </div>
            <div className="flex flex-col gap-2 md:justify-end">
              <Skeleton className="h-9 w-[182px]" />
              <div className="flex flex-wrap gap-2 justify-end">
              <Skeleton className="h-9 w-16" />
              <Skeleton className="h-9 w-20" />
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const auth = useAppSelector((state) => state.auth);
  const tasksState = useAppSelector((state) => state.tasks);
  const tasks = useMemo(
    () => (Array.isArray(tasksState.items) ? tasksState.items : []),
    [tasksState.items],
  );
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  useEffect(() => {
    if (!auth.hasHydrated) {
      return;
    }

    if (!auth.token) {
      router.replace("/login");
      return;
    }

    if (tasksState.status === "loading") {
      return;
    }

    if (tasksState.ownerId !== auth.user?.id) {
      void dispatch(fetchTasks());
    }
  }, [
    auth.hasHydrated,
    auth.token,
    auth.user?.id,
    dispatch,
    router,
    tasksState.ownerId,
    tasksState.status,
  ]);

  const filteredTasks = useMemo(() => {
    if (tasksState.filter === "all") {
      return tasks;
    }

    return tasks.filter((task) => task.status === tasksState.filter);
  }, [tasksState.filter, tasks]);

  const taskCounts = useMemo(
    () => ({
      all: tasks.length,
      todo: tasks.filter((task) => task.status === "todo").length,
      "in-progress": tasks.filter((task) => task.status === "in-progress").length,
      done: tasks.filter((task) => task.status === "done").length,
    }),
    [tasks],
  );

  function resetForm() {
    setDraft(emptyDraft);
    setEditingTask(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (editingTask) {
      void dispatch(updateTask({ id: editingTask.id, draft }));
    } else {
      void dispatch(createTask(draft));
    }

    resetForm();
  }

  function handleEdit(task: Task) {
    setEditingTask(task);
    setDraft({
      title: task.title,
      description: task.description,
      status: task.status,
    });
  }

  function handleLogout() {
    dispatch(logout());
    router.replace("/login");
  }

  if (!auth.hasHydrated || !auth.token) {
    return null;
  }

  return (
    <main className="min-h-screen bg-background text-foreground dark:bg-[#0b1120]">
      <Navbar onLogout={handleLogout} userName={auth.user?.name} />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[360px_1fr] lg:px-8">
        <aside className="h-fit rounded-lg border lg:sticky lg:top-6 border-slate-200 bg-white p-5 shadow-sm dark:border-cyan-900/60 dark:bg-[#111c2f] dark:shadow-cyan-950/20">
          <h2 className="text-lg font-semibold">{editingTask ? "Edit task" : "Create task"}</h2>
          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Title</span>
              <Input
                className="mt-2 h-10"
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                required
                value={draft.title}
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Description</span>
              <textarea
                className="mt-2 min-h-28 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:border-cyan-400 dark:focus:ring-cyan-950"
                onChange={(event) =>
                  setDraft((current) => ({ ...current, description: event.target.value }))
                }
                required
                value={draft.description}
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Status</span>
              <Select
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, status: value as TaskStatus }))
                }
                value={draft.status}
              >
                <SelectTrigger aria-label="Status" className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <div className="flex gap-3">
              <Button
                className="h-10 flex-1"
                disabled={tasksState.mutationStatus === "loading"}
                type="submit"
                variant="teal"
              >
                {editingTask ? "Save task" : "Add task"}
              </Button>
              {editingTask ? (
                <Button
                  className="h-10"
                  onClick={resetForm}
                  variant="outline"
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </aside>

        <section className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-cyan-900/60 dark:bg-[#111c2f] dark:shadow-cyan-950/20">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Tasks</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{tasks.length} total tasks</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                {filterOptions.map((option) => (
                  <Button
                    key={option.value}
                    onClick={() => dispatch(setFilter(option.value))}
                    size="sm"
                    variant={tasksState.filter === option.value ? "default" : "outline"}
                  >
                    {option.label} {taskCounts[option.value]}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {tasksState.error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-100">
              {tasksState.error}
            </div>
          ) : null}

          {tasksState.status === "loading" ? (    
            <TaskListSkeleton />
          ) : null}

          {tasksState.status !== "loading" && filteredTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center dark:border-cyan-700 dark:bg-[#111c2f]">
              <h3 className="text-base font-semibold">No tasks found</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Create a task or change the current filter.</p>
            </div>
          ) : null}

          <div className="grid gap-4">
            {filteredTasks.map((task) => (
              <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-cyan-900/60 dark:bg-[#111c2f] dark:shadow-cyan-950/20" key={task.id}>
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold">{task.title}</h3>
                      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClasses(task.status)}`}>
                        {statusOptions.find((option) => option.value === task.status)?.label}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{task.description}</p>
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Updated {formatDate(task.updatedAt)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 md:justify-end">
                    <Select
                      onValueChange={(value) =>
                        void dispatch(
                          updateTask({
                            id: task.id,
                            draft: {
                              title: task.title,
                              description: task.description,
                              status: value as TaskStatus,
                            },
                          }),
                        )
                      }
                      value={task.status}
                    >
                      <SelectTrigger
                        aria-label={`Status for ${task.title}`}
                        className="h-9 w-[132px] px-2"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={() => handleEdit(task)}
                      size="sm"
                      variant="outline"
                    >
                      Edit
                    </Button>
                    <Button
                      onClick={() => void dispatch(deleteTask(task.id))}
                      size="sm"
                      variant="destructive"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
