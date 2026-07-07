export type TaskStatus = "todo" | "in-progress" | "done";

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
};

export type User = {
  id: string;
  username: string;
  name: string;
};

export type LoginRequest = {
  username: string;
  password: string;
};

export type SignupRequest = LoginRequest & {
  name: string;
};

export type LoginResponse = {
  token: string;
  user: User;
};

export type ApiError = {
  error: string;
};

export type TaskDraft = {
  title: string;
  description: string;
  status: TaskStatus;
};
