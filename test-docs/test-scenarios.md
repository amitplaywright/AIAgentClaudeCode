# Test Scenarios — Booking Management
**Feature**: Booking Management (view, detail, cancel, clear all, refund eligibility)
**Generated**: 2026-06-04
**Source**: business-rules.md, user-flows.md, bookingService.js, frontend/app/bookings/

---

## Happy Path (TC-001 – TC-099)

---

### TC-001: View bookings list shows booking cards with correct data
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; at least one confirmed booking exists
**Steps**:
1. Log in as `rahulshetty1@gmail.com` / `Magiclife1!`
2. Navigate to `/bookings`
3. Verify booking card is visible
**Expected Results**:
- Booking card displays booking reference, event title, and status "confirmed"
- Card contains "View Details" link
**Business Rule**: Booking status is always "confirmed" (bookingService.js:116)
**Suggested Layer**: E2E

---

### TC-002: Booking detail page shows all information sections
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; at least one confirmed booking exists
**Steps**:
1. Log in and navigate to `/bookings`
2. Click "View Details" on a booking card
3. Verify page URL is `/bookings/:id`
**Expected Results**:
- Page shows: Event Details, Customer Details, Payment Summary, Refund, Booking Information sections
- Booking reference displayed in breadcrumb and page header (monospace font)
- Event title shown as `h1`
- "Cancel Booking" button is visible
- "Check eligibility for refund?" button is visible
**Business Rule**: Flow 4 in user-flows.md
**Suggested Layer**: E2E

---

### TC-003: Cancel a booking from detail page — toast and redirect
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User logged in; at least one confirmed booking exists
**Steps**:
1. Log in and navigate to booking detail `/bookings/:id`
2. Click "Cancel Booking"
3. Confirm in the React dialog (click "Yes, cancel it")
**Expected Results**:
- Page redirects to `/bookings`
- Success toast "Booking cancelled successfully" is visible
- Cancelled booking no longer appears in the list (or "No bookings yet" if it was the only one)
**Business Rule**: Cancelling a booking deletes the record entirely — status never set to "cancelled" (business-rules.md §1)
**Suggested Layer**: E2E

---

### TC-004: Clear all bookings shows empty state
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User logged in; at least one booking exists
**Steps**:
1. Log in and navigate to `/bookings`
2. Click "Clear all bookings"
3. Accept the browser confirm dialog
**Expected Results**:
- Booking list transitions to "No bookings yet" empty state
- "Browse Events" link is visible in empty state
**Business Rule**: "Clear All Bookings" removes all user bookings in one action (business-rules.md §1)
**Suggested Layer**: E2E

---

### TC-005: Refund eligibility — single ticket booking is eligible
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User logged in; booking exists with quantity = 1
**Steps**:
1. Navigate to booking detail for a single-ticket booking
2. Click "Check eligibility for refund?"
3. Wait for spinner to resolve (≥4 seconds)
**Expected Results**:
- Spinner with text "Checking your refund eligibility…" appears immediately
- After ~4 seconds, spinner is replaced by green result panel
- Result message: "Eligible for refund. Single-ticket bookings qualify for a full refund."
**Business Rule**: quantity = 1 → eligible (business-rules.md §8)
**Suggested Layer**: E2E

---

### TC-006: Navigate to bookings list via "View My Bookings" link on confirmation card
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User logged in; just completed a booking
**Steps**:
1. Complete booking flow on `/events/:id` — confirmation card is shown
2. Click "View My Bookings" link on the confirmation card
**Expected Results**:
- Browser navigates to `/bookings`
- The newly created booking card is visible with the correct booking reference
**Business Rule**: Flow 3 → Flow 4 in user-flows.md
**Suggested Layer**: E2E

---

### TC-007: Get booking by reference via API
**Category**: Happy Path
**Priority**: P2
**Preconditions**: Valid JWT; booking exists with known reference
**Steps**:
1. `GET /api/bookings/ref/{bookingRef}` with valid Authorization header
**Expected Results**:
- HTTP 200 with `{ data: Booking }` containing full booking and nested event
**Business Rule**: `GET /api/bookings/ref/:ref` endpoint (api-reference.md)
**Suggested Layer**: API

---

### TC-008: Back button on detail page navigates to bookings list
**Category**: Happy Path
**Priority**: P2
**Preconditions**: User logged in and on a booking detail page
**Steps**:
1. On `/bookings/:id`, click "← Back to My Bookings"
**Expected Results**:
- Navigates to `/bookings`
- Booking list is still visible with the same booking
**Business Rule**: UI navigation requirement
**Suggested Layer**: E2E

---

## Business Rules (TC-100 – TC-199)

---

### TC-100: Booking reference format is [UPPERCASE_LETTER]-[6_ALPHANUMERIC]
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User logged in; at least one booking exists
**Steps**:
1. Create a booking for any event
2. Capture the booking reference shown on the confirmation card
**Expected Results**:
- Booking reference matches regex: `^[A-Z]-[A-Z0-9]{6}$`
- e.g. `T-A1B2C3` for a "Tech Summit" event
**Business Rule**: Pattern `[FIRST_LETTER]-[6_RANDOM_ALPHANUMERIC]` (business-rules.md §7)
**Suggested Layer**: E2E

---

### TC-101: Booking reference prefix matches event title's first letter (uppercase)
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User logged in; can book an event with a known title
**Steps**:
1. Book any event with known first character (e.g. "Tech Conference Bangalore" → expect `T-`)
2. Capture booking reference from confirmation card
**Expected Results**:
- First character of booking reference (before "-") equals the event title's first character uppercased
**Business Rule**: "First letter comes from the event title (uppercase)" (business-rules.md §7)
**Suggested Layer**: E2E

---

### TC-102: Cancelling a booking frees seats — seat count is restored
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User logged in; an event exists with limited seats
**Steps**:
1. Book an event — record the `availableSeats` shown on the event detail page before booking
2. Confirm that `availableSeats` decremented after booking
3. Cancel the booking via the detail page
4. Return to the event detail page
**Expected Results**:
- `availableSeats` returns to its pre-booking value after cancellation
**Business Rule**: "Booking deletion immediately frees seats" (business-rules.md §4)
**Suggested Layer**: E2E

---

### TC-103: Cancelling a booking permanently deletes it — no "cancelled" status
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User logged in; a booking exists
**Steps**:
1. Record the booking ID and reference
2. Cancel the booking via the detail page
3. `GET /api/bookings/:id` with the same ID
**Expected Results**:
- API returns HTTP 404 — record does not exist (not a status update)
**Business Rule**: "Cancelling a booking deletes the record entirely — status is never set to 'cancelled'" (CLAUDE.md)
**Suggested Layer**: API

---

### TC-104: FIFO pruning — 10th booking auto-deletes the oldest
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User has exactly 9 bookings
**Steps**:
1. Record all 9 booking IDs (oldest first)
2. Create a 10th booking via UI or API
3. `GET /api/bookings` — count returned bookings
**Expected Results**:
- Total bookings remains at 9
- The oldest booking (recorded in step 1) is no longer in the list
- The new 10th booking is present
**Business Rule**: "Max 9 bookings per user. When limit reached, oldest is auto-deleted (FIFO)" (business-rules.md §4)
**Suggested Layer**: API

---

### TC-105: FIFO pruning prefers deleting from a different event
**Category**: Business Rule
**Priority**: P2
**Preconditions**: User has 9 bookings; at least 2 are for different events; oldest booking is for Event A
**Steps**:
1. Identify the oldest booking — it is for Event A
2. Create a new booking also for Event A (the same event)
3. Check which booking was pruned
**Expected Results**:
- The oldest booking from a *different* event is pruned (not Event A's oldest booking)
- If no different-event booking exists, falls back to oldest overall
**Business Rule**: "FIFO prefers deleting from a different event than the one being booked" (bookingService.js:72-78)
**Suggested Layer**: API

---

### TC-106: Total price = price-per-ticket × quantity
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User logged in; an event with known price (e.g. $299 workshop)
**Steps**:
1. Navigate to event detail for "Digital Marketing Workshop" ($299)
2. Set quantity to 3
3. Complete booking
4. View booking detail page
**Expected Results**:
- "Price per ticket" shows $299
- "Total Paid" shows $897 (3 × $299)
- `totalPrice` in API response equals `event.price × quantity`
**Business Rule**: `totalPrice = event.price × quantity` (business-rules.md §9)
**Suggested Layer**: E2E

---

### TC-107: Booking status is always "confirmed"
**Category**: Business Rule
**Priority**: P1
**Preconditions**: Valid JWT
**Steps**:
1. `POST /api/bookings` to create any booking
2. `GET /api/bookings/:id` to retrieve it
**Expected Results**:
- `status` field in response body equals `"confirmed"`
- Badge on detail page shows "confirmed" in green
**Business Rule**: `status` is always "confirmed" (bookingService.js:116)
**Suggested Layer**: API

---

### TC-108: Refund eligibility — multi-ticket booking is NOT eligible
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User logged in; booking with quantity > 1 exists
**Steps**:
1. Navigate to a booking detail for a booking with quantity = 3
2. Click "Check eligibility for refund?"
3. Wait for spinner to resolve
**Expected Results**:
- After ~4 seconds, red result panel appears
- Message: "Not eligible for refund. Group bookings (3 tickets) are non-refundable."
- The quantity number in the message matches the booking quantity
**Business Rule**: "quantity > 1 → NOT eligible for refund" (business-rules.md §8)
**Suggested Layer**: E2E

---

### TC-109: Refund eligibility check has a 4-second delay (spinner)
**Category**: Business Rule
**Priority**: P2
**Preconditions**: User on booking detail page
**Steps**:
1. Click "Check eligibility for refund?"
2. Immediately check for spinner
3. Wait 3 seconds — verify spinner still visible
4. Wait total of 4+ seconds — check result
**Expected Results**:
- Spinner (`#refund-spinner`) is visible immediately after click
- Spinner persists for approximately 4 seconds
- Result (`#refund-result`) appears after 4 seconds and spinner disappears
**Business Rule**: "Displays a 4-second spinner animation before revealing result" (business-rules.md §8)
**Suggested Layer**: E2E

---

### TC-110: Refund check button disappears after result is shown
**Category**: Business Rule
**Priority**: P3
**Preconditions**: User on booking detail page; refund check not yet triggered
**Steps**:
1. Click "Check eligibility for refund?"
2. Wait for result to appear
**Expected Results**:
- The "Check eligibility for refund?" link (`#check-refund-btn`) is no longer visible once result is shown
- State transitions: idle → checking → eligible/ineligible (one-way)
**Business Rule**: Component state machine in frontend/app/bookings/[id]/page.tsx:22-30
**Suggested Layer**: E2E

---

## Security (TC-200 – TC-299)

---

### TC-200: Cross-user booking access returns "Access Denied"
**Category**: Security
**Priority**: P0
**Preconditions**: Two separate user accounts; User A has an existing booking
**Steps**:
1. Log in as User A (`rahulshetty1@gmail.com`)
2. Create a booking and record its numeric ID (e.g. `/bookings/42`)
3. Log out; log in as User B (`rahulshetty1@yahoo.com`)
4. Navigate to `/bookings/42` (User A's booking)
**Expected Results**:
- UI shows "Access Denied" heading
- Description: "You are not authorized to view this booking."
- "View My Bookings" button is shown
**Business Rule**: "Cross-user access to bookings returns 403 Forbidden" (business-rules.md §2)
**Suggested Layer**: E2E

---

### TC-201: Cross-user booking access via API returns 403
**Category**: Security
**Priority**: P0
**Preconditions**: User A's booking ID known; User B's JWT available
**Steps**:
1. `GET /api/bookings/{userA_booking_id}` with User B's Authorization header
**Expected Results**:
- HTTP 403 with message "You are not authorized to view this booking"
**Business Rule**: bookingService.js:57 — `if (booking.userId !== userId) throw new ForbiddenError(...)`
**Suggested Layer**: API

---

### TC-202: Delete another user's booking via API returns 403
**Category**: Security
**Priority**: P0
**Preconditions**: User A's booking ID known; User B's JWT available
**Steps**:
1. `DELETE /api/bookings/{userA_booking_id}` with User B's Authorization header
**Expected Results**:
- HTTP 403 — deletion is blocked
- User A's booking still exists (verify with User A's token)
**Business Rule**: bookingService.js:129 — ownership check before delete
**Suggested Layer**: API

---

### TC-203: Accessing /bookings without auth token returns 401
**Category**: Security
**Priority**: P0
**Preconditions**: No valid JWT
**Steps**:
1. `GET /api/bookings` without an Authorization header
**Expected Results**:
- HTTP 401 with message "Unauthorized"
**Business Rule**: "All routes except register and login require Authorization: Bearer <token>" (CLAUDE.md)
**Suggested Layer**: API

---

### TC-204: Unauthenticated user is redirected from /bookings to /login
**Category**: Security
**Priority**: P1
**Preconditions**: User is not logged in (no JWT in localStorage)
**Steps**:
1. Clear localStorage
2. Navigate to `/bookings`
**Expected Results**:
- Browser redirects to `/login`
- Bookings data is not shown
**Business Rule**: Frontend auth guard on protected routes
**Suggested Layer**: E2E

---

### TC-205: Get booking by ref for another user's booking via API returns 403
**Category**: Security
**Priority**: P1
**Preconditions**: User A's booking reference known; User B's JWT available
**Steps**:
1. `GET /api/bookings/ref/{userA_bookingRef}` with User B's Authorization header
**Expected Results**:
- HTTP 403 with message "You do not own this booking"
**Business Rule**: bookingService.js:64 — ownership check on ref lookup
**Suggested Layer**: API

---

## Negative (TC-300 – TC-399)

---

### TC-300: Navigate to non-existent booking ID shows "Booking not found"
**Category**: Negative
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Navigate to `/bookings/999999` (an ID that does not exist)
**Expected Results**:
- UI shows "Booking not found" heading
- Description: "This booking doesn't exist or may have been cancelled."
- "View My Bookings" button is visible
**Business Rule**: bookingService.js:56 — `NotFoundError` when booking missing
**Suggested Layer**: E2E

---

### TC-301: GET non-existent booking via API returns 404
**Category**: Negative
**Priority**: P1
**Preconditions**: Valid JWT
**Steps**:
1. `GET /api/bookings/999999` with valid Authorization header
**Expected Results**:
- HTTP 404 with message "Booking with id 999999 not found"
**Business Rule**: api-reference.md error scenarios
**Suggested Layer**: API

---

### TC-302: Dismiss cancel confirmation dialog — booking is not cancelled
**Category**: Negative
**Priority**: P1
**Preconditions**: User on booking detail page
**Steps**:
1. Click "Cancel Booking"
2. Dialog "Cancel this booking?" appears
3. Click the close/dismiss button (not "Yes, cancel it")
**Expected Results**:
- Dialog closes
- User remains on booking detail page
- Booking still exists (status "confirmed" still shown)
**Business Rule**: ConfirmDialog onClose handler in frontend/app/bookings/[id]/page.tsx:216
**Suggested Layer**: E2E

---

### TC-303: Clear all bookings when list is empty — no error
**Category**: Negative
**Priority**: P2
**Preconditions**: User logged in; no bookings exist
**Steps**:
1. Navigate to `/bookings`
2. Confirm "No bookings yet" empty state is shown
3. Click "Clear all bookings" and accept confirmation
**Expected Results**:
- No error or crash
- Page remains at "No bookings yet" state
- `DELETE /api/bookings` returns success with `{ deleted: 0 }`
**Business Rule**: bookingRepository.deleteAllForUser returns count of deleted rows
**Suggested Layer**: E2E

---

### TC-304: Dismiss clear-all confirmation — bookings are not cleared
**Category**: Negative
**Priority**: P2
**Preconditions**: User logged in; at least one booking exists
**Steps**:
1. Navigate to `/bookings`
2. Click "Clear all bookings"
3. Click "Cancel" in the browser confirm dialog
**Expected Results**:
- Dialog is dismissed
- Booking cards remain visible — no bookings deleted
**Business Rule**: `if (!confirm(...)) return;` in frontend/app/bookings/page.tsx:28
**Suggested Layer**: E2E

---

### TC-305: GET non-existent booking reference via API returns 404
**Category**: Negative
**Priority**: P2
**Preconditions**: Valid JWT
**Steps**:
1. `GET /api/bookings/ref/Z-ZZZZZZ` (non-existent reference)
**Expected Results**:
- HTTP 404 with message `Booking with reference "Z-ZZZZZZ" not found`
**Business Rule**: bookingService.js:62 — `NotFoundError` when ref not found
**Suggested Layer**: API

---

### TC-306: Delete /api/bookings/:id with non-existent ID returns 404
**Category**: Negative
**Priority**: P2
**Preconditions**: Valid JWT
**Steps**:
1. `DELETE /api/bookings/999999` with valid Authorization header
**Expected Results**:
- HTTP 404 with not-found message
**Business Rule**: bookingService.js:128 — `NotFoundError` when booking not found
**Suggested Layer**: API

---

## Edge Cases (TC-400 – TC-499)

---

### TC-400: User with exactly 9 bookings can view all 9
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User has exactly 9 bookings
**Steps**:
1. Navigate to `/bookings`
2. Count visible booking cards (may require checking pagination)
**Expected Results**:
- All 9 booking cards are visible across pages
- No booking has been auto-deleted yet
**Business Rule**: MAX_USER_BOOKINGS = 9 (bookingService.js:9)
**Suggested Layer**: E2E

---

### TC-401: Creating a 10th booking auto-deletes the oldest (FIFO)
**Category**: Edge Case
**Priority**: P0
**Preconditions**: User has exactly 9 bookings; oldest booking ID is known
**Steps**:
1. Record IDs of all 9 existing bookings
2. Create a 10th booking via UI or `POST /api/bookings`
3. Navigate to `/bookings` — count total bookings
4. Check if the oldest booking ID is still present
**Expected Results**:
- Total booking count is still 9
- The oldest booking is no longer in the list
- The new booking is present
**Business Rule**: FIFO pruning at MAX_USER_BOOKINGS (bookingService.js:70-79)
**Suggested Layer**: E2E

---

### TC-402: Quantity = 1 boundary — exactly eligible for refund
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User has a booking with quantity = 1
**Steps**:
1. Navigate to booking detail for quantity = 1 booking
2. Click "Check eligibility for refund?"
3. Wait for result
**Expected Results**:
- Result is "Eligible for refund" (green panel)
**Business Rule**: Boundary value: quantity === 1 is eligible, quantity === 2 is not (bookingService.js refund logic)
**Suggested Layer**: E2E

---

### TC-403: Quantity = 2 boundary — just above eligible threshold
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User has a booking with quantity = 2
**Steps**:
1. Navigate to booking detail for a quantity = 2 booking
2. Click "Check eligibility for refund?"
3. Wait for result
**Expected Results**:
- Result is "Not eligible for refund. Group bookings (2 tickets) are non-refundable." (red panel)
**Business Rule**: quantity > 1 → ineligible (frontend/app/bookings/[id]/page.tsx:27)
**Suggested Layer**: E2E

---

### TC-404: Cancelling the only booking results in empty state
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User has exactly 1 booking
**Steps**:
1. Navigate to the booking detail page
2. Cancel the booking (confirm dialog)
**Expected Results**:
- Redirect to `/bookings`
- "No bookings yet" empty state shown
- "Browse Events" link is visible
**Business Rule**: UI empty state handling in frontend/app/bookings/page.tsx:80-92
**Suggested Layer**: E2E

---

### TC-405: Clear all bookings removes all — even across multiple pages
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User has 9 bookings (spanning pagination)
**Steps**:
1. Navigate to `/bookings`
2. Click "Clear all bookings" and accept
3. Check total booking count via `GET /api/bookings`
**Expected Results**:
- All bookings deleted; API returns 0 total
- UI shows "No bookings yet" empty state
**Business Rule**: `bookingService.clearAllBookings` calls `deleteAllForUser` (bookingService.js:121-124)
**Suggested Layer**: E2E

---

### TC-406: Booking after clearing all — seat count is correct
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is logged in
**Steps**:
1. Clear all bookings
2. Book an event with 5 tickets
3. Cancel the booking
4. Check event available seats
**Expected Results**:
- After booking: available seats decreased by 5
- After cancellation: available seats restored to original
**Business Rule**: Per-user seat calculation in eventService.withPersonalSeats
**Suggested Layer**: E2E

---

### TC-407: Booking reference lookup via /ref/:ref endpoint
**Category**: Edge Case
**Priority**: P2
**Preconditions**: Valid JWT; booking with known reference
**Steps**:
1. Create a booking and capture the `bookingRef` (e.g. `T-A1B2C3`)
2. `GET /api/bookings/ref/T-A1B2C3`
**Expected Results**:
- HTTP 200 with full booking object including nested event
- `bookingRef` in response matches the queried reference
**Business Rule**: api-reference.md — `GET /api/bookings/ref/:ref`
**Suggested Layer**: API

---

## UI States (TC-500 – TC-599)

---

### TC-500: Bookings list shows empty state when no bookings exist
**Category**: UI State
**Priority**: P1
**Preconditions**: User logged in; no bookings exist
**Steps**:
1. Navigate to `/bookings`
**Expected Results**:
- "No bookings yet" heading is visible
- Description text mentions browsing events
- "Browse Events" button link is visible
- Ticket icon SVG is displayed
**Business Rule**: Empty state UI in frontend/app/bookings/page.tsx:81-92
**Suggested Layer**: E2E

---

### TC-501: Bookings list shows skeleton loading cards during data fetch
**Category**: UI State
**Priority**: P2
**Preconditions**: User logged in
**Steps**:
1. Throttle network to slow 3G
2. Navigate to `/bookings`
3. Observe state before data loads
**Expected Results**:
- Multiple `BookingCardSkeleton` elements visible during loading
- Skeleton cards replaced by real cards once data arrives
**Business Rule**: `{isLoading && <BookingCardSkeleton />}` in frontend/app/bookings/page.tsx:66
**Suggested Layer**: E2E

---

### TC-502: Bookings list shows error state when API is unreachable
**Category**: UI State
**Priority**: P2
**Preconditions**: API server is down or network blocked
**Steps**:
1. Simulate API failure (block network)
2. Navigate to `/bookings`
**Expected Results**:
- Error state: "Couldn't load bookings" heading
- Description: "Failed to connect to the server. Please try again."
- "Retry" button is visible and triggers refetch
**Business Rule**: `{isError && <EmptyState ... />}` in frontend/app/bookings/page.tsx:73-80
**Suggested Layer**: E2E

---

### TC-503: Cancel booking confirm dialog shows booking reference and seat count
**Category**: UI State
**Priority**: P1
**Preconditions**: User on booking detail page; booking has quantity = 2
**Steps**:
1. Click "Cancel Booking"
2. Inspect the dialog content
**Expected Results**:
- Dialog title: "Cancel this booking?"
- Dialog body mentions the booking reference (e.g. `T-A1B2C3`)
- Dialog body mentions `2 seat(s)` will be released
- Dialog has "Yes, cancel it" and close/dismiss buttons
**Business Rule**: ConfirmDialog description in frontend/app/bookings/[id]/page.tsx:221
**Suggested Layer**: E2E

---

### TC-504: Clear all confirmation uses browser native dialog
**Category**: UI State
**Priority**: P2
**Preconditions**: User on `/bookings`; at least one booking exists
**Steps**:
1. Click "Clear all bookings"
2. Observe type of confirmation dialog
**Expected Results**:
- A native browser `confirm()` dialog appears (not a React modal)
- Text: "Clear all your bookings? This cannot be undone."
**Business Rule**: `if (!confirm(...))` in frontend/app/bookings/page.tsx:28
**Suggested Layer**: E2E

---

### TC-505: "Clearing…" button state while clear-all is in progress
**Category**: UI State
**Priority**: P2
**Preconditions**: User on `/bookings`; at least one booking exists
**Steps**:
1. Click "Clear all bookings" and accept dialog
2. Observe button text while request is in flight
**Expected Results**:
- Button text changes from "Clear all bookings" to "Clearing…"
- Button is disabled during the clearing operation
- Button returns to normal after operation completes
**Business Rule**: `clearing` state in frontend/app/bookings/page.tsx:18-31
**Suggested Layer**: E2E

---

### TC-506: Booking detail page — 403 response renders "Access Denied" UI
**Category**: UI State
**Priority**: P0
**Preconditions**: User B attempting to view User A's booking
**Steps**:
1. Navigate to `/bookings/:userA_id` as User B
2. Observe UI response
**Expected Results**:
- Title: "Access Denied"
- Description: "You are not authorized to view this booking."
- "View My Bookings" button/link is visible
- No booking data (reference, event details, cancel button) is displayed
**Business Rule**: `is403` branch in frontend/app/bookings/[id]/page.tsx:119-128
**Suggested Layer**: E2E

---

### TC-507: Refund spinner is visible during the 4-second check period
**Category**: UI State
**Priority**: P1
**Preconditions**: User on booking detail page; refund not yet checked
**Steps**:
1. Click "Check eligibility for refund?"
2. Immediately verify spinner element `#refund-spinner` is visible
3. Verify `#check-refund-btn` is no longer visible
4. Verify `#refund-result` is not yet visible
**Expected Results**:
- `#refund-spinner` visible with spinner animation and "Checking your refund eligibility…"
- `#check-refund-btn` hidden
- `#refund-result` not yet in DOM/visible
**Business Rule**: Status machine: idle → checking (business-rules.md §8)
**Suggested Layer**: E2E

---

### TC-508: Booking detail breadcrumb shows correct booking reference
**Category**: UI State
**Priority**: P2
**Preconditions**: User on a booking detail page
**Steps**:
1. Navigate to a booking detail via "View Details"
2. Inspect the breadcrumb navigation
**Expected Results**:
- Breadcrumb shows: "My Bookings / {bookingRef}"
- "My Bookings" is a clickable link to `/bookings`
- The booking reference in breadcrumb matches the one in the header badge
**Business Rule**: Breadcrumb in frontend/app/bookings/[id]/page.tsx:147-152
**Suggested Layer**: E2E

---

### TC-509: Bookings list pagination — page navigation works correctly
**Category**: UI State
**Priority**: P2
**Preconditions**: User has more than 10 bookings (requires FIFO-aware setup or direct DB insert)
**Steps**:
1. Navigate to `/bookings`
2. Verify pagination controls are visible
3. Click "Next" or page 2
4. Verify URL updates to `?page=2`
**Expected Results**:
- Pagination component is visible when total > 10
- Page 2 shows the next set of bookings
- URL query param `?page=2` is reflected
**Business Rule**: `limit: 10` in useBookings hook; pagination in frontend/app/bookings/page.tsx:99-105
**Suggested Layer**: E2E

---

### TC-510: Booking detail event date is formatted in Indian locale
**Category**: UI State
**Priority**: P3
**Preconditions**: User on booking detail page
**Steps**:
1. Note the `eventDate` raw value from the API
2. View the "Date" field in the Event Details section
**Expected Results**:
- Date displayed in format: "Wednesday, 12 March 2025" (en-IN weekday + day + month + year)
- Not an ISO string
**Business Rule**: `fmt_date` uses `toLocaleDateString('en-IN', ...)` in frontend/app/bookings/[id]/page.tsx:15
**Suggested Layer**: E2E

---

*Total scenarios: 42 | P0: 10 | P1: 18 | P2: 11 | P3: 3*
*Coverage: Happy Path (8), Business Rules (11), Security (6), Negative (6), Edge Cases (8), UI States (10)*
