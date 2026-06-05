import { test, expect } from '@playwright/test';
import { login, bookEvent, clearBookings, BASE_URL } from './helpers.js';

test.describe('Booking Flow — P0 E2E', () => {

  // TC-001 ───────────────────────────────────────────────────────────────────
  test('TC-001: bookings list shows card with booking ref, event title, and confirmed status', async ({ page }) => {
    // -- Step 1: Login and ensure a clean slate --
    await login(page);
    await clearBookings(page);

    // -- Step 2: Create one booking --
    const { bookingRef, eventTitle } = await bookEvent(page);

    // -- Step 3: Navigate to the bookings list --
    await page.goto(`${BASE_URL}/bookings`);

    // -- Step 4: Find the card for the new booking --
    const card = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await expect(card).toBeVisible();

    // -- Step 5: Assert card displays the three required pieces of information --
    await expect(card).toContainText(bookingRef);
    await expect(card).toContainText(eventTitle);
    await expect(card).toContainText('confirmed');

    // -- Step 6: Assert the "View Details" navigation link is present --
    await expect(card.getByRole('link', { name: 'View Details' })).toBeVisible();

    console.log(`TC-001 passed — card found for booking ${bookingRef} (event: "${eventTitle}")`);
  });

  // TC-002 ───────────────────────────────────────────────────────────────────
  test('TC-002: booking detail page renders all five sections with correct content', async ({ page }) => {
    // -- Step 1: Login and create one booking --
    await login(page);
    await clearBookings(page);
    const { bookingRef, eventTitle } = await bookEvent(page);

    // -- Step 2: Open the detail page via "View Details" --
    await page.goto(`${BASE_URL}/bookings`);
    const card = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await card.getByRole('link', { name: 'View Details' }).click();
    await expect(page).toHaveURL(/\/bookings\/\d+/);

    // -- Step 3: Verify booking ref in breadcrumb and header badge --
    await expect(page.getByRole('navigation').getByText(bookingRef)).toBeVisible();
    await expect(page.locator('span.font-mono.font-bold').first()).toContainText(bookingRef);

    // -- Step 4: Verify event title is the page heading --
    await expect(page.locator('h1')).toContainText(eventTitle);

    // -- Step 5: Assert all five detail sections are present --
    await expect(page.getByText('Event Details')).toBeVisible();
    await expect(page.getByText('Customer Details')).toBeVisible();
    await expect(page.getByText('Payment Summary')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Refund' })).toBeVisible();
    await expect(page.getByText('Booking Information')).toBeVisible();

    // -- Step 6: Assert customer data shows what was entered at booking time --
    await expect(page.getByText('Test User')).toBeVisible();
    await expect(page.getByText('Total Paid')).toBeVisible();

    // -- Step 7: Assert action controls are present --
    await expect(page.getByRole('button', { name: 'Cancel Booking' })).toBeVisible();
    await expect(page.locator('#check-refund-btn')).toBeVisible();

    console.log(`TC-002 passed — all sections verified on detail page for ${bookingRef}`);
  });

  // TC-003 ───────────────────────────────────────────────────────────────────
  test('TC-003: cancel booking from detail page — shows success toast and redirects to bookings list', async ({ page }) => {
    // -- Step 1: Login and create one booking --
    await login(page);
    await clearBookings(page);
    const { bookingRef } = await bookEvent(page);

    // -- Step 2: Open the detail page via "View Details" --
    await page.goto(`${BASE_URL}/bookings`);
    const card = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await card.getByRole('link', { name: 'View Details' }).click();
    await expect(page).toHaveURL(/\/bookings\/\d+/);

    // -- Step 3: Click "Cancel Booking" on the detail page --
    await page.getByRole('button', { name: 'Cancel Booking' }).click();

    // -- Step 4: Verify the React confirmation dialog appears --
    await expect(page.getByText('Cancel this booking?')).toBeVisible();
    const escaped = bookingRef.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await expect(page.locator('p', { hasText: new RegExp(`Cancelling ${escaped}`) })).toBeVisible();
    await expect(page.locator('#confirm-dialog-yes')).toBeVisible();

    // -- Step 5: Confirm the cancellation --
    await page.locator('#confirm-dialog-yes').click();

    // -- Step 6: Assert redirect to /bookings list --
    await expect(page).toHaveURL(`${BASE_URL}/bookings`);

    // -- Step 7: Assert success toast is visible --
    await expect(page.getByText('Booking cancelled successfully')).toBeVisible();

    // -- Step 8: Assert the cancelled booking is no longer in the list --
    // Use specific card check rather than empty-state text — robust when other tests
    // run in parallel on the same account and create bookings concurrently
    await expect(page.getByTestId('booking-card').filter({ hasText: bookingRef })).not.toBeVisible();

    console.log(`TC-003 passed — booking ${bookingRef} cancelled and removed from list`);
  });

});
