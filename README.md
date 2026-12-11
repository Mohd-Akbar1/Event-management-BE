# EventFlow Backend API

A multi-tenant event management, customizable landing page builder, dynamic registration form, free ticketing, and participant registration REST API built with **NestJS**, **TypeORM**, and **PostgreSQL**.

---

## Project Overview

EventFlow enables organizations to create and manage events end-to-end from a single authenticated workspace while exposing clean public endpoints for attendees to browse published events and register for free ticket tiers.

When an organization creates an event, the backend atomically initializes:
1. The core event record with a unique URL slug
2. A customizable landing page pre-populated with default ordered sections
3. A dynamic participant registration form with default fields
4. Default free ticket categories with capacity and registration date windows

All routes are served under the global prefix `/api/v1`.

---

## Tech Stack & Rationale

| Technology | Version / Role | Why It Was Chosen |
| :--- | :--- | :--- |
| **NestJS** | `^11.0.1` (REST API framework) | Provides modular domain boundaries (`auth`, `organizations`, `events`, `landing-pages`, `registration-forms`, `ticket-categories`, `registrations`, `dashboard`, `uploads`, `mail`), dependency injection, guards, pipes, and exception filters out of the box. |
| **TypeScript** | `^5.7.3` | Enforces end-to-end type safety across DTOs, TypeORM entities, serialized API responses, and service contracts. |
| **PostgreSQL** | Relational database (`pg ^8.23.1`) | Offers ACID transactions, native `enum` types, `uuid` primary keys, row-level `pessimistic_write` locking to prevent ticket overbooking under concurrent requests, and `jsonb` columns for flexible landing page blocks and dynamic form answers. |
| **TypeORM** | `^0.3.31` (`@nestjs/typeorm ^11.0.3`) | Integrates cleanly with NestJS modules while supporting explicit schema migrations (`synchronize: false`), QueryBuilder aggregations, and transactional `EntityManager` operations. |
| **Passport & JWT** | `@nestjs/jwt`, `passport-jwt`, `bcrypt` | Stateless Bearer token authentication for multi-tenant organization isolation (`organizationId` verified from JWT payload on protected routes) paired with salted `bcrypt` password hashing. |
| **class-validator & class-transformer** | `^0.15.1` / `^0.5.1` | Powers a strict global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, implicit type conversion) to reject unexpected fields and validate payloads automatically. |
| **Multer & Cloudinary** | `multer ^2.5.0`, `cloudinary ^2.11.0` | Streams validated image uploads (PNG, JPEG, WEBP, GIF up to 5 MB) from memory directly into organized Cloudinary folders (`logos`, `banners`, `avatars`, `general`) without storing local files on disk. |
| **Nodemailer** | `^10.6.6` | Sends HTML and plain-text registration confirmation emails with unique `EF-YYYY-XXXXXX` codes over SMTP, with a graceful fallback that logs and skips delivery if SMTP credentials are not configured. |
| **Jest & Supertest** | `^30.0.0` / `^7.0.0` | Standard NestJS unit and end-to-end testing stack for verifying auth flows, ownership guards, and slug generation. |

---

## Local Setup Steps

### Prerequisites

- **Node.js** (v20+ recommended; `@types/node` v22) and **npm**
- **PostgreSQL** (running locally or accessible via network)
- **Cloudinary account** *(optional — required only if testing image uploads)*
- **SMTP credentials** *(optional — registration succeeds even without SMTP; emails are skipped with a warning log)*

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the `server` root and update the values for your local environment:

```bash
cp .env.example .env
```

> **Windows PowerShell:** `Copy-Item .env.example .env`

Make sure to set at least `DATABASE_PASSWORD` (if your local Postgres requires one) and a strong `JWT_SECRET`.

### 3. Create the PostgreSQL Database

Create the database matching `DATABASE_NAME` (default: `event_platform`):

```sql
CREATE DATABASE event_platform;
```

### 4. Run Database Migrations

Schema synchronization is intentionally disabled (`synchronize: false`). Run the TypeORM migration to create all tables, enums, indexes, and foreign keys:

```bash
npm run migration:run
```

### 5. Seed Sample Data (Optional, Recommended)

Populate a demo organization, two published events (`techfest-2027` and `design-systems-live-2027`), landing pages, forms, ticket categories, and 20 sample registrations per event:

```bash
npm run seed
```

### 6. Start the Development Server

```bash
npm run start:dev
```

Verify the API is running by calling the health endpoint:

```http
GET http://localhost:5000/api/v1/health
```

### Useful Scripts

```bash
npm run build            # Compile TypeScript to dist/
npm run start:prod       # Run compiled production build (node dist/main)
npm run test             # Run unit tests (Jest)
npm run test:e2e         # Run e2e tests
npm run lint             # Run ESLint with --fix
npm run migration:run    # Execute pending TypeORM migrations
npm run migration:revert # Revert the last migration
npm run seed             # Seed demo organization, events, and registrations
```

---

## `.env.example`

Below is the `.env.example` file included in the repository root:

```dotenv
PORT=5000
NODE_ENV=development

DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=
DATABASE_NAME=event_platform

JWT_SECRET=
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=eventflow
```

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | HTTP port for the NestJS server (defaults to `5000`). |
| `NODE_ENV` | No | Controls TypeORM logging (`development` logs errors & warnings; otherwise errors only). |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_NAME` | Yes | PostgreSQL connection settings (defaults: `localhost`, `5432`, `postgres`, `""`, `event_platform`). |
| `JWT_SECRET` | **Yes** | Secret key used by `JwtModule` and `JwtStrategy` (`getOrThrow`). Application fails to boot if missing. |
| `JWT_EXPIRES_IN` | No | Default JWT expiration duration when `rememberMe` is false (e.g., `1d`, `12h`; defaults to `1d`). |
| `CLIENT_URL` | No | Comma-separated allowed CORS origins with credentials enabled (defaults to `http://localhost:5173`). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | No | Nodemailer SMTP transport configuration. If omitted, confirmation emails are skipped gracefully. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | No | Cloudinary credentials for image uploads (`POST /api/v1/uploads` and logo uploads). `CLOUDINARY_FOLDER` defaults to `eventflow`. |

---

## Database Schema & ER Diagram

![EventFlow PostgreSQL & TypeORM Entity-Relationship Diagram](./ER_DIAGRAM.png)

The database consists of **9 normalized PostgreSQL tables** using UUID primary keys (`uuid-ossp`), strict foreign-key referential actions, and `timestamptz` audit columns:

| Table | Purpose | Key Constraints & Relationships |
| :--- | :--- | :--- |
| `organizations` | Multi-tenant organizer accounts | Unique index on `email`; `passwordHash` excluded from default selects (`select: false`); `1:N` with `events` (`CASCADE`). |
| `events` | Core tenant-isolated event records | Unique index on `slug`, indexed `organizationId` and `status`; `1:1` with `landing_pages` & `registration_forms`, `1:N` with `ticket_categories` & `registrations` (`CASCADE`). |
| `landing_pages` | 1:1 visual page theme per event | Unique `eventId`; stores `template`, `primaryColor`, `fontFamily`; `1:N` with `landing_page_sections` (`CASCADE`). |
| `landing_page_sections` | Ordered configurable page blocks | Enum `type` (`hero`, `about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`), `displayOrder`, `enabled`, `contentJson` (`jsonb`), `styleJson` (`jsonb`). |
| `registration_forms` | 1:1 dynamic form header per event | Unique `eventId`; stores `title` and `description`; `1:N` with `form_fields` (`CASCADE`). |
| `form_fields` | Ordered custom registration inputs | Enum `type` (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), `required`, `optionsJson` (`jsonb`), `displayOrder`. |
| `ticket_categories` | Free ticket tiers & capacity tracking | Tracks `quantity`, `registeredCount`, `registrationStartDate`, `registrationEndDate`, `isActive`; `1:N` with `registrations` (`ON DELETE RESTRICT` to protect existing bookings). |
| `registrations` | Confirmed participant bookings | Unique `registrationCode` (`EF-YYYY-XXXXXX`), composite index `(eventId, participantEmail)`, `ticketCategoryName` snapshot, enum `status` (`confirmed`, `cancelled`). |
| `registration_answers` | Normalized custom field responses | `formFieldId` uses `ON DELETE SET NULL` and snapshots `fieldName`, `fieldLabel`, and `valueJson` (`jsonb`) so historical responses survive form edits. |

### Key Integrity & Concurrency Rules

- **Tenant Isolation:** Protected endpoints extract the organization from the verified JWT and enforce `event.organizationId === currentOrg.id`.
- **Overbooking Prevention:** Public ticket checkout acquires a row-level `pessimistic_write` lock on the selected `TicketCategory` inside a database transaction before verifying availability and incrementing `registeredCount`.
- **Duplicate Registration Guard:** Rejects duplicate `confirmed` registrations per `(eventId, participantEmail)` case-insensitively with `409 Conflict`.
- **Ticket Delete Protection:** Deleting a `TicketCategory` with `registeredCount > 0` is blocked.
- **Explicit Migrations:** Managed via `src/database/migrations/1765375000000-InitialSchema.ts` with `synchronize: false`.

---

## Test Credentials (Seeded Organization Account)

Running `npm run seed` creates (idempotently) the following organization account and sample data:

- **Organization Name:** `Acme Tech Collective`
- **Email:** `demo@eventflow.io`
- **Password:** `Password123!`

**Seeded Public Events (for testing public endpoints immediately):**
- `/api/v1/public/events/techfest-2027` — *TechFest Global Summit 2027* (`published`, Hybrid, 20 seeded registrations)
- `/api/v1/public/events/design-systems-live-2027` — *Design Systems & UI Craft Workshop* (`published`, Online, 20 seeded registrations)

---

## Features Completed

### 1. Organization Authentication & Profile Management
- Organization registration (`POST /api/v1/auth/register`) with `bcrypt` password hashing, duplicate email protection, and optional multipart logo upload.
- JWT login (`POST /api/v1/auth/login`) with `rememberMe` support (30-day expiry when enabled; `JWT_EXPIRES_IN` otherwise).
- Authenticated session lookup (`GET /api/v1/auth/me`), logout endpoint (`POST /api/v1/auth/logout`), and profile retrieval/editing (`GET/PATCH /api/v1/organizations/me`) with logo replacement.

### 2. Multi-Tenant Event Lifecycle Management
- Full CRUD (`GET`, `POST`, `PATCH`, `DELETE /api/v1/events`) scoped strictly to the authenticated organization.
- Event search and filtering by `status`, `category`, and free-text query (`q` across name, venue, and category).
- Automatic collision-safe slug generation (`slug.util.ts`) on creation and updates.
- Dedicated lifecycle transitions: `PATCH /events/:id/publish`, `unpublish`, `close`, and `cancel`.
- Transactional bootstrap of default landing page sections, registration form fields, and ticket tiers when creating a new event.

### 3. Landing Page Builder
- Retrieve, initialize, replace, or update an event's landing page (`GET/POST/PUT/PATCH /api/v1/events/:eventId/landing-page`).
- Theme and appearance customization (`PATCH /landing-page/appearance` for `template`, `primaryColor`, `fontFamily`).
- Section management: add, update, delete, and reorder sections (`POST/PATCH/DELETE /sections`, `PATCH /sections/reorder`) across 8 section types (`hero`, `about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`) with preset defaults and `jsonb` content/style payloads.
- Authenticated live preview payload (`GET /landing-page/preview`) combining event, landing page, and ticket availability.

### 4. Dynamic Registration Form Builder
- Retrieve, create, or replace registration form configuration (`GET/POST/PUT/PATCH /api/v1/events/:eventId/form`).
- Field management (`POST/PATCH/DELETE /form/fields`, `PATCH /form/fields/reorder`) supporting 9 field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`).
- Server-side validation of submitted participant answers against required flags, field types, and choice options.

### 5. Free Ticket Categories & Capacity Control
- CRUD endpoints (`GET/POST/PATCH/DELETE /api/v1/events/:eventId/tickets`) with date-window validation (`registrationStartDate <= registrationEndDate`).
- Real-time availability evaluation (`Inactive`, `Sold Out`, `Opens soon`, `Registration ended`, or available) and `remainingSeats` computation.
- Guards preventing capacity reduction below existing `registeredCount` and preventing deletion of categories with active registrations.

### 6. Public Event Discovery & Transactional Registration
- Public read endpoints (`/api/v1/public/events/:slug`, `/landing-page`, `/form`, `/tickets`) filtering out `draft` and `cancelled` events.
- Atomic registration submission (`POST /api/v1/public/events/:slug/register`) enforcing `published` status, ticket availability, pessimistic row locking, event `maxRegistrations` cap, custom form validation, duplicate email prevention, and unique `EF-YYYY-XXXXXX` registration code generation.
- Public confirmation lookup (`GET /api/v1/public/events/:slug/registrations/:registrationCode`).

### 7. Organizer Registration Directory & CSV Export
- Paginated registration listing per event (`GET /api/v1/events/:eventId/registrations`) and across the entire organization (`GET /api/v1/registrations`), filterable by `search`, `date`, `ticketCategoryId`, and `eventId`.
- Individual registration detail inspection (`GET /api/v1/events/:eventId/registrations/:registrationId`).
- RFC-compliant CSV export (`GET /events/:eventId/registrations/export` and `GET /registrations/export`) dynamically flattening custom registration form answers into columns.

### 8. Organization & Event Analytics Dashboard
- Organization overview (`GET /api/v1/dashboard/stats`): total events, active published events, total confirmed registrations, upcoming vs. past event lists/counts, 10-day registration time series, and 10 most recent registrations.
- Per-event analytics (`GET /api/v1/events/:id/stats`): total confirmed registrations, capacity, remaining seats, fill rate percentage, and per-ticket-tier breakdown.

### 9. Image Uploads, Email Confirmations & Platform Hardening
- Authenticated image upload endpoint (`POST /api/v1/uploads?folder=...`) validating MIME types and 5 MB max size before streaming to Cloudinary.
- Nodemailer confirmation email dispatch upon registration with HTML + plain-text templates and safe non-blocking fallback when SMTP is unconfigured.
- Global `AllExceptionsFilter` for consistent JSON error responses, strict `ValidationPipe`, CORS configuration via `CLIENT_URL`, and `GET /api/v1/health` check.
