# PingBoard

A learning-focused uptime monitor built with **Next.js Pages Router**, **TypeScript**, **Prisma 7**, and **MySQL**. Users can register, authenticate with an HttpOnly JWT cookie, manage their own monitors, run manual checks, inspect history, and download PDF reports. Admins can manage account roles and status.

## Stack

| Layer | Technology |
|---|---|
| Web framework | Next.js 16 · Pages Router |
| Language | TypeScript |
| UI | React |
| API | Next.js API Routes |
| Database | MySQL |
| ORM | Prisma 7 |
| Database driver | `@prisma/adapter-mariadb` |
| Authentication | bcryptjs + jsonwebtoken + HttpOnly cookies |
| Reports | PDFKit |

## Features

- Account registration, login, logout, and password change
- Password hashing with bcryptjs; raw passwords are never stored
- Signed JWT session ticket in an HttpOnly, SameSite cookie
- Per-user monitor ownership and admin-only user management
- Monitor CRUD with strict validation and consistent JSON errors
- Manual URL checks with response time, HTTP status, and history
- Request middleware for logging, methods, JSON bodies, errors, authentication, ownership, and roles
- DNS-based SSRF checks for loopback and private network addresses
- Dashboard statistics, DOWN banner, search, filtering, and sorting
- Monitor detail pages, heartbeat history, and PDF reports
- Sequential Check All action

## Project structure

```text
components/       Reusable UI components
hooks/            React hooks (useAuth)
lib/              Prisma, validation, auth, URL safety, API helpers
lib/middleware/   Request middleware pipeline
pages/            Pages Router screens and API routes
prisma/           Prisma schema and migrations
styles/           Global stylesheet
types/            Shared TypeScript types
```

## Local setup

Requirements: Node.js 22+, MySQL 8+, and npm.

1. Create a MySQL database:

   ```sql
   CREATE DATABASE pingboard;
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create `.env` in the project root:

   ```env
   DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/pingboard"
   JWT_SECRET="replace-with-a-long-random-secret"
   ADMIN_EMAIL="admin@example.com"
   ```

   Generate a secret with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. This workbook changes the database from the earlier single-user schema to user-owned monitors. For this learning database, reset the old sample data and apply the updated schema:

   ```bash
   npx prisma migrate reset
   npx prisma migrate dev --name add_users
   npx prisma generate
   ```

   `migrate reset` deletes the local practice data. Do not use it on a database containing data you need.

5. Start the app:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000/register`. Register the email configured as `ADMIN_EMAIL` first; that account receives the ADMIN role. Register additional users normally.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Verify credentials and set the session cookie |
| POST | `/api/auth/logout` | Clear the session cookie |
| GET | `/api/auth/me` | Return the current public user |
| POST | `/api/auth/change-password` | Change the signed-in user's password |
| GET / POST | `/api/monitors` | List or create the current user's monitors |
| GET / PUT / PATCH / DELETE | `/api/monitors/:id` | Read, replace, update, or delete an owned monitor |
| POST | `/api/monitors/:id/check` | Run and save a manual check |
| GET | `/api/monitors/:id/checks` | Read check history |
| GET | `/api/monitors/:id/checks?format=pdf` | Download a PDF report |
| GET | `/api/summary` | Current user's dashboard statistics |
| GET | `/api/admin/users` | Admin-only user list |
| PATCH | `/api/admin/users/:id` | Admin-only role / active update |

## Request pipeline

Protected API routes are composed from reusable wrappers:

```text
request
  → withLogger
  → withErrorHandler
  → withMethods
  → withJsonBody (when needed)
  → withAuth
  → withOwnedMonitor / withRole
  → route handler
```

The logger adds an `x-request-id` response header and logs status and duration. `AppError` carries expected HTTP errors; unexpected errors are logged server-side and returned as a generic 500 response.

## Important learning-project limitations

- Checks are manual. There is no scheduler or background worker.
- There are no email, SMS, or push notifications.
- This is a local learning project, not a production monitoring service.
- The URL guard is an educational SSRF defense. A production service also needs robust IPv6 range handling, DNS-rebinding-resistant connection pinning, redirect revalidation, outbound network controls, and infrastructure-level egress restrictions.
- Use a dedicated, restricted database account and a strong secret outside local practice.
