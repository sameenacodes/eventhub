// End-to-end check of the four user journeys. Needs a freshly seeded database, the API on
// :4000, `npm run preview` in frontend/ on :4173, and Playwright installed.
const { chromium } = require('playwright');
const assert = require('assert');
const BASE = 'http://localhost:4173';
const SHOTS = require('path').join(__dirname, 'screenshots');
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (width = 1280) => {
    const page = await (await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 1, locale: 'en-IN', timezoneId: 'Asia/Kolkata' })).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    return page;
  };
  const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
  const login = async (page, email, password) => {
    await page.goto(`${BASE}/login`);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.getByRole('heading', { name: 'Upcoming events' }).waitFor();
  };

  // Journey 1: register, browse, book, see the booking
  const user = await newPage();
  await user.goto(`${BASE}/login`); await shot(user, '01-login');
  await user.goto(`${BASE}/register`);
  await user.getByLabel('Name').fill('Demo User');
  await user.getByLabel('Email').fill('demo@example.com');
  await user.getByLabel('Password').fill('DemoPass#123');
  await shot(user, '02-register');
  await user.getByRole('button', { name: 'Create account' }).click();
  await user.getByText('React India Summit').waitFor();
  await shot(user, '03-events');
  assert.equal(await user.getByRole('link', { name: 'Manage events' }).count(), 0);
  await user.goto(`${BASE}/admin`); await user.getByRole('heading', { name: 'Upcoming events' }).waitFor();
  await user.getByLabel('Event name').fill('react');
  await user.getByRole('button', { name: 'Search' }).click();
  await user.getByText('Indie Music Night').waitFor({ state: 'detached' });
  await user.getByText('React India Summit').click();
  await user.getByText('200 seat(s) available').waitFor();
  await user.getByLabel('Number of tickets').fill('2');
  await user.getByRole('button', { name: 'Book tickets' }).click();
  await user.getByText('Booking confirmed').waitFor();
  await user.getByText('198 seat(s) available').waitFor();
  await shot(user, '04-booking-confirmed');
  await user.getByRole('link', { name: 'View my bookings' }).click();
  await user.getByText('Confirmed', { exact: true }).waitFor();
  await shot(user, '05-my-bookings');
  console.log('Journey 1 passed');

  // Journey 2: log in again, cancel, seats restored
  await user.getByRole('button', { name: 'Log out' }).click();
  await login(user, 'demo@example.com', 'DemoPass#123');
  await user.getByRole('link', { name: 'My bookings' }).click();
  await user.getByRole('button', { name: 'Cancel booking' }).click();
  await shot(user, '06-cancel-confirmation');
  await user.getByRole('dialog').getByRole('button', { name: 'Cancel booking' }).click();
  await user.getByText('Cancelled', { exact: true }).waitFor();
  await user.goto(`${BASE}/events/1`);
  await user.getByText('200 seat(s) available').waitFor();
  console.log('Journey 2 passed');

  // Journey 3: admin creates, updates, adds seats, deletes
  const admin = await newPage();
  await login(admin, ADMIN_EMAIL, ADMIN_PASSWORD);
  await admin.getByRole('link', { name: 'Dashboard' }).click();
  await admin.getByText('Seats booked').waitFor(); await shot(admin, '07-admin-dashboard');
  await admin.getByRole('link', { name: 'Add event' }).click();
  await admin.getByLabel('Event name').fill('Journey Test Event');
  await admin.getByLabel('Event code').fill('E2E-1');
  await admin.getByLabel('Venue').fill('Test Hall');
  await admin.getByLabel('Date and time').fill('2027-03-01T18:00');
  await admin.getByLabel('Ticket price (₹)').fill('99');
  await admin.getByLabel('Total seats').fill('2');
  await admin.getByLabel('Description').fill('Created by the end-to-end check.');
  await shot(admin, '08-add-event');
  await admin.getByRole('button', { name: 'Create event' }).click();
  const row = admin.getByRole('listitem').filter({ hasText: 'E2E-1' });
  await row.waitFor();
  await row.getByRole('link', { name: 'Edit' }).click();
  await admin.getByLabel('Venue').fill('Updated Hall');
  await admin.getByRole('button', { name: 'Save changes' }).click();
  await row.getByText('Updated Hall').waitFor();
  await row.getByRole('button', { name: 'Add seats' }).click();
  await admin.getByLabel('Seats to add').fill('3');
  await admin.getByRole('dialog').getByRole('button', { name: 'Add seats' }).click();
  await row.getByText('5 of 5 seats available').waitFor();
  await shot(admin, '09-manage-events');
  await row.getByRole('button', { name: 'Delete' }).click();
  await admin.getByRole('dialog').getByRole('button', { name: 'Delete event' }).click();
  await row.waitFor({ state: 'detached' });
  console.log('Journey 3 passed');

  // Journey 4: two users race for the last 2 seats
  const api = async (path, body, token) => {
    const res = await fetch(`http://localhost:4000/api${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
    return { status: res.status, data: await res.json() };
  };
  const adminToken = (await api('/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).data.token;
  const created = await api('/events', { eventCode: 'RACE-1', name: 'Last Seats', description: 'Race', venue: 'Hall', category: 'Music', eventDate: '2027-04-01T12:00:00Z', ticketPrice: 10, totalSeats: 2 }, adminToken);
  const id = created.data.event.id;
  const tokens = [];
  for (const n of [1, 2]) {
    await api('/auth/register', { name: `Racer ${n}`, email: `racer${n}@example.com`, password: 'RacerPass#1' });
    tokens.push((await api('/auth/login', { email: `racer${n}@example.com`, password: 'RacerPass#1' })).data.token);
  }
  const results = await Promise.all(tokens.map((t) => api(`/events/${id}/book`, { tickets: 2 }, t)));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  await user.goto(`${BASE}/events/${id}`);
  await user.getByRole('button', { name: 'Sold out' }).waitFor();
  await shot(user, '10-sold-out');
  console.log('Journey 4 passed');

  const phone = await newPage(390);
  await login(phone, 'demo@example.com', 'DemoPass#123');
  await phone.getByText('React India Summit').waitFor();
  await shot(phone, '11-mobile-events');
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log('mobile horizontal overflow px:', overflow);
  console.log('page errors:', errors);
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
