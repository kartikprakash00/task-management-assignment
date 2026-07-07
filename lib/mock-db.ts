import bcrypt from "bcryptjs";
import { ObjectId, type Collection } from "mongodb";
import { getMongoDb, shouldUseMongoDb } from "@/lib/mongodb";
import type { LoginRequest, SignupRequest, Task, TaskDraft, TaskStatus, User } from "@/lib/types";

export const MOCK_USER: User = {
  id: "user-1",
  username: "test",
  name: "Test User",
};

const MOCK_PASSWORD = "test123";
const BCRYPT_SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
const initialUsers = [{ ...MOCK_USER, password: MOCK_PASSWORD }];

const initialTasks: Task[] = [
  {
    id: "task-1",
    title: "Review assignment scope",
    description: "Confirm auth, CRUD, mock API, persistence, and responsive UI requirements.",
    status: "done",
    createdAt: "2026-07-01T09:00:00.000Z",
    updatedAt: "2026-07-01T10:30:00.000Z",
  },
  {
    id: "task-2",
    title: "Build task dashboard",
    description: "Create list, filters, create/edit form, status changes, and delete action.",
    status: "in-progress",
    createdAt: "2026-07-02T11:00:00.000Z",
    updatedAt: "2026-07-03T08:15:00.000Z",
  },
  {
    id: "task-3",
    title: "Write tests and README",
    description: "Document credentials, mocked endpoints, project structure, and quality commands.",
    status: "todo",
    createdAt: "2026-07-04T14:20:00.000Z",
    updatedAt: "2026-07-04T14:20:00.000Z",
  },
];

let tasksByUserId: Record<string, Task[]> = {
  [MOCK_USER.id]: initialTasks.map((task) => ({ ...task })),
};
let idCountersByUserId: Record<string, number> = {
  [MOCK_USER.id]: initialTasks.length + 1,
};
let users = initialUsers.map((user) => ({ ...user }));
let userIdCounter = initialUsers.length + 1;

type UserDocument = {
  _id: ObjectId;
  name: string;
  username: string;
  passwordHash: string;
  createdAt: Date;
};

type TaskDocument = {
  _id: ObjectId;
  userId: ObjectId;
  title: string;
  description: string;
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
};

let indexesReady = false;

async function getUsersCollection(): Promise<Collection<UserDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<UserDocument>("users");

  if (!indexesReady) {
    await collection.createIndex({ username: 1 }, { unique: true });
    await db.collection<TaskDocument>("tasks").createIndex({ userId: 1 });
    indexesReady = true;
  }

  return collection;
}

async function getTasksCollection(): Promise<Collection<TaskDocument>> {
  const db = await getMongoDb();
  return db.collection<TaskDocument>("tasks");
}

function toMongoUser(user: UserDocument): User {
  return {
    id: user._id.toString(),
    username: user.username,
    name: user.name,
  };
}

function toMongoTask(task: TaskDocument): Task {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    status: task.status,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

async function ensureDemoUser() {
  const usersCollection = await getUsersCollection();
  const existingUser = await usersCollection.findOne({ username: MOCK_USER.username });

  if (existingUser) {
    return existingUser;
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash(MOCK_PASSWORD, BCRYPT_SALT_ROUNDS);
  const insertResult = await usersCollection.insertOne({
    _id: new ObjectId(),
    name: MOCK_USER.name,
    username: MOCK_USER.username,
    passwordHash,
    createdAt: now,
  });

  const user = await usersCollection.findOne({ _id: insertResult.insertedId });

  if (!user) {
    throw new Error("Unable to create demo user.");
  }

  const tasksCollection = await getTasksCollection();
  const existingTasks = await tasksCollection.countDocuments({ userId: user._id });

  if (existingTasks === 0) {
    await tasksCollection.insertMany(
      initialTasks.map((task) => ({
        _id: new ObjectId(),
        userId: user._id,
        title: task.title,
        description: task.description,
        status: task.status,
        createdAt: new Date(task.createdAt),
        updatedAt: new Date(task.updatedAt),
      })),
    );
  }

  return user;
}

export async function authenticateUser(credentials: LoginRequest) {
  if (shouldUseMongoDb()) {
    const username = credentials.username.trim();
    const usersCollection = await getUsersCollection();

    if (username === MOCK_USER.username) {
      await ensureDemoUser();
    }

    const user = await usersCollection.findOne({ username });

    if (!user) {
      return null;
    }

    const isValidPassword = await bcrypt.compare(credentials.password, user.passwordHash);
    return isValidPassword ? toMongoUser(user) : null;
  }

  const user = users.find(
    (candidate) =>
      candidate.username === credentials.username.trim() && candidate.password === credentials.password,
  );

  return user ? toPublicUser(user) : null;
}

export async function createUser(credentials: SignupRequest) {
  const username = credentials.username.trim();
  const name = credentials.name.trim();

  if (!username || !name || credentials.password.length < 6) {
    return { user: null, error: "Name, username, and a password of at least 6 characters are required." };
  }

  if (shouldUseMongoDb()) {
    const usersCollection = await getUsersCollection();
    const existingUser = await usersCollection.findOne({
      username: { $regex: `^${escapeRegex(username)}$`, $options: "i" },
    });

    if (existingUser) {
      return { user: null, error: "That username is already taken." };
    }

    const insertResult = await usersCollection.insertOne({
      _id: new ObjectId(),
      username,
      name,
      passwordHash: await bcrypt.hash(credentials.password, BCRYPT_SALT_ROUNDS),
      createdAt: new Date(),
    });
    const user = await usersCollection.findOne({ _id: insertResult.insertedId });

    if (!user) {
      return { user: null, error: "Unable to create account." };
    }

    return { user: toMongoUser(user), error: null };
  }

  if (users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
    return { user: null, error: "That username is already taken." };
  }

  const user = {
    id: `user-${userIdCounter}`,
    username,
    name,
    password: credentials.password,
  };

  userIdCounter += 1;
  users = [...users, user];

  return { user: toPublicUser(user), error: null };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toPublicUser(user: User & { password: string }): User {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
  };
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return value === "todo" || value === "in-progress" || value === "done";
}

export function isTaskDraft(value: unknown): value is TaskDraft {
  if (!value || typeof value !== "object") {
    return false;
  }

  const draft = value as Record<string, unknown>;
  return (
    typeof draft.title === "string" &&
    draft.title.trim().length > 0 &&
    typeof draft.description === "string" &&
    draft.description.trim().length > 0 &&
    isTaskStatus(draft.status)
  );
}

function getUserTasks(userId: string) {
  return tasksByUserId[userId] ?? [];
}

export async function getTasks(userId: string) {
  if (shouldUseMongoDb()) {
    if (!ObjectId.isValid(userId)) {
      return [];
    }

    const tasksCollection = await getTasksCollection();
    const tasks = await tasksCollection
      .find({ userId: new ObjectId(userId) })
      .sort({ updatedAt: -1 })
      .toArray();

    return tasks.map(toMongoTask);
  }

  return getUserTasks(userId).map((task) => ({ ...task }));
}

export async function createTask(userId: string, draft: TaskDraft, now = new Date()) {
  if (shouldUseMongoDb()) {
    if (!ObjectId.isValid(userId)) {
      return null;
    }

    const tasksCollection = await getTasksCollection();
    const task: TaskDocument = {
      _id: new ObjectId(),
      userId: new ObjectId(userId),
      title: draft.title.trim(),
      description: draft.description.trim(),
      status: draft.status,
      createdAt: now,
      updatedAt: now,
    };

    await tasksCollection.insertOne(task);
    return toMongoTask(task);
  }

  const timestamp = now.toISOString();
  const idCounter = idCountersByUserId[userId] ?? 1;
  const task: Task = {
    id: `task-${idCounter}`,
    title: draft.title.trim(),
    description: draft.description.trim(),
    status: draft.status,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  idCountersByUserId[userId] = idCounter + 1;
  tasksByUserId = {
    ...tasksByUserId,
    [userId]: [task, ...getUserTasks(userId)],
  };
  return { ...task };
}

export async function updateTask(userId: string, id: string, draft: TaskDraft, now = new Date()) {
  if (shouldUseMongoDb()) {
    if (!ObjectId.isValid(userId) || !ObjectId.isValid(id)) {
      return null;
    }

    const tasksCollection = await getTasksCollection();
    const task = await tasksCollection.findOneAndUpdate(
      { _id: new ObjectId(id), userId: new ObjectId(userId) },
      {
        $set: {
          title: draft.title.trim(),
          description: draft.description.trim(),
          status: draft.status,
          updatedAt: now,
        },
      },
      { returnDocument: "after" },
    );

    return task ? toMongoTask(task) : null;
  }

  const tasks = getUserTasks(userId);
  const existingTask = tasks.find((task) => task.id === id);

  if (!existingTask) {
    return null;
  }

  const updatedTask: Task = {
    ...existingTask,
    title: draft.title.trim(),
    description: draft.description.trim(),
    status: draft.status,
    updatedAt: now.toISOString(),
  };

  tasksByUserId = {
    ...tasksByUserId,
    [userId]: tasks.map((task) => (task.id === id ? updatedTask : task)),
  };
  return { ...updatedTask };
}

export async function deleteTask(userId: string, id: string) {
  if (shouldUseMongoDb()) {
    if (!ObjectId.isValid(userId) || !ObjectId.isValid(id)) {
      return false;
    }

    const tasksCollection = await getTasksCollection();
    const result = await tasksCollection.deleteOne({
      _id: new ObjectId(id),
      userId: new ObjectId(userId),
    });

    return result.deletedCount > 0;
  }

  const tasks = getUserTasks(userId);
  const beforeCount = tasks.length;
  const nextTasks = tasks.filter((task) => task.id !== id);

  tasksByUserId = {
    ...tasksByUserId,
    [userId]: nextTasks,
  };
  return nextTasks.length < beforeCount;
}

export function resetMockTasks() {
  tasksByUserId = {
    [MOCK_USER.id]: initialTasks.map((task) => ({ ...task })),
  };
  idCountersByUserId = {
    [MOCK_USER.id]: initialTasks.length + 1,
  };
}

export function resetMockUsers() {
  users = initialUsers.map((user) => ({ ...user }));
  userIdCounter = initialUsers.length + 1;
}
