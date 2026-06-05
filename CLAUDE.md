# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview
EventHub is a full-stack event ticket booking platform built for QA training. Users can browse events, book tickets, manage bookings, and create events. Each user operates in an isolated sandbox.

## Tech Stack
- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, React Query v5
- **Backend**: Express.js, Prisma ORM, MySQL 8+
- **Auth**: JWT (7-day expiry), bcryptjs
- **Testing**: Playwright E2E (Chromium only)

## Project Structure
```
eventhub/
├── frontend/          # Next.js 14 app (port 3000)
│   ├── app/           # Pages (App Router)
│   ├── components/    # React components
│   ├── lib/           # API clients, hooks, providers
│   └── types/         # TypeScript interfaces
├── backend/           # Express API (port 3001)
│   ├── src/
│   │   ├── routes/        # HTTP endpoints
│   │   ├── controllers/   # Request handlers
│   │   ├── services/      # Business logic
│   │   ├── repositories/  # Data access (Prisma)
│   │   ├── validators/    # Input validation
│   │   └── middleware/     # Auth, error handling
│   └── prisma/            # Schema + seed
├── tests/             # Playwright E2E tests
├── .claude/
│   ├── commands/      # Custom slash commands (agents)
│   └── docs/          # Skill documents (reference guides)
└── playwright.config.ts
```

## Architecture Pattern
Backend follows layered architecture: Routes → Controllers → Services → Repositories → Database

## Commands to Run
```bash
npm run setup        # Install all dependencies (backend + frontend)
npm run dev          # Start frontend + backend concurrently
npm run seed         # Seed 10 static events
npm run migrate      # Run Prisma migrations (dev)
npm run db:push      # Push schema changes without migration files
npm run test         # Run all Playwright tests
npm run test:ui      # Playwright with UI mode
npm run test:report  # Open last HTML test report
npx playwright test tests/<file>.spec.js --reporter=line  # Run single test
```

## Environment Variables
`backend/.env` is required. `DATABASE_URL` must be set; all others have defaults:
```
DATABASE_URL=mysql://user:pass@host:3306/eventhub
JWT_SECRET=eventhub_jwt_secret_2025   # override in production
CORS_ORIGIN=http://localhost:3000
PORT=3001
```

## API Reference
- **Base URL (dev)**: `http://localhost:3001/api`
- **Swagger UI**: `http://localhost:3001/api-docs`
- All routes except `POST /auth/register` and `POST /auth/login` require `Authorization: Bearer <token>`
- Routes: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- Routes: `GET|POST /events`, `GET|PUT|DELETE /events/:id`
- Routes: `GET|POST /bookings`, `GET /bookings/ref/:ref`, `GET|DELETE /bookings/:id`, `DELETE /bookings`

## Testing Conventions
- Test files go in `tests/` as `<feature-name>.spec.js`
- **Tests run against the live production site** (`https://eventhub.rahulshettyacademy.com`) — this is set in `playwright.config.ts`. There is no localhost test target.
- Follow guidelines in `.claude/docs/playwright-best-practices.md`
- Locator priority: data-testid > role > label/placeholder > ID > CSS class
- No `page.waitForTimeout()` — use `expect().toBeVisible()`
- Tests must be self-contained (login → action → assert)
- Use test accounts: `rahulshetty1@gmail.com` / `Magiclife1!`

## Key Business Rules

### Events
- Valid categories: `Conference`, `Concert`, `Sports`, `Workshop`, `Festival`
- Max 6 user-created events (FIFO pruning on overflow — oldest deleted automatically)
- Static (seeded) events are immutable — cannot be updated or deleted
- `availableSeats` shown to each user = DB `availableSeats` minus what that user has already booked (computed in `eventService.withPersonalSeats`). This is per-user, not global.

### Bookings
- Max 9 bookings per user (FIFO pruning — prefers deleting from a different event than the one being booked)
- Booking ref format: `<FIRST_CHAR_OF_TITLE_UPPERCASE>-XXXXXX` (e.g. `T-A1B2C3` for a "Tech Summit" event)
- Cancelling a booking **deletes** the record entirely — status is never set to `cancelled`
- Seat count is restored to the event when a booking is deleted
- Refund eligibility: quantity = 1 → eligible, quantity > 1 → not eligible (enforced client-side only)
- Cross-user booking access returns "Access Denied" (403)

## Frontend Pages
- `/` — home/landing
- `/events` — browse events (filterable by category, city, search)
- `/events/:id` — event detail + booking form
- `/bookings` — user's bookings list
- `/bookings/:id` — booking detail with refund eligibility check
- `/login`, `/register`
- `/admin/events`, `/admin/bookings` — admin views

## Custom Slash Commands (Agents)
- `/generate-tests <feature>` — AI Test Automation Engineer: generates Playwright tests
- `/review-tests <file>` — AI Code Reviewer: reviews test code quality
- `/create-scenarios <area>` — AI Functional Tester: creates test scenario documents
- `/test-strategy <scenarios>` — AI Test Architect: assigns tests to optimal pyramid layers

## Skill Documents
- `.claude/docs/playwright-best-practices.md` — Playwright testing standards
- `.claude/docs/eventhub-domain.md` — Domain knowledge and business rules

## Code Style
- Backend: JavaScript with JSDoc, Express patterns
- Frontend: TypeScript, React hooks, Tailwind utility classes
- Tests: JavaScript with Playwright test runner
- Use meaningful variable names, add step comments in tests
- Keep functions focused and single-responsibility
