# EduTech Client

Frontend for an **Assignment & Submission Management System** used by schools, academies, and tutoring centres. The application is a single-page React app that lets three roles — Admin, Teacher, and Student — manage classes, subjects, assignments, and submissions through a clean, responsive UI.

This repository contains **only the frontend**. The backend API lives in a separate repository, [`edubackend`](https://github.com/), an ASP.NET Core Web API backed by PostgreSQL. All data, authentication, and authorization are handled by that backend; this client renders the UI and talks to the API over HTTP with a JWT bearer token.

---

## Features

### Admin
- Create, edit, activate, and deactivate users with role assignment (Admin / Teacher / Student).
- Manage classes and subjects.
- Link teachers to specific `(class, subject)` pairs (the prerequisite for a teacher to be able to create assignments in that combination).
- Inspect per-teacher assignment counts and identify teachers who have not yet been assigned to any class.
- View all assignments and submissions across the system.

### Teacher
- See only the assignments they own.
- Create draft assignments limited to the `(class, subject)` pairs they are assigned to.
- Edit, publish, and delete their own draft assignments.
- Review (grade) student submissions for their own assignments and leave feedback.
- Track deadlines and submission counts.

### Student
- View all published assignments for the class they belong to.
- Submit and update answers until the assignment deadline (or until graded).
- See grades and feedback once their submission has been reviewed.
- View their own submission history.

---

## Technology Stack

| Layer            | Technology                                                                 |
|------------------|----------------------------------------------------------------------------|
| Build tool       | Vite (`vite.config.ts`)                                                    |
| Framework        | React 19                                                                   |
| Language         | TypeScript (strict mode, `verbatimModuleSyntax`)                           |
| Routing          | React Router v7 (client-side; SPA, not App Router)                         |
| Styling          | Tailwind CSS v4 + daisyUI 5 (`@tailwindcss/vite`)                          |
| Icons            | lucide-react                                                               |
| HTTP             | Native `fetch` (no axios)                                                  |
| Auth             | JWT stored in `localStorage`, attached via `Authorization: Bearer` header  |
| State management | React Context (`AuthContext`, `RoleContext`) + a custom `useApi` hook for data fetching |
| Linting          | ESLint + typescript-eslint                                                 |

---

## Project Structure

```
edutechclient/
├── index.html                  # Vite entry HTML
├── vite.config.ts              # Vite + Tailwind plugin configuration
├── tsconfig*.json              # TypeScript project references
├── eslint.config.js            # ESLint flat config
└── src/
    ├── main.tsx                # React entry; mounts <App /> + <AuthProvider>
    ├── App.tsx                 # Top-level layout & route definitions
    ├── index.css               # Tailwind directives + daisyUI theme
    ├── api/
    │   ├── client.ts           # Typed fetch wrapper + per-resource API helpers
    │   ├── types.ts            # Request/response DTOs mirroring the backend contract
    │   ├── useApi.ts           # useApi() hook for loading / error state
    │   └── useNow.ts           # Lightweight clock helper for deadline UIs
    ├── components/             # Reusable UI primitives (Avatar, etc.)
    ├── context/
    │   ├── AuthContext.tsx     # Login state, JWT, current user
    │   └── RoleContext.tsx     # Active role / dashboard selection
    ├── layouts/
    │   ├── DashboardLayout.tsx # Shared shell for Admin / Teacher / Student dashboards
    │   ├── Topbar.tsx
    │   ├── AdminSidebar.tsx
    │   ├── TeacherSidebar.tsx
    │   └── StudentSidebar.tsx
    ├── pages/
    │   ├── Login.tsx           # Login form
    │   ├── admin/              # Admin-only pages
    │   ├── teacher/            # Teacher-only pages
    │   └── student/            # Student-only pages
    └── router/
        └── index.tsx           # Route table + ProtectedRoute wrapper
```

---

## Prerequisites

- **Node.js** 20.x LTS or newer (Vite 8 requires modern Node).
- **npm** 10+ (or `pnpm` / `yarn` — commands below use `npm`).
- A running instance of the [`edubackend`](https://github.com/) API reachable from your machine. The default backend URL is `http://localhost:5050`. See the backend repository for how to start it.

---

## Environment Variables

The only required environment variable is the API base URL.

Create `.env.local` at the project root with:

```env
VITE_API_BASE_URL=http://localhost:5050
```

If `.env.local` is omitted, the client falls back to `http://localhost:5050` (see `src/api/client.ts`). For a non-default host or port, set this variable before running the dev server.

> Tip: Vite exposes only variables prefixed with `VITE_` to the client. Do not put secrets here — this app deliberately keeps all auth state client-side.

---

## Setup & Run

```bash
# 1. Clone and enter the project
git clone <your-frontend-repo-url> edutechclient
cd edutechclient

# 2. Install dependencies
npm install

# 3. Configure the API base URL (optional if backend runs on localhost:5050)
cp .env.example .env.local       # then edit .env.local if needed

# 4. Start the dev server
npm run dev
```

The dev server listens on **http://localhost:5173** (Vite's default). Open that URL in a browser. The first screen is `/login`.

---

## Backend Connection

This frontend depends entirely on the [`edubackend`](https://github.com/) API. It assumes:

- The backend is running and reachable.
- The backend has been seeded (DbSeeder runs on first launch).
- CORS on the backend permits the frontend's origin (already configured for `http://localhost:5173` in the default `Program.cs`).

By default the backend serves OpenAPI / Swagger at `http://localhost:5050/swagger`. That page is the authoritative reference for every endpoint this client calls.

This README does **not** duplicate backend setup. Refer to the backend repository for database, migration, and seeding instructions.

---

## Authentication Flow

1. The user submits email + password on the `/login` page.
2. The client calls `POST /api/Auth/login`. On success, the backend returns `{ token, userId, fullName, email, role }`.
3. The JWT and user object are stored in `localStorage` under the key `edu_jwt_token` (see `src/api/client.ts`).
4. Every subsequent request automatically attaches `Authorization: Bearer <token>` (handled inside the central `api()` wrapper in `src/api/client.ts`).
5. After login, the user is redirected by role:
   - **Admin** &rarr; `/admin`
   - **Teacher** &rarr; `/teacher`
   - **Student** &rarr; `/student`
6. `<ProtectedRoute>` in `src/router/index.tsx` guards every dashboard route. It checks that a token exists and that the token's role matches the route's allowed role. Unauthenticated or wrong-role users are redirected to `/login`.
7. Logout (in the top bar) clears `localStorage` and navigates back to `/login`.

---

## Demo Credentials

The backend's `DbSeeder` inserts the following accounts on first run. Use them to explore each role.

| Role    | Email                | Password        |
|---------|----------------------|-----------------|
| Admin   | `admin@example.com`    | `Admin@12345`   |
| Teacher | `teacher@example.com`  | `Teacher@12345` |
| Teacher | `teacher2@example.com` | `Teacher@12345` |
| Student | `student@example.com`  | `Student@12345` |
| Student | `student2@example.com` | `Student@12345` |

> **Warning:** these are sample/demo credentials only. Do not reuse them in production. Replace the seeder before deploying.

---

## API Integration

All HTTP traffic goes through a single typed wrapper at `src/api/client.ts`. The wrapper:

- Reads the base URL from `VITE_API_BASE_URL` (falling back to `http://localhost:5050`).
- Serializes bodies as JSON and sets `Content-Type: application/json`.
- Attaches `Authorization: Bearer <jwt>` from `localStorage` when present.
- Parses the response body. On non-2xx, it normalizes the error envelope and throws an `ApiClientError` whose `.message` comes from the backend's `message` (or PascalCase `Message`) field, and whose `.status` mirrors the HTTP status code.

Conceptually:

```ts
// src/api/client.ts (excerpt)
async function api<T>(path: string, { token, body, headers, ...rest } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.text().then(t => (t ? JSON.parse(t) : null));

  if (!res.ok) {
    const message = data?.message || data?.Message || res.statusText || 'Request failed';
    throw new ApiClientError(message, res.status, data?.errors);
  }
  return data as T;
}
```

Components use the `useApi<T>(fetcher, deps)` hook (`src/api/useApi.ts`) which exposes `{ data, loading, error, status, reload }` so loading skeletons and error states can be rendered without per-component boilerplate.

The backend's standard error envelope is:

```json
{ "success": false, "message": "Teacher '...' is inactive..." }
```

`ApiClientError.message` will hold the value of that `message` field.

---

## Form Validation

Client-side validation is implemented for UX only. It covers:

- Required fields (title, description, teacher / class / subject, etc.).
- Email format on the login form.
- Numeric ranges (e.g. `maximumMarks > 0`).
- Deadline must be in the future when publishing.
- Empty / whitespace-only answers on submissions.

> The backend is the **source of truth** for validation. Every mutation is re-validated server-side and returns precise HTTP status codes (`400`, `404`, `409`). The UI surfaces those server messages verbatim through `ApiClientError.message` (see `formatTeacherAssignmentError` in `src/pages/admin/AdminTeacherAssignments.tsx` for an example of friendly mapping).

---

## Build for Production

```bash
# Type-check + bundle for production (outputs to ./dist)
npm run build

# Preview the production build locally
npm run preview
```

The build runs `tsc -b` first (so type errors fail the build) and then `vite build`. The output in `dist/` is a static SPA — serve it from any static host (nginx, Caddy, Vercel, Netlify, S3 + CloudFront, etc.). Configure the host to serve `index.html` for unknown routes so client-side routing works on refresh.

If your backend is not on the same origin, ensure CORS on `edubackend` permits the deployed frontend origin.

---

## Assumptions

1. The `edubackend` API is already running and reachable at the URL set in `VITE_API_BASE_URL`.
2. The JWT is stored in `localStorage`. This is acceptable for the scope of this academic project; for a production deployment, prefer httpOnly cookies issued by the backend.
3. The frontend never trusts user-supplied roles or IDs for authorization — every protected endpoint is re-checked server-side (e.g. a teacher cannot edit another teacher's assignment; the backend rejects it with `403` / `400`).
4. Each student belongs to at most one class.
5. Late submissions (after the deadline) are rejected by the backend.
6. Students may update their answer until the assignment deadline, or until the submission has been graded — whichever comes first.
7. Once an assignment is published, it becomes immutable on the backend (a teacher can no longer edit or delete it).

---

## Known Limitations

- **No file attachment upload.** The backend does not support file uploads in this version; the assignment form's "Attachments" area is intentionally disabled.
- **No real-time notifications.** The UI does not poll or use WebSockets; refresh the page to see the latest data.
- **No password reset flow.** Passwords are managed by the backend seeder only.
- **No pagination on list endpoints.** All list endpoints return the full collection; performance will degrade at very large scale.
- **No offline support.** The app requires an active connection to the backend.

---

## Related Repository

- **Backend:** [`edubackend`](https://github.com/) — ASP.NET Core Web API + PostgreSQL. OpenAPI / Swagger available at `http://localhost:5050/swagger` when the backend is running locally.
