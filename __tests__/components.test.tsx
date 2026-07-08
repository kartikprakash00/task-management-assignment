import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardPage } from "@/components/DashboardPage";
import { LoginPage } from "@/components/LoginPage";
import { SignupPage } from "@/components/SignupPage";
import { makeStore, type RootState } from "@/store/store";

const router = vi.hoisted(() => ({
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

function renderWithStore(ui: React.ReactElement, preloadedState?: Partial<RootState>) {
  const store = makeStore(preloadedState);
  return {
    store,
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}

describe("app components", () => {
  beforeEach(() => {
    router.replace.mockReset();
    document.documentElement.classList.remove("dark");
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("logs in and redirects to the dashboard", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          token: "token",
          user: { id: "user-1", username: "test", name: "Test User" },
        }),
        { status: 200 },
      ),
    );

    renderWithStore(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/^username$/i), "test");
    await userEvent.type(screen.getByLabelText(/^password$/i), "test123");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/login", expect.any(Object)));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("shows login API errors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Invalid username or password." }), { status: 401 }),
    );

    renderWithStore(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/^username$/i), "test");
    await userEvent.clear(screen.getByLabelText(/^password$/i));
    await userEvent.type(screen.getByLabelText(/^password$/i), "wrong");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Invalid username or password.")).toBeInTheDocument();
  });

  it("toggles dark mode from the auth pages", async () => {
    renderWithStore(<LoginPage />);

    const toggle = screen.getByRole("button", { name: /switch to dark mode/i });
    await userEvent.click(toggle);

    expect(document.documentElement).toHaveClass("dark");
    expect(window.localStorage.getItem("taskflow-theme")).toBe("dark");

    await userEvent.click(screen.getByRole("button", { name: /switch to light mode/i }));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(window.localStorage.getItem("taskflow-theme")).toBe("light");
  });

  it("creates an account and redirects to the dashboard", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          token: "token",
          user: { id: "user-2", username: "kartik", name: "Kartik Prakash" },
        }),
        { status: 201 },
      ),
    );

    renderWithStore(<SignupPage />);
    await userEvent.type(screen.getByLabelText(/^name$/i), "Kartik Prakash");
    await userEvent.type(screen.getByLabelText(/^username$/i), "kartik");
    await userEvent.type(screen.getByLabelText(/^password$/i), "test123");
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/signup", expect.any(Object)));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("renders dashboard empty state and redirects when logged out", () => {
    renderWithStore(<DashboardPage />, {
      auth: {
        user: null,
        token: null,
        status: "idle",
        error: null,
        hasHydrated: true,
      },
    });
    expect(router.replace).toHaveBeenCalledWith("/login");

    renderWithStore(<DashboardPage />, {
      auth: {
        user: { id: "user-1", username: "test", name: "Test User" },
        token: "token",
        status: "authenticated",
        error: null,
        hasHydrated: true,
      },
      tasks: {
        items: [],
        ownerId: "user-1",
        status: "succeeded",
        mutationStatus: "idle",
        error: null,
        filter: "all",
      },
    });

    expect(screen.getByText("No tasks found")).toBeInTheDocument();
  });

  it("creates, edits, filters, deletes, and logs out from the dashboard", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          task: {
            id: "task-2",
            title: "New task",
            description: "New description",
            status: "todo",
            createdAt: "2026-07-01T00:00:00.000Z",
            updatedAt: "2026-07-01T00:00:00.000Z",
          },
        }),
        { status: 201 },
      ),
    );
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          task: {
            id: "task-1",
            title: "Existing task",
            description: "Updated description",
            status: "done",
            createdAt: "2026-07-01T00:00:00.000Z",
            updatedAt: "2026-07-02T00:00:00.000Z",
          },
        }),
        { status: 200 },
      ),
    );
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: "task-1" }), { status: 200 }));

    renderWithStore(<DashboardPage />, {
      auth: {
        user: { id: "user-1", username: "test", name: "Test User" },
        token: "token",
        status: "authenticated",
        error: null,
        hasHydrated: true,
      },
      tasks: {
        items: [
          {
            id: "task-1",
            title: "Existing task",
            description: "Existing description",
            status: "todo",
            createdAt: "2026-07-01T00:00:00.000Z",
            updatedAt: "2026-07-01T00:00:00.000Z",
          },
        ],
        ownerId: "user-1",
        status: "succeeded",
        mutationStatus: "idle",
        error: null,
        filter: "all",
      },
    });

    await userEvent.type(screen.getByLabelText(/title/i), "New task");
    await userEvent.type(screen.getByLabelText(/description/i), "New description");
    await userEvent.click(screen.getByRole("button", { name: /add task/i }));
    expect(await screen.findByText("New task")).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole("button", { name: /edit/i })[0]);
    await userEvent.clear(screen.getByLabelText(/description/i));
    await userEvent.type(screen.getByLabelText(/description/i), "Updated description");
    await userEvent.click(screen.getByRole("combobox", { name: /^status$/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Done" }));
    await userEvent.click(screen.getByRole("button", { name: /save task/i }));
    expect(await screen.findByText("Updated description")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /done/i }));
    expect(screen.getByText("Existing task")).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole("button", { name: /delete/i })[0]);
    expect(screen.getByRole("dialog", { name: /delete task/i })).toBeInTheDocument();
    expect(screen.getByText(/"Existing task"/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^delete task$/i }));
    await waitFor(() => expect(screen.queryByText("Existing task")).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: /logout/i }));
    expect(router.replace).toHaveBeenCalledWith("/login");
  });
});
