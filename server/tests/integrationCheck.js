require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';

const app = require('../app');
const connectDB = require('../config/db');
const { seedData } = require('../seed/seed');

let server;
let base;
let playerToken;
let player2Token;
let ownerToken;
let pendingOwnerToken;
let pendingOwnerId;
let adminToken;
let activeCourtId;
let createdCourtId;
let bookedSlotId;

const futureDate = (daysAhead = 5) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
};

const api = async (method, path, { token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, json };
};

test.before(async () => {
  // Run integration checks in an isolated test database so permanent Atlas data is never wiped.
  await connectDB({ dbName: 'courtmate_test' });
  await seedData({ reset: true });
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === 'courtmate_test') {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

test('1-4: Auth register, duplicate email 409, admin escalation blocked, wrong password 401', async () => {
  const reg = await api('POST', '/auth/register', {
    body: {
      name: 'New Player',
      email: 'newplayer@mail.com',
      password: 'Password123',
      phone: '9999999999',
      role: 'admin'
    }
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.json.data.user.role, 'player');
  assert.ok(reg.json.data.token);
  player2Token = reg.json.data.token;

  const dup = await api('POST', '/auth/register', {
    body: { name: 'Dup', email: 'newplayer@mail.com', password: 'Password123' }
  });
  assert.equal(dup.status, 409);

  const badPass = await api('POST', '/auth/login', {
    body: { email: 'player@courtmate.com', password: 'wrong' }
  });
  assert.equal(badPass.status, 401);

  const loginP = await api('POST', '/auth/login', {
    body: { email: 'player@courtmate.com', password: 'Password123' }
  });
  assert.equal(loginP.status, 200);
  playerToken = loginP.json.data.token;

  const loginO = await api('POST', '/auth/login', {
    body: { email: 'pending.owner@courtmate.com', password: 'Password123' }
  });
  assert.equal(loginO.status, 200);
  assert.equal(loginO.json.data.user.status, 'pending');
  pendingOwnerToken = loginO.json.data.token;
  pendingOwnerId = loginO.json.data.user._id;

  const loginA = await api('POST', '/auth/login', {
    body: { email: 'admin@courtmate.com', password: 'Password123' }
  });
  assert.equal(loginA.status, 200);
  adminToken = loginA.json.data.token;

  const me = await api('GET', '/auth/me', { token: playerToken });
  assert.equal(me.status, 200);
  assert.equal(me.json.data.email, 'player@courtmate.com');
});

test('5-8: Pending owner 403, admin approves owner -> 201 create court, role guard 403, no token 401', async () => {
  const noTok = await api('GET', '/profile');
  assert.equal(noTok.status, 401);

  const pendingAdd = await api('POST', '/owner/courts', {
    token: pendingOwnerToken,
    body: {
      name: 'Blocked Court',
      sport: 'Badminton',
      venueName: 'Pending Venue',
      address: '12 Road',
      city: 'Pune',
      pricePerHour: 500
    }
  });
  assert.equal(pendingAdd.status, 403);

  const playerOnOwner = await api('GET', '/owner/courts', { token: playerToken });
  assert.equal(playerOnOwner.status, 403);

  const approve = await api('PATCH', `/admin/users/${pendingOwnerId}/approve`, { token: adminToken });
  assert.equal(approve.status, 200);
  assert.equal(approve.json.data.status, 'active');

  const create = await api('POST', '/owner/courts', {
    token: pendingOwnerToken,
    body: {
      name: 'Approved Turf',
      sport: 'Football',
      venueName: 'Rohan Turf Arena',
      address: '55 FC Road',
      city: 'Pune',
      pricePerHour: 1000,
      openTime: '06:00',
      closeTime: '22:00',
      slotDuration: 60
    }
  });
  assert.equal(create.status, 201);
  createdCourtId = create.json.data._id;
});

test('9-14: Public search/cities/detail/slots, atomic double-booking 409, past 400, cancel+rebook, cross-owner 404', async () => {
  const cities = await api('GET', '/courts/cities');
  assert.equal(cities.status, 200);
  assert.ok(cities.json.data.includes('Bengaluru'));

  const search = await api('GET', '/courts?sport=Badminton&city=Bengaluru&maxPrice=700');
  assert.equal(search.status, 200);
  assert.ok(search.json.data.length >= 1);
  activeCourtId = search.json.data[0]._id;

  const detail = await api('GET', `/courts/${activeCourtId}`);
  assert.equal(detail.status, 200);

  const targetDate = futureDate(7);
  const slotsRes = await api('GET', `/courts/${activeCourtId}/slots?date=${targetDate}`);
  assert.equal(slotsRes.status, 200);
  assert.ok(slotsRes.json.data.slots.length > 0);

  // Concurrent race test: two players hit the exact same slot simultaneously.
  const [b1, b2] = await Promise.all([
    api('POST', '/bookings', {
      token: playerToken,
      body: { courtId: activeCourtId, date: targetDate, startTime: '18:00' }
    }),
    api('POST', '/bookings', {
      token: player2Token,
      body: { courtId: activeCourtId, date: targetDate, startTime: '18:00' }
    })
  ]);
  const statuses = [b1.status, b2.status].sort();
  assert.deepEqual(statuses, [201, 409]);

  const winner = b1.status === 201 ? b1 : b2;
  const winnerToken = b1.status === 201 ? playerToken : player2Token;
  bookedSlotId = winner.json.data._id;

  const pastBook = await api('POST', '/bookings', {
    token: playerToken,
    body: { courtId: activeCourtId, date: '2020-01-01', startTime: '10:00' }
  });
  assert.equal(pastBook.status, 400);

  const cancel = await api('PATCH', `/bookings/${bookedSlotId}/cancel`, { token: winnerToken });
  assert.equal(cancel.status, 200);
  assert.equal(cancel.json.data.status, 'cancelled');

  // Rebook the exact same cancelled slot should succeed (partial unique index).
  const rebook = await api('POST', '/bookings', {
    token: player2Token,
    body: { courtId: activeCourtId, date: targetDate, startTime: '18:00' }
  });
  assert.equal(rebook.status, 201);

  const loginActiveOwner = await api('POST', '/auth/login', {
    body: { email: 'owner@courtmate.com', password: 'Password123' }
  });
  ownerToken = loginActiveOwner.json.data.token;

  const crossEdit = await api('PUT', `/owner/courts/${createdCourtId}`, {
    token: ownerToken,
    body: { pricePerHour: 999 }
  });
  assert.equal(crossEdit.status, 404);
});

test('15-16 + remaining endpoints: Profile, Owner CRUD/bookings, Admin users/block/toggle/stats', async () => {
  const prof = await api('PUT', '/profile', {
    token: playerToken,
    body: { name: 'Rahul Updated', phone: '9000000000', role: 'admin' }
  });
  assert.equal(prof.status, 200);
  assert.equal(prof.json.data.name, 'Rahul Updated');
  assert.equal(prof.json.data.role, 'player');

  const getProf = await api('GET', '/profile', { token: playerToken });
  assert.equal(getProf.status, 200);

  const myB = await api('GET', '/bookings/my', { token: player2Token });
  assert.equal(myB.status, 200);
  assert.ok(myB.json.data.length >= 1);

  const ownerCourts = await api('GET', '/owner/courts', { token: pendingOwnerToken });
  assert.equal(ownerCourts.status, 200);

  const ownerEdit = await api('PUT', `/owner/courts/${createdCourtId}`, {
    token: pendingOwnerToken,
    body: { pricePerHour: 1150 }
  });
  assert.equal(ownerEdit.status, 200);
  assert.equal(ownerEdit.json.data.pricePerHour, 1150);

  const ownerBookings = await api('GET', '/owner/bookings', { token: ownerToken });
  assert.equal(ownerBookings.status, 200);

  const adminUsers = await api('GET', '/admin/users?role=owner', { token: adminToken });
  assert.equal(adminUsers.status, 200);

  const adminCourts = await api('GET', '/admin/courts', { token: adminToken });
  assert.equal(adminCourts.status, 200);

  const toggle = await api('PATCH', `/admin/courts/${createdCourtId}/toggle`, { token: adminToken });
  assert.equal(toggle.status, 200);
  assert.equal(toggle.json.data.isActive, false);

  const del = await api('DELETE', `/owner/courts/${createdCourtId}`, { token: pendingOwnerToken });
  assert.equal(del.status, 200);

  const block = await api('PATCH', `/admin/users/${pendingOwnerId}/block`, { token: adminToken });
  assert.equal(block.status, 200);
  assert.equal(block.json.data.status, 'blocked');

  const blockedLogin = await api('POST', '/auth/login', {
    body: { email: 'pending.owner@courtmate.com', password: 'Password123' }
  });
  assert.equal(blockedLogin.status, 403);

  const blockedJwtCall = await api('GET', '/owner/courts', { token: pendingOwnerToken });
  assert.equal(blockedJwtCall.status, 403);

  const stats = await api('GET', '/admin/stats', { token: adminToken });
  assert.equal(stats.status, 200);
  assert.ok(stats.json.data.players >= 3);
  assert.ok(stats.json.data.courts >= 8);
});
