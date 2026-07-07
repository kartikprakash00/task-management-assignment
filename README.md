# TaskFlow - Task Management Assignment

A frontend-only task management app built with Next.js, React, TypeScript, Redux Toolkit, Tailwind CSS, and mocked JWT-protected APIs.

## Getting Started

Create `.env.local`:

```env
MONGODB_URI="your_mongodb_atlas_connection_string"
MONGODB_DB="task_management"
JWT_SECRET="replace-with-a-long-random-secret"
BCRYPT_SALT_ROUNDS="12"
JWT_EXPIRES_IN_SECONDS="3600"
```

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Demo credentials:

```text
username: test
password: test123
```

You can also create a new account from `/signup`.

## Mock API

The app uses Next route handlers as an in-app mock API layer:

- `POST /api/login` returns a fake JWT-shaped token for the static test user.
- `POST /api/signup` creates a user and returns a fake JWT-shaped token.
- `GET /api/tasks` returns the task list.
- `POST /api/tasks` creates a task.
- `PUT /api/tasks/:id` updates a task.
- `DELETE /api/tasks/:id` deletes a task.

Task endpoints require `Authorization: Bearer <token>`. The token is signed with `JWT_SECRET` and includes an expiry claim. Users and tasks are stored in MongoDB when `MONGODB_URI` is configured. Browser auth/task state is also saved to `localStorage` for reload continuity.

## Project Structure

- `app/api/*` - mocked JWT and task CRUD endpoints
- `app/login`, `app/dashboard` - app routes
- `components/*` - login and dashboard UI
- `store/*` - Redux Toolkit store, typed hooks, auth slice, and task slice
- `lib/*` - shared types, mock data, JWT helpers, MongoDB, and persistence

## Quality Commands

```bash
npm run lint
npm run build
npm run test -- --run --coverage
```

The app is Vercel-ready as a standard Next.js project.
