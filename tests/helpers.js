import { expect } from '@playwright/test';

export const BASE_URL      = 'https://eventhub.rahulshettyacademy.com';
export const USER_EMAIL    = 'rahulshetty1@gmail.com';
export const USER_PASSWORD = 'Magiclife1!';

export async function login(page) {
  await page.goto(`${BASE_URL}/login`);
  await page.getByPlaceholder('you@email.com').fill(USER_EMAIL);
  await page.getByLabel('Password').fill(USER_PASSWORD);
  await page.locator('#login-btn').click();
  await expect(page.getByRole('link', { name: /Browse Events/i }).first()).toBeVisible();
}

/**
 * Books the first available event. Returns { bookingRef, eventTitle }.
 * Precondition: user must be logged in.
 * Leaves the browser on the booking confirmation card (/events/:id).
 */
export async function bookEvent(page) {
  await page.goto(`${BASE_URL}/events`);

  const firstAvailable = page.getByTestId('event-card').filter({
    has: page.getByTestId('book-now-btn'),
  }).first();
  await expect(firstAvailable).toBeVisible();

  // Fix (review #suggestion): role heading instead of raw h3 tag
  const eventTitle = (await firstAvailable.getByRole('heading', { level: 3 }).textContent())?.trim() ?? '';
  console.log(`Booking event: "${eventTitle}"`);

  await firstAvailable.getByTestId('book-now-btn').click();
  await expect(page).toHaveURL(/\/events\/\d+/);

  await page.getByLabel('Full Name').fill('Test User');
  await page.locator('#customer-email').fill('testuser@example.com');
  await page.getByPlaceholder('+91 98765 43210').fill('9876543210');
  // Fix #3: Priority-4 ID selector instead of Priority-5 CSS class
  await page.locator('#confirm-booking').click();

  // data-testid="booking-ref" added to source (Fix #7); use CSS class until deployed to production
  const refEl = page.locator('.booking-ref').first();
  await expect(refEl).toBeVisible();
  const bookingRef = (await refEl.textContent())?.trim() ?? '';
  console.log(`Booking confirmed. Ref: ${bookingRef}`);

  return { bookingRef, eventTitle };
}

/**
 * Removes all bookings. Safe to call when the list is already empty.
 * Uses the native browser confirm dialog (window.confirm).
 */
export async function clearBookings(page) {
  await page.goto(`${BASE_URL}/bookings`);

  // Fix #2: wait for page to settle into one of the two stable states,
  // then count cards directly — avoids false-empty from stale text
  const emptyState = page.getByText('No bookings yet');
  const firstCard  = page.getByTestId('booking-card').first();
  await expect(emptyState.or(firstCard)).toBeVisible();

  if (await emptyState.isVisible()) return;

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: /clear all bookings/i }).click();
  await expect(emptyState).toBeVisible();
  expect(await page.getByTestId('booking-card').count()).toBe(0);
}
