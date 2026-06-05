# Test Strategy — Booking Management
**Input**: test-docs/test-scenarios.md (42 scenarios)
**Source files analysed**: bookingService.js, bookingController.js, bookingRepository.js, bookingValidator.js, frontend/app/bookings/page.tsx, frontend/app/bookings/[id]/page.tsx, frontend/components/auth/AuthGuard.tsx
**Generated**: 2026-06-04

---

## 1. Infrastructure Reality Check

The project currently ships **one test layer**: Playwright E2E (Chromium). There is no Jest/Vitest config, no React Testing Library setup, and no component test runner. Strategy decisions below are marked with the *ideal* layer and then the *pragmatic* layer given current infrastructure.

| Layer | Infra Status | Recommendation |
|---|---|---|
| Unit | ❌ Not set up | Add Vitest for backend pure functions |
| API | ⚠️ Possible via Playwright `APIRequestContext` | Use for all contract/security tests — no browser needed |
| Component | ❌ Not set up | Add Playwright Component Testing for React |
| E2E | ✅ Playwright configured | Reserve for journeys only |

---

## 2. Distribution Table

| Layer | Scenario Count | Focus | Approx Runtime |
|---|---|---|---|
| **Unit** | 3 | Pure functions: `randomRef`, `fmt_date`, refund eligibility logic | < 1s total |
| **API** | 14 | Security (403/401), 404 contracts, FIFO rules, validation, status | ~30s total |
| **Component** | 2 | Isolated UI components: `RefundEligibility`, `AuthGuard` | ~5s total |
| **E2E** | 23 | Full journeys, multi-page flows, dialog interactions | ~8–12 min |
| **Total** | **42** | | |

**Target pyramid shape** (widest at bottom):
```
        /E2E\          23 scenarios — journeys only
       /-----\
      / API   \        14 scenarios — contracts, security, rules
     /---------\
    / Component \       2 scenarios — isolated UI state
   /-------------\
  /     Unit      \     3 scenarios — pure functions
 /─────────────────\
```

---

## 3. Layer Assignments

### Unit Layer — 3 scenarios

> Run with: Vitest (recommended addition) against `backend/src/services/bookingService.js` and `frontend/app/bookings/[id]/page.tsx`

| TC | Title | Function Under Test | Rationale |
|---|---|---|---|
| TC-100 *(reassigned)* | Booking ref format `[A-Z]-[A-Z0-9]{6}` | `randomRef(eventTitle)` — bookingService.js:11-18 | Pure function, zero I/O. Takes a string, returns a string. Ideal unit target. |
| TC-101 *(reassigned)* | Booking ref prefix = event title's first letter | `randomRef(eventTitle)` — bookingService.js:12 | Same function; test `randomRef('Tech Summit')[0] === 'T'`. Overlaps TC-100 but tests the prefix rule specifically. |
| TC-510 *(reassigned)* | Event date formatted in Indian locale | `fmt_date(iso)` — frontend/app/bookings/[id]/page.tsx:15 | Pure function with no deps. Pass an ISO string, assert locale output. No browser needed. |

**Test stubs (pseudo-code):**
```js
// TC-100 / TC-101
describe('randomRef', () => {
  it('produces [A-Z]-[A-Z0-9]{6} format', () => {
    const ref = randomRef('Tech Summit');
    expect(ref).toMatch(/^[A-Z]-[A-Z0-9]{6}$/);
  });
  it('prefix matches event title first letter uppercased', () => {
    expect(randomRef('bollywood night')[0]).toBe('B');
    expect(randomRef('123 event')[0]).toBe('1'); // edge: non-alpha first char
  });
});

// TC-510
describe('fmt_date', () => {
  it('formats ISO string to en-IN weekday+day+month+year', () => {
    expect(fmt_date('2025-03-12T00:00:00.000Z')).toMatch(/Wednesday.*12.*March.*2025/);
  });
});
```

---

### API Layer — 14 scenarios

> Run with: Playwright `APIRequestContext` (no browser) or standalone HTTP client (axios/supertest). Target: `https://eventhub.rahulshettyacademy.com/api`

#### Security contracts

| TC | Endpoint | Expected | Source |
|---|---|---|---|
| TC-201 | `GET /api/bookings/:userA_id` (with User B token) | 403 "You are not authorized to view this booking" | bookingService.js:57 |
| TC-202 | `DELETE /api/bookings/:userA_id` (with User B token) | 403, booking still exists for User A | bookingService.js:129 |
| TC-203 | `GET /api/bookings` (no Authorization header) | 401 "Unauthorized" | auth middleware |
| TC-205 | `GET /api/bookings/ref/:userA_ref` (with User B token) | 403 "You do not own this booking" | bookingService.js:64 |

#### Business rule contracts

| TC | Endpoint(s) | Expected | Source |
|---|---|---|---|
| TC-103 | `DELETE /api/bookings/:id` then `GET /api/bookings/:id` | GET returns 404 (record deleted, not status-updated) | bookingService.js:126-135 |
| TC-104 | POST 10 bookings, `GET /api/bookings` | Count = 9; oldest booking absent | bookingService.js:70-79 |
| TC-105 | 9 bookings (Event A has oldest), POST new for Event A | Oldest booking for *different* event is pruned, not Event A's oldest | bookingService.js:72-74 |
| TC-107 | `POST /api/bookings` then `GET /api/bookings/:id` | `status === "confirmed"` in response | bookingService.js:116 |

#### 404 / not-found contracts

| TC | Endpoint | Expected | Source |
|---|---|---|---|
| TC-301 | `GET /api/bookings/999999` | 404 "Booking with id 999999 not found" | bookingService.js:55-56 |
| TC-305 | `GET /api/bookings/ref/Z-ZZZZZZ` | 404 `Booking with reference "Z-ZZZZZZ" not found` | bookingService.js:62-63 |
| TC-306 | `DELETE /api/bookings/999999` | 404 | bookingService.js:127-128 |

#### Happy path contracts

| TC | Endpoint | Expected | Source |
|---|---|---|---|
| TC-007 | `GET /api/bookings/ref/:ref` | 200 `{ data: Booking }` with nested event | bookingController.js:22-28 |
| TC-407 | Same as TC-007 | Booking ref in response matches queried value | bookingController.js:22-28 |

**Rationale — why API not E2E for these:**
- Security checks (401/403) are an API contract enforced in `bookingService.js`. The browser UI renders the correct screen only *because* the API returns 403. Testing the 403 response itself should live at API layer; the UI rendering of "Access Denied" belongs at E2E.
- 404 responses are similarly a pure HTTP contract. Navigating a browser to `/bookings/999999` tests both the API *and* the frontend routing — two things at once. Test the contract at API, test the UI rendering at E2E (TC-300).
- FIFO pruning (TC-104, TC-105) requires setting up 9 bookings reliably. This is best done via API calls in a setup loop, not UI clicks. The rule lives in `bookingService.createBooking:70-79`.

---

### Component Layer — 2 scenarios

> Ideal: Playwright Component Testing or React Testing Library. Both scenarios currently fall to E2E by default due to missing infra.

| TC | Component | What to Test | Why Component (not E2E) |
|---|---|---|---|
| TC-110 *(reclassify)* | `RefundEligibility` (`[id]/page.tsx:21-71`) | State machine: idle → checking → eligible/ineligible transitions. Button hidden after result. | Self-contained component with `quantity` prop. Avoids full booking setup + 4s wait in E2E. |
| TC-204 *(reclassify)* | `AuthGuard` (`components/auth/AuthGuard.tsx:9-35`) | Redirects to `/login` when `user === null && !isPublic`. | Pure auth-redirect logic; doesn't need a live API call — mock `useAuth` to return `{ user: null, isLoading: false }`. |

**Current pragmatic assignment**: Until Component testing is set up, TC-204 runs as E2E (clear localStorage, navigate) and TC-110 runs as part of the refund E2E suite.

---

### E2E Layer — 23 scenarios

> Run with: `npx playwright test tests/booking-management.spec.js --reporter=line`
> Test accounts: `rahulshetty1@gmail.com` / `Magiclife1!`, `rahulshetty1@yahoo.com` / `Magiclife1!`

#### Critical P0 journeys (must pass on every CI run)

| TC | Title | Multi-page Flow |
|---|---|---|
| TC-001 | Booking list shows card with ref, title, status | Login → /bookings |
| TC-002 | Detail page shows all 5 sections | Login → /bookings → /bookings/:id |
| TC-003 | Cancel booking — toast + redirect | Login → /bookings/:id → confirm dialog → /bookings |
| TC-004 | Clear all bookings → empty state | Login → /bookings → native confirm → empty state |
| TC-200 | Cross-user: "Access Denied" UI renders | Login A → book → Login B → /bookings/:userA_id |
| TC-401 | 10th booking triggers FIFO pruning (visible in UI) | Setup 9 via API → book 10th via UI → verify /bookings count |
| TC-506 | 403 renders "Access Denied" + blocks data | Same as TC-200 — these share a test, see consolidation note |

> **Consolidation note**: TC-200 and TC-506 describe the same user flow from different angles (TC-200 = behaviour, TC-506 = UI detail). Merge into one E2E test that asserts both the 403 API response *and* the Access Denied page render.

#### P1 journeys

| TC | Title | Notes |
|---|---|---|
| TC-005 | Refund eligible (qty=1) — spinner then green panel | Must use `expect(locator).toBeVisible()` not `waitForTimeout` for spinner; use timeout param on result assertion |
| TC-006 | "View My Bookings" link on confirmation card | Verifies cross-page navigation post-booking |
| TC-102 | Cancel frees seats — seat count restored | Book → check seats → cancel → check seats again |
| TC-106 | Total price = price × quantity in detail page | Book $299 event × 3 → assert $897 in Payment Summary |
| TC-108 | Refund ineligible (qty=3) — red panel + quantity in message | |
| TC-109 | Refund spinner persists ~4 seconds | Use `toBeVisible()` check immediately, then result after timeout |
| TC-204* | Auth redirect to /login (pragmatic — until component tests added) | Clear localStorage, navigate to /bookings |
| TC-300 | /bookings/999999 shows "Booking not found" UI | Navigate to non-existent ID |
| TC-302 | Dismiss cancel dialog — booking survives | Click Cancel Booking → close dialog → assert booking still visible |
| TC-400 | 9 bookings all visible | Setup 9 via API → navigate to /bookings → count cards |
| TC-402 | qty=1 boundary is eligible | Book with qty=1 → check refund → green |
| TC-403 | qty=2 boundary is ineligible | Book with qty=2 → check refund → red |
| TC-404 | Cancel only booking → empty state | 1 booking → cancel → "No bookings yet" |
| TC-500 | Empty state renders correctly | Clear all → navigate to /bookings |
| TC-503 | Cancel dialog content (ref + seat count) | Assert dialog body text before confirming |
| TC-507 | Spinner visible during refund check | Assert #refund-spinner immediately after click |

#### P2 journeys

| TC | Title | Notes |
|---|---|---|
| TC-008 | "← Back to My Bookings" navigates correctly | |
| TC-303 | Clear all when empty — no error | |
| TC-304 | Dismiss clear-all — bookings survive | |
| TC-405 | Clear all removes all across pages | Setup 9 via API → clear → GET /api/bookings count = 0 |
| TC-406 | Seat count correct after clear+rebook | Multi-step flow: clear → book → check → cancel → check |
| TC-504 | Clear all uses browser native confirm (not React modal) | `page.once('dialog', ...)` handler needed |
| TC-505 | "Clearing…" button state while in-flight | Hard to catch reliably; use slow-network throttle |
| TC-508 | Breadcrumb shows booking ref | Assert breadcrumb text matches header badge |

#### P3 journeys (defer to later sprint)

| TC | Title | Notes |
|---|---|---|
| TC-501 | Skeleton loading cards visible | Requires network throttle — flaky risk; defer or use Component test |
| TC-502 | Error state when API unreachable | Use `page.route()` to intercept /api/bookings and return 500 |
| TC-509 | Pagination navigation | Hard to set up — FIFO cap is 9, pagination requires >10; use direct DB or skip |

---

## 4. Anti-Patterns Found

### In test-docs/test-scenarios.md (suggested layer column)

| Pattern | Affected TCs | Problem | Fix |
|---|---|---|---|
| **Pure function tested at E2E** | TC-100, TC-101 (suggested E2E) | `randomRef()` is a zero-I/O function in bookingService.js:11-18. Testing it through a full browser booking flow wastes 30+ seconds and adds failure modes (network, UI). | Unit test `randomRef()` directly. Keep E2E as smoke test only. |
| **Date formatting tested at E2E** | TC-510 (suggested E2E) | `fmt_date` at page.tsx:15 is a one-liner pure function. Running a browser to assert a date format is overkill. | Unit test `fmt_date()` with fixed inputs. |
| **API error codes verified through browser navigation** | TC-301, TC-305, TC-306 (suggested API — correct) | These were already assigned correctly to API. ✅ | No change needed. |
| **FIFO rule tested as E2E click flow** | TC-104 (suggested API — correct), TC-401 (suggested E2E) | TC-401 duplicates TC-104 at the E2E layer. The rule lives in bookingService.js:70-79 — a unit+API test is faster and more targeted. | TC-104 at API layer is the primary test. TC-401 at E2E is a secondary smoke test — acceptable if kept. |

### In tests/booking-management.spec.js (existing test)

| Pattern | Location | Problem | Fix |
|---|---|---|---|
| **Booking ref format tested only at E2E** | TC-102 in spec (line 156–168) | The `^[A-Z]-[A-Z0-9]{6}$` regex assert is correct, but the *only* test for `randomRef()` goes through a full browser flow. If `randomRef` breaks, the E2E will fail but the error message will be about the booking confirmation UI, not the function. | Add unit test for `randomRef` alongside the existing E2E. |
| **`clearBookings` helper doesn't verify complete cleanup** | Helper function (line 56–64) | The helper uses `page.getByText('No bookings yet').isVisible()` as success signal. If the API call fails silently and the text happens to already be present, it would pass incorrectly. | After accepting the dialog, also assert `page.getByTestId('booking-card').count()` equals 0. |
| **No API-layer tests exist** | All spec files | All 42 scenarios rely on E2E. Security rules (401, 403) and FIFO logic currently have no fast-feedback API test coverage. | Add a `booking-api.spec.js` using Playwright's `APIRequestContext` for the 14 API-layer TCs. |

---

## 5. Defense-in-Depth Assignments (Multi-Layer)

These critical rules are high-enough risk to justify coverage at two layers:

| Rule | Unit | API | E2E |
|---|---|---|---|
| Booking ref format and prefix | TC-100, TC-101 (unit) | — | TC-102 existing spec (smoke) |
| Cancel = delete (not status update) | — | TC-103 (primary) | TC-003 (flow) |
| Cross-user access blocked | — | TC-201, TC-202 (primary) | TC-200 (secondary — UI renders Access Denied) |
| FIFO at 9 bookings | — | TC-104, TC-105 (primary) | TC-401 (smoke) |
| Refund eligibility qty=1 boundary | TC-402 logic (component) | — | TC-005 (flow), TC-402 (boundary smoke) |

---

## 6. File-to-Layer Reference

```
bookingService.js
  randomRef()                    → Unit (TC-100, TC-101)
  generateUniqueRef()            → API (collision retry — needs DB)
  createBooking() — FIFO block   → API (TC-104, TC-105)
  createBooking() — seat check   → API
  cancelBooking() — ownership    → API (TC-202)
  cancelBooking() — delete logic → API (TC-103)
  clearAllBookings()             → API (TC-303, TC-405)

bookingValidator.js
  validateCreateBooking          → API (field validation contracts)

bookingController.js
  All handlers are thin wrappers → no independent test value; covered by API layer

bookingRepository.js
  All methods are Prisma calls   → covered by API/Integration tests against real DB

frontend/app/bookings/page.tsx
  handleClearAll — confirm guard → E2E (TC-304, TC-504)
  empty state render             → E2E (TC-500)
  clearing button state          → E2E (TC-505)

frontend/app/bookings/[id]/page.tsx
  RefundEligibility component    → Component (TC-110, TC-507) → pragmatic: E2E
  fmt_date()                     → Unit (TC-510)
  handleCancel + ConfirmDialog   → E2E (TC-302, TC-503)
  403 error branch               → E2E (TC-200/506 merged)
  404 error branch               → E2E (TC-300)

frontend/components/auth/AuthGuard.tsx
  redirect logic                 → Component (TC-204) → pragmatic: E2E
```

---

## 7. Recommended Test File Structure

```
tests/
├── booking-management.spec.js   ← existing — extend with P1/P2 E2E cases
├── booking-api.spec.js          ← NEW: APIRequestContext tests (14 scenarios)
│                                    TC-103, TC-104, TC-105, TC-107
│                                    TC-201, TC-202, TC-203, TC-205
│                                    TC-301, TC-305, TC-306, TC-007, TC-407
│                                    + booking validation contracts
└── (future)
    ├── unit/booking-service.test.js   ← TC-100, TC-101 (Vitest)
    └── unit/booking-detail.test.js    ← TC-510 (Vitest)
```

---

*42 scenarios classified | Unit: 3 | API: 14 | Component: 2 (currently E2E) | E2E: 23*
*Next step: run `/generate-tests booking-api` to scaffold the API layer test file*
