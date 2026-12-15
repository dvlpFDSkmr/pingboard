# PingBoard

<p align="center">
  <strong>A full-stack website monitoring platform</strong>
  <br />
  Manage website monitors, trigger availability checks, and inspect response history through a centralized dashboard.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-Pages%20Router-black?logo=next.js" />
  <img src="https://img.shields.io/badge/React-UI-61DAFB?logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-Typed%20JavaScript-3178C6?logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white" />
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?logo=mysql&logoColor=white" />
</p>

<p align="center">
  <a href="#-overview">Overview</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-features">Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-api-reference">API</a> •
  <a href="#-getting-started">Setup</a>
</p>

---

## Overview

PingBoard is a website monitoring application built with Next.js, TypeScript, Prisma and MySQL.

It provides authenticated users with monitor management, on-demand website checks, and check-history records. The backend is structured around reusable API middleware, resource-level authorization and centralized error handling.

## Tech Stack

<p align="center">
  <a href="https://www.typescriptlang.org/"><img src="https://skillicons.dev/icons?i=ts" height="48" alt="TypeScript" /></a>
  <a href="https://react.dev/"><img src="https://skillicons.dev/icons?i=react" height="48" alt="React" /></a>
  <a href="https://nextjs.org/"><img src="https://skillicons.dev/icons?i=nextjs" height="48" alt="Next.js" /></a>
  <a href="https://www.mysql.com/"><img src="https://skillicons.dev/icons?i=mysql" height="48" alt="MySQL" /></a>
  <a href="https://www.prisma.io/"><img src="https://skillicons.dev/icons?i=prisma" height="48" alt="Prisma" /></a>
</p>

| Layer | Technology |
|---|---|
| Frontend | React, Next.js |
| Language | TypeScript |
| Routing | Next.js Pages Router |
| Database | MySQL |
| ORM | Prisma 7 |
| Database Adapter | `@prisma/adapter-mariadb` |
| Authentication | JWT, bcryptjs |
| API | Next.js API Routes |

## Features

- **Monitor Management** — Create, retrieve, update and delete website monitors.
- **On-demand Checks** — Trigger checks for individual monitors.
- **Check History** — Persist and retrieve check results, HTTP status codes, response times and errors.
- **Authentication** — User registration, login, logout and password hashing.
- **Resource Authorization** — Restrict monitor access to its owning user.
- **Reusable Middleware** — Shared request handling, authentication, validation and error-handling layers.
- **Dashboard** — Frontend interface for interacting with monitor data.

## Authentication & Authorization

The application uses JWT-based authentication with cookie-based token storage.

- Passwords are hashed using `bcryptjs`.
- JWTs are used to identify authenticated users.
- Protected API routes validate the authentication token.
- Resource-level authorization checks monitor ownership before allowing access.

## Middleware Design

API request handling is separated into reusable middleware:

| Middleware | Responsibility |
|---|---|
| `withLogger` | Request logging |
| `withMethods` | HTTP method validation |
| `withJsonBody` | JSON body handling |
| `withErrorHandler` | Centralized error handling |
| `withAuth` | Authentication |
| `withOwnedMonitor` | Monitor ownership authorization |

## Data Model

| Model | Responsibility |
|---|---|
| `User` | Stores user and authentication-related data |
| `Monitor` | Stores monitored website configuration |
| `Check` | Stores individual check results and response metadata |

## API Reference

<details>
<summary><strong>Health & Summary</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health endpoint |
| GET | `/api/summary` | Monitoring summary |

</details>

<details>
<summary><strong>Authentication</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Authenticate user |
| POST | `/api/auth/logout` | End session |
| GET | `/api/auth/me` | Get current user |

</details>

<details>
<summary><strong>Monitors & Checks</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/monitors` | List monitors |
| POST | `/api/monitors` | Create monitor |
| GET | `/api/monitors/:id` | Get monitor |
| PUT/PATCH | `/api/monitors/:id` | Update monitor |
| DELETE | `/api/monitors/:id` | Delete monitor |
| POST | `/api/monitors/:id/check` | Trigger a check |
| GET | `/api/monitors/:id/checks` | Retrieve check history |

</details>

## Getting Started

### Prerequisites

- Node.js
- MySQL
- npm

### Installation

```bash
# Clone the repository
git clone <repository-url>

# Navigate into the project
cd pingboard

# Install dependencies
npm install
```

### Environment Variables

Create a `.env` file in the project root and configure the required database connection and authentication environment variables.

```env
DATABASE_URL="your_database_connection"
JWT_SECRET="your_jwt_secret"
```

### Database Setup

```bash
npx prisma migrate dev
npx prisma generate
```

### Run Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

<p align="center">
  <strong>Built with TypeScript, React, Next.js, Prisma and MySQL.</strong>
</p>
