# TaskFlow - Task Management App

TaskFlow is a task management case-study app built with Next.js, React, TypeScript, Redux Toolkit, Tailwind CSS, MongoDB, and JWT-protected API routes. Users can sign up, sign in, create tasks, edit tasks, update task status, filter tasks, delete tasks, persist local UI state, and switch between light and dark mode.

## Features

- User signup and login
- JWT-shaped authentication token with expiry
- Protected task API endpoints using `Authorization: Bearer <token>`
- MongoDB-backed users and tasks when `MONGODB_URI` is configured
- In-memory fallback data when MongoDB is not configured or during tests
- Per-user task lists
- Task CRUD: create, read, update, delete
- Task status: `todo`, `in-progress`, `done`
- Task filters and task counts
- Redux Toolkit state management
- `localStorage` persistence for browser auth/task UI state
- Responsive Tailwind UI
- Light/dark mode with saved theme preference
- Empty, error, and skeleton loading states
- Vitest test coverage for APIs, JWT helpers, Redux slices, and components

## Tech Stack

- **Next.js 16** - App Router, route handlers, pages, layouts
- **React 19** - client components and UI state
- **TypeScript** - app-wide typing
- **Tailwind CSS 4** - styling, responsive layout, dark mode
- **Redux Toolkit** - auth and task state slices
- **React Redux** - typed hooks and Provider
- **MongoDB Node Driver** - database connection and collections
- **bcryptjs** - password hashing
- **Node crypto** - HMAC signing for the JWT-shaped token
- **Radix UI Select** - accessible custom select component
- **Lucide React** - icons
- **Vitest + Testing Library** - unit and component tests
- **Vercel** - deployment target

## Clone From GitHub

Replace the URL with your actual GitHub repository URL:

```bash
git clone https://github.com/your-username/task-management-assignment.git
cd task-management-assignment
```

Install dependencies:

```bash
npm install
```

## Environment Variables

Create a `.env.local` file in the project root:

```env
MONGODB_URI="your_mongodb_atlas_connection_string"
MONGODB_DB="task_management"
JWT_SECRET="replace-with-a-long-random-secret"
BCRYPT_SALT_ROUNDS="12"
JWT_EXPIRES_IN_SECONDS="3600"
```

Do not commit `.env.local`. It contains secrets.

### Environment Variable Details

- `MONGODB_URI` - MongoDB Atlas connection string.
- `MONGODB_DB` - database name used by the app.
- `JWT_SECRET` - secret used to sign and verify the JWT-shaped token.
- `BCRYPT_SALT_ROUNDS` - password hashing cost for signup/demo user creation.
- `JWT_EXPIRES_IN_SECONDS` - token lifetime in seconds.

## Run Locally

This project uses Next.js 16, so use Node.js `20.9.0` or newer.

```bash
node -v
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

Demo credentials:

```text
username: test
password: test123
```

You can also create a new user from:

```text
http://localhost:3000/signup
```

## Available Scripts

```bash
npm run dev
```

Starts the local development server.

```bash
npm run build
```

Builds the production app.

```bash
npm run start
```

Starts the production build locally after `npm run build`.

```bash
npm run lint
```

Runs ESLint.

```bash
npm run test -- --run
```

Runs the Vitest test suite once.

```bash
npm run test:coverage
```

Runs tests with coverage.

## API Overview

The app uses Next.js route handlers under `app/api/*`. These behave like backend API endpoints inside the same Next.js project.

### Auth Endpoints

#### `POST /api/signup`

Creates a new user.

Request:

```json
{
  "name": "Kartik Prakash",
  "username": "kartik",
  "password": "test123"
}
```

Success response:

```json
{
  "token": "jwt-shaped-token",
  "user": {
    "id": "user-id",
    "username": "kartik",
    "name": "Kartik Prakash"
  }
}
```

Passwords are hashed with `bcryptjs` before being stored in MongoDB.

#### `POST /api/login`

Authenticates an existing user.

Request:

```json
{
  "username": "test",
  "password": "test123"
}
```

Success response:

```json
{
  "token": "jwt-shaped-token",
  "user": {
    "id": "user-id",
    "username": "test",
    "name": "Test User"
  }
}
```

Invalid credentials return:

```json
{
  "error": "Invalid username or password."
}
```

### Task Endpoints

All task endpoints require:

```http
Authorization: Bearer <token>
```

Missing, invalid, tampered, or expired tokens return `401`.

#### `GET /api/tasks`

Returns the authenticated user's tasks.

Response:

```json
{
  "tasks": [
    {
      "id": "task-id",
      "title": "Review assignment scope",
      "description": "Confirm auth, CRUD, API, persistence, and responsive UI requirements.",
      "status": "done",
      "createdAt": "2026-07-01T09:00:00.000Z",
      "updatedAt": "2026-07-01T10:30:00.000Z"
    }
  ]
}
```

#### `POST /api/tasks`

Creates a task for the authenticated user.

Request:

```json
{
  "title": "New task",
  "description": "Task details",
  "status": "todo"
}
```

Response:

```json
{
  "task": {
    "id": "task-id",
    "title": "New task",
    "description": "Task details",
    "status": "todo",
    "createdAt": "2026-07-07T00:00:00.000Z",
    "updatedAt": "2026-07-07T00:00:00.000Z"
  }
}
```

#### `PUT /api/tasks/:id`

Updates a task that belongs to the authenticated user.

Request:

```json
{
  "title": "Updated task",
  "description": "Updated details",
  "status": "in-progress"
}
```

Response:

```json
{
  "task": {
    "id": "task-id",
    "title": "Updated task",
    "description": "Updated details",
    "status": "in-progress",
    "createdAt": "2026-07-07T00:00:00.000Z",
    "updatedAt": "2026-07-07T01:00:00.000Z"
  }
}
```

#### `DELETE /api/tasks/:id`

Deletes a task that belongs to the authenticated user.

Response:

```json
{
  "id": "task-id"
}
```

## How MongoDB Is Used

MongoDB is used when `MONGODB_URI` is present.

Collections:

- `users`
- `tasks`

User documents store:

- `name`
- `username`
- `passwordHash`
- `createdAt`

Task documents store:

- `userId`
- `title`
- `description`
- `status`
- `createdAt`
- `updatedAt`

The app creates indexes for:

- unique usernames
- task lookup by `userId`

When logging in with the demo user `test`, the app ensures that the demo user and seed tasks exist in MongoDB. If MongoDB is not configured, the app uses in-memory demo users and tasks.

## Authentication Flow

1. User signs up or logs in.
2. API validates credentials.
3. API returns a JWT-shaped token signed with `JWT_SECRET`.
4. Redux stores `user` and `token`.
5. Browser state is persisted to `localStorage`.
6. Task API calls include `Authorization: Bearer <token>`.
7. API route handlers verify token signature and expiry before reading or mutating tasks.

This is suitable for a case study/mock backend. For a production app, use a battle-tested auth solution and real JWT/session handling.

## Project Structure

```text
app/
  api/
    login/route.ts          Login API route
    signup/route.ts         Signup API route
    tasks/route.ts          List/create task API route
    tasks/[id]/route.ts     Update/delete task API route
  dashboard/page.tsx        Dashboard route
  login/page.tsx            Login route
  signup/page.tsx           Signup route
  page.tsx                  Root redirect shell
  providers.tsx             Redux provider and theme initialization
  layout.tsx                Root layout and metadata
  globals.css               Tailwind import, theme variables, dark variant

components/
  DashboardPage.tsx         Main protected dashboard UI
  LoginPage.tsx             Login page UI
  SignupPage.tsx            Signup page UI
  Navbar.tsx                Dashboard navbar
  ThemeToggle.tsx           Light/dark theme toggle
  ui/                       Reusable UI components

store/
  authSlice.ts              Redux auth thunks, reducers, actions
  tasksSlice.ts             Redux task thunks, reducers, filters
  store.ts                  Redux store setup and root types
  hooks.ts                  Typed Redux hooks

lib/
  api-auth.ts               Bearer token validation helper
  api-errors.ts             API error formatting
  mock-db.ts                MongoDB/in-memory data access layer
  mock-jwt.ts               JWT-shaped token create/verify helpers
  mongodb.ts                MongoDB client connection
  persistence.ts            localStorage load/save helpers
  theme.ts                  theme persistence and DOM helpers
  types.ts                  shared TypeScript types

__tests__/
  api.test.ts               API route tests
  components.test.tsx       UI flow tests
  mock-jwt.test.ts          token tests
  slices.test.ts            Redux reducer/thunk tests
```

## State Management

Redux Toolkit is used for:

- auth status
- current user
- auth token
- login/signup loading and error states
- task list
- task loading/error states
- create/edit/delete flows
- selected task filter

The browser persists selected auth and task state to `localStorage`, while transient API errors are intentionally not persisted across reloads.

## UI Notes

- Tailwind CSS handles the layout and responsive styling.
- Radix Select powers reusable select controls.
- Shared UI components live in `components/ui`.
- Dark mode is class-based and stored in `localStorage`.
- Loading task lists use skeleton cards instead of plain loading text.

## Deployment To Vercel

1. Push the project to GitHub.
2. Import the GitHub repository into Vercel.
3. Keep the framework preset as **Next.js**.
4. Keep the build command as:

```bash
npm run build
```

5. Add the same environment variables from `.env.local` in Vercel Project Settings.
6. In MongoDB Atlas, make sure Network Access allows Vercel to connect.
7. Deploy.

Recommended `package.json` Node setting for Next.js 16:

```json
{
  "engines": {
    "node": "20.x"
  }
}
```

## Security Notes

- Never commit `.env.local`.
- Rotate database passwords if they were ever shared or committed.
- Use a long random `JWT_SECRET`.
- MongoDB Atlas users should have the minimum permissions needed for this app.
- `0.0.0.0/0` in Atlas Network Access is convenient for deployment, but a stricter networking setup is better for production.
