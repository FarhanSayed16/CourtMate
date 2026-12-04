const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const dns = require('dns');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit_secret';

const app = require('../app');
const {
  validTime,
  validDate,
  validateHours,
  generateSlots,
  isPast,
  escapeRegex
} = require('../utils/slots');
const errorHandler = require('../middleware/errorHandler');
const { authorize, approvedOwner } = require('../middleware/auth');
const ownerController = require('../controllers/ownerController');
const bookingController = require('../controllers/bookingController');

const mockRes = () => {
  const out = { statusCode: 200, body: null };
  out.status = (code) => {
    out.statusCode = code;
    return out;
  };
  out.json = (payload) => {
    out.body = payload;
    return out;
  };
  return out;
};

test('validTime and validDate reject malformed and impossible calendar values', () => {
  assert.equal(validTime('06:00'), true);
  assert.equal(validTime('23:59'), true);
  assert.equal(validTime('24:00'), false);
  assert.equal(validTime('6:00'), false);

  assert.equal(validDate('2026-12-10'), true);
  assert.equal(validDate('2024-02-29'), true);
  assert.equal(validDate('2026-02-29'), false);
  assert.equal(validDate('2026-13-01'), false);
  assert.equal(validDate('10-12-2026'), false);
});

test('validateHours enforces closeTime > openTime and minimum slot fit', () => {
  assert.equal(validateHours('06:00', '22:00', 60), null);
  assert.ok(validateHours('22:00', '06:00', 60));
  assert.ok(validateHours('10:00', '10:30', 60));
  assert.ok(validateHours('06:00', '22:00', 45));
});

test('generateSlots produces non-overlapping windows inside open/close bounds', () => {
  const slots = generateSlots('06:00', '08:30', 60);
  assert.deepEqual(slots, [
    { startTime: '06:00', endTime: '07:00' },
    { startTime: '07:00', endTime: '08:00' }
  ]);
  assert.deepEqual(generateSlots('22:00', '06:00', 60), []);
});

test('isPast distinguishes past and future timestamps', () => {
  assert.equal(isPast('2020-01-01', '10:00'), true);
  assert.equal(isPast('2099-12-31', '18:00'), false);
});

test('escapeRegex neutralizes regex metacharacters', () => {
  const rx = new RegExp(escapeRegex('Arena (Pro)+ [1].*'));
  assert.equal(rx.test('Arena (Pro)+ [1].*'), true);
  assert.equal(rx.test('Arena Pro 1xyz'), false);
});

test('authorize and approvedOwner enforce role and approval gates', () => {
  let nextCalled = false;
  const res1 = mockRes();
  authorize('owner')({ user: { role: 'player' } }, res1, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res1.statusCode, 403);

  const res2 = mockRes();
  approvedOwner({ user: { role: 'owner', status: 'pending' } }, res2, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res2.statusCode, 403);

  let okNext = false;
  approvedOwner({ user: { role: 'owner', status: 'active' } }, mockRes(), () => {
    okNext = true;
  });
  assert.equal(okNext, true);
});

test('errorHandler translates Mongoose and duplicate-key errors cleanly', () => {
  const dupRes = mockRes();
  errorHandler({ code: 11000 }, {}, dupRes, () => {});
  assert.equal(dupRes.statusCode, 409);

  const castRes = mockRes();
  errorHandler({ name: 'CastError' }, {}, castRes, () => {});
  assert.equal(castRes.statusCode, 400);
  assert.equal(castRes.body.message, 'Invalid ID');

  const valRes = mockRes();
  errorHandler({ name: 'ValidationError', errors: { name: { message: 'Name required' } } }, {}, valRes, () => {});
  assert.equal(valRes.statusCode, 400);
  assert.match(valRes.body.message, /Name required/);
});

test('controllers reject invalid hours and invalid booking inputs before DB write', async () => {
  const ownerRes = mockRes();
  await ownerController.createCourt(
    { body: { openTime: '22:00', closeTime: '06:00' }, user: { _id: 'o1' } },
    ownerRes,
    () => {}
  );
  assert.equal(ownerRes.statusCode, 400);

  const bookRes = mockRes();
  await bookingController.createBooking(
    { body: { courtId: 'c1', date: '2026-02-31', startTime: '18:00' }, user: { _id: 'p1' } },
    bookRes,
    () => {}
  );
  assert.equal(bookRes.statusCode, 400);
});

test('frontend index.html scripts and app.js views all exist on disk', () => {
  const clientDir = path.join(__dirname, '..', '..', 'client');
  const indexHtml = fs.readFileSync(path.join(clientDir, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(clientDir, 'js', 'app.js'), 'utf8');

  const localRefs = [...indexHtml.matchAll(/(?:src|href)="(js\/[^"]+|css\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(localRefs.length >= 17);
  for (const rel of localRefs) {
    assert.equal(fs.existsSync(path.join(clientDir, rel)), true, `Missing asset: ${rel}`);
  }

  const views = [...appJs.matchAll(/templateUrl:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.equal(views.length, 12);
  for (const rel of views) {
    assert.equal(fs.existsSync(path.join(clientDir, rel)), true, `Missing view: ${rel}`);
  }
});

test('Express HTTP layer serves static client, enforces 401/400, and returns JSON 404 for unknown /api/*', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const homeRes = await fetch(`${base}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /CourtMate/);

    const cssRes = await fetch(`${base}/css/style.css`);
    assert.equal(cssRes.status, 200);

    const api404 = await fetch(`${base}/api/does-not-exist`);
    assert.equal(api404.status, 404);
    assert.deepEqual(await api404.json(), { success: false, message: 'API endpoint not found' });

    for (const [method, url] of [
      ['GET', '/api/auth/me'],
      ['GET', '/api/profile'],
      ['POST', '/api/bookings'],
      ['GET', '/api/owner/courts'],
      ['GET', '/api/admin/stats']
    ]) {
      const r = await fetch(`${base}${url}`, { method });
      assert.equal(r.status, 401, `Expected 401 for ${method} ${url}`);
    }

    const badJson = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"email":'
    });
    assert.equal(badJson.status, 400);

    const badReg = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test', email: 'test@mail.com', password: '123' })
    });
    assert.equal(badReg.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('JWT signing/verifying round-trips cleanly', () => {
  const token = jwt.sign({ id: 'abc123' }, process.env.JWT_SECRET, { expiresIn: '7d' });
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(decoded.id, 'abc123');
});

test('connectDB falls back to public DNS and DoH conversion on SRV lookup failure', async () => {
  const connectDB = require('../config/db');
  const origConnect = mongoose.connect;
  const origSetServers = dns.setServers;
  const origUri = process.env.MONGO_URI;
  let calls = 0;
  let switchedTo = null;

  process.env.MONGO_URI = 'mongodb+srv://user:pass@cluster.example.mongodb.net/courtmate';
  dns.setServers = (servers) => { switchedTo = servers; };
  mongoose.connect = async () => {
    calls += 1;
    if (calls === 1) throw new Error('querySrv ECONNREFUSED _mongodb._tcp.cluster.example.mongodb.net');
    return { connection: { host: 'mock-shard.mongodb.net', name: 'courtmate' } };
  };

  try {
    await connectDB();
    assert.equal(calls, 2);
    assert.deepEqual(switchedTo, ['8.8.8.8', '1.1.1.1', '9.9.9.9']);

    const direct = await connectDB.srvToDirectUri(
      'mongodb+srv://u:p%401@cluster.example.mongodb.net/courtmate?retryWrites=true',
      async (_name, type) => (
        type === 'SRV'
          ? [{ data: '0 0 27017 shard-00.example.mongodb.net.' }, { data: '0 0 27017 shard-01.example.mongodb.net.' }]
          : [{ data: '"authSource=admin&replicaSet=atlas-rs0"' }]
      )
    );
    assert.equal(
      direct,
      'mongodb://u:p%401@shard-00.example.mongodb.net:27017,shard-01.example.mongodb.net:27017/courtmate?retryWrites=true&authSource=admin&replicaSet=atlas-rs0&tls=true'
    );
  } finally {
    mongoose.connect = origConnect;
    dns.setServers = origSetServers;
    process.env.MONGO_URI = origUri;
  }
});
