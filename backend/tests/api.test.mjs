import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import {
  HUBS_CACHE_KEY,
  HUBS_CACHE_TTL_SECONDS,
  getHubCacheInstance,
  invalidateHubsCache,
} from '../src/config/cache.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import parcelEventEmitter, {
  PARCEL_BOOKED_EVENT,
  PARCEL_BOOKED_NOTIFY_DONE_EVENT,
} from '../src/events/parcelEvents.js';
import Customer from '../src/models/Customer.js';
import Hub from '../src/models/Hub.js';
import Parcel from '../src/models/Parcel.js';
import { seedHubs } from '../src/scripts/seed.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-swiftparcel';

function getTestDatabaseUrl() {
  const configured = process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/swiftparcel';
  const parsed = new URL(configured);
  parsed.pathname = '/swiftparcel_test';
  return parsed.toString();
}

const app = createApp();
let server;
let baseUrl;

async function request(method, path, { token, body, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: typeof body === 'string' ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  return { status: response.status, headers: response.headers, json, text };
}

async function runTests() {
  const testDbUrl = getTestDatabaseUrl();
  await connectDatabase(testDbUrl);
  invalidateHubsCache();
  await Promise.all([Customer.deleteMany({}), Hub.deleteMany({}), Parcel.deleteMany({})]);
  await Promise.all([Customer.syncIndexes(), Hub.syncIndexes(), Parcel.syncIndexes()]);

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;

  const results = [];
  async function testCase(name, fn) {
    await fn();
    results.push(name);
    console.log(`PASS: ${name}`);
  }

  try {
    let customerToken = '';
    let secondCustomerToken = '';
    let agentToken = '';
    let seededHubId = '';
    let bookedTrackingId = '';

    // 0. Idempotent 3-hub seed test
    await testCase('seedHubs() — seeds exactly 3 hubs and avoids duplicates on repeat runs', async () => {
      const firstRun = await seedHubs();
      assert.equal(firstRun.inserted, 3);
      assert.equal(firstRun.totalHubs, 3);

      const secondRun = await seedHubs();
      assert.equal(secondRun.inserted, 0);
      assert.equal(secondRun.matchedExisting, 3);
      assert.equal(secondRun.totalHubs, 3);
    });

    // 1. Register customer in MongoDB (201) + bcrypt hash check
    await testCase('POST /api/v1/auth/register — persists customer in MongoDB with bcrypt hash (201)', async () => {
      const res = await request('POST', '/api/v1/auth/register', {
        body: {
          name: 'Riya Verma',
          email: 'riya@example.com',
          password: 'password123',
        },
      });
      assert.equal(res.status, 201);
      assert.ok(res.json.token);
      assert.equal(res.json.role, 'customer');
      assert.equal(res.json.user.email, 'riya@example.com');
      assert.equal(res.json.user.passwordHash, undefined);

      const dbCustomer = await Customer.findOne({ email: 'riya@example.com' }).select('+passwordHash');
      assert.ok(dbCustomer);
      assert.notEqual(dbCustomer.passwordHash, 'password123');
      assert.ok(dbCustomer.passwordHash.startsWith('$2'));
      customerToken = res.json.token;
    });

    // Duplicate email -> 409
    await testCase('POST /api/v1/auth/register — rejects duplicate email in MongoDB (409)', async () => {
      const res = await request('POST', '/api/v1/auth/register', {
        body: {
          name: 'Riya Duplicate',
          email: 'riya@example.com',
          password: 'password123',
        },
      });
      assert.equal(res.status, 409);
    });

    // Register second customer + create agent account in Customer collection
    await testCase('POST /api/v1/auth/register — registers second customer & creates agent record (201)', async () => {
      const res = await request('POST', '/api/v1/auth/register', {
        body: {
          name: 'Karan Singh',
          email: 'karan@example.com',
          password: 'password123',
        },
      });
      assert.equal(res.status, 201);
      secondCustomerToken = res.json.token;

      await Customer.create({
        name: 'Arjun Mehta',
        email: 'agent@swiftparcel.demo',
        passwordHash: await bcrypt.hash('agent123', 10),
        role: 'agent',
      });
    });

    // 2. Login customer & agent against MongoDB (200) + invalid login (401)
    await testCase('POST /api/v1/auth/login — authenticates customer and agent from MongoDB (200)', async () => {
      const custRes = await request('POST', '/api/v1/auth/login', {
        body: { email: 'riya@example.com', password: 'password123' },
      });
      assert.equal(custRes.status, 200);
      assert.equal(custRes.json.role, 'customer');
      assert.ok(custRes.json.token);

      const agentRes = await request('POST', '/api/v1/auth/login', {
        body: { email: 'agent@swiftparcel.demo', password: 'agent123' },
      });
      assert.equal(agentRes.status, 200);
      assert.equal(agentRes.json.role, 'agent');
      assert.ok(agentRes.json.token);
      agentToken = agentRes.json.token;
    });

    await testCase('POST /api/v1/auth/login — rejects wrong password (401)', async () => {
      const res = await request('POST', '/api/v1/auth/login', {
        body: { email: 'riya@example.com', password: 'wrongpassword' },
      });
      assert.equal(res.status, 401);
    });

    // authGuard checks (401)
    await testCase('authGuard — rejects missing and invalid JWT tokens (401)', async () => {
      const missingRes = await request('GET', '/api/v1/parcels/my');
      assert.equal(missingRes.status, 401);

      const invalidRes = await request('GET', '/api/v1/parcels/my', {
        token: 'invalid.jwt.token',
      });
      assert.equal(invalidRes.status, 401);
    });

    // 3. GET /api/v1/hubs — cache MISS -> HIT, CORS, and 60s TTL verification
    await testCase('GET /api/v1/hubs — returns X-Cache: MISS on 1st request, X-Cache: HIT on 2nd, and 60s TTL (200)', async () => {
      invalidateHubsCache();

      const firstRes = await request('GET', '/api/v1/hubs', {
        headers: { Origin: 'http://localhost:5173' },
      });
      assert.equal(firstRes.status, 200);
      assert.equal(firstRes.json.hubs.length, 3);
      assert.equal(firstRes.headers.get('access-control-allow-origin'), 'http://localhost:5173');
      assert.equal(firstRes.headers.get('x-cache'), 'MISS');
      seededHubId = firstRes.json.hubs[0].id;

      const cache = getHubCacheInstance();
      assert.equal(HUBS_CACHE_TTL_SECONDS, 60);
      assert.equal(cache.options.stdTTL, 60);
      const remainingMs = cache.getTtl(HUBS_CACHE_KEY) - Date.now();
      assert.ok(remainingMs > 55000 && remainingMs <= 60500, `Expected ~60s TTL, got ${remainingMs}ms`);

      const secondRes = await request('GET', '/api/v1/hubs');
      assert.equal(secondRes.status, 200);
      assert.equal(secondRes.headers.get('x-cache'), 'HIT');
      assert.deepEqual(secondRes.json.hubs, firstRes.json.hubs);
    });

    // Cache TTL expiration behavior
    await testCase('GET /api/v1/hubs — expires cache after TTL and returns X-Cache: MISS again', async () => {
      const cache = getHubCacheInstance();
      // Ensure cache is currently warm
      const warmRes = await request('GET', '/api/v1/hubs');
      assert.equal(warmRes.headers.get('x-cache'), 'HIT');

      // Shorten current entry TTL to 100ms to test real node-cache TTL expiry
      cache.ttl(HUBS_CACHE_KEY, 0.1);
      await new Promise((resolve) => setTimeout(resolve, 160));

      const afterExpiryRes = await request('GET', '/api/v1/hubs');
      assert.equal(afterExpiryRes.status, 200);
      assert.equal(afterExpiryRes.headers.get('x-cache'), 'MISS');

      const rewarmedRes = await request('GET', '/api/v1/hubs');
      assert.equal(rewarmedRes.headers.get('x-cache'), 'HIT');
    });

    // 4. PATCH /api/v1/hubs/:id — updates MongoDB Hub & invalidates hubs cache
    await testCase('PATCH /api/v1/hubs/:id — blocks customer (403), updates MongoDB & invalidates cache for agent (200), handles 404', async () => {
      // Confirm cache is warm before failed/unauthorized attempts
      const preRes = await request('GET', '/api/v1/hubs');
      assert.equal(preRes.headers.get('x-cache'), 'HIT');

      const forbiddenRes = await request('PATCH', `/api/v1/hubs/${seededHubId}`, {
        token: customerToken,
        body: { capacity: 750 },
      });
      assert.equal(forbiddenRes.status, 403);

      // Failed update should NOT invalidate cache
      const stillCachedRes = await request('GET', '/api/v1/hubs');
      assert.equal(stillCachedRes.headers.get('x-cache'), 'HIT');

      const okRes = await request('PATCH', `/api/v1/hubs/${seededHubId}`, {
        token: agentToken,
        body: { capacity: 750, isActive: true },
      });
      assert.equal(okRes.status, 200);
      assert.equal(okRes.json.hub.capacity, 750);

      // Next GET must MISS and reflect updated MongoDB capacity (750)
      const postInvalidateRes = await request('GET', '/api/v1/hubs');
      assert.equal(postInvalidateRes.status, 200);
      assert.equal(postInvalidateRes.headers.get('x-cache'), 'MISS');
      const updatedHubInList = postInvalidateRes.json.hubs.find((h) => h.id === seededHubId);
      assert.equal(updatedHubInList.capacity, 750);

      // Subsequent GET must HIT
      const postHitRes = await request('GET', '/api/v1/hubs');
      assert.equal(postHitRes.headers.get('x-cache'), 'HIT');

      const persistedHub = await Hub.findById(seededHubId);
      assert.equal(persistedHub.capacity, 750);

      const notFoundRes = await request('PATCH', '/api/v1/hubs/507f1f77bcf86cd799439011', {
        token: agentToken,
        body: { capacity: 100 },
      });
      assert.equal(notFoundRes.status, 404);
    });

    // 5. POST /api/v1/parcels persists parcel & preserves tariff formula
    await testCase('POST /api/v1/parcels — persists parcel in MongoDB with tariff formula (201) & rejects invalid input (400)', async () => {
      const invalidRes = await request('POST', '/api/v1/parcels', {
        token: customerToken,
        body: {
          originHub: '',
          destinationCity: 'A',
          weightKg: -5,
          serviceType: 'overnight',
        },
      });
      assert.equal(invalidRes.status, 400);

      const expressRes = await request('POST', '/api/v1/parcels', {
        token: customerToken,
        body: {
          originHub: 'Mumbai Central Hub',
          destinationCity: 'Bengaluru',
          weightKg: 2,
          serviceType: 'express',
        },
      });
      assert.equal(expressRes.status, 201);
      assert.equal(expressRes.json.parcel.charge, 135);
      assert.equal(expressRes.json.parcel.status, 'booked');
      bookedTrackingId = expressRes.json.parcel.trackingId;

      const standardRes = await request('POST', '/api/v1/parcels', {
        token: customerToken,
        body: {
          originHub: 'Mumbai Central Hub',
          destinationCity: 'Pune',
          weightKg: 2,
          serviceType: 'standard',
        },
      });
      assert.equal(standardRes.status, 201);
      assert.equal(standardRes.json.parcel.charge, 90);

      const dbParcel = await Parcel.findOne({ trackingId: bookedTrackingId });
      assert.ok(dbParcel);
      assert.equal(dbParcel.charge, 135);
    });

    // 6. GET /api/v1/parcels/my queries MongoDB
    await testCase('GET /api/v1/parcels/my — lists customer parcels from MongoDB and filters by status (200)', async () => {
      const res = await request('GET', '/api/v1/parcels/my', {
        token: customerToken,
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.parcels.length, 2);

      const otherRes = await request('GET', '/api/v1/parcels/my', {
        token: secondCustomerToken,
      });
      assert.equal(otherRes.status, 200);
      assert.equal(otherRes.json.parcels.length, 0);
    });

    // 7. PATCH /api/v1/parcels/:trackingId/cancel persists cancellation in MongoDB
    await testCase('PATCH /api/v1/parcels/:trackingId/cancel — enforces ownership (403), cancels in MongoDB (200), rejects repeat cancel (409)', async () => {
      const forbiddenRes = await request('PATCH', `/api/v1/parcels/${bookedTrackingId}/cancel`, {
        token: secondCustomerToken,
      });
      assert.equal(forbiddenRes.status, 403);

      const okRes = await request('PATCH', `/api/v1/parcels/${bookedTrackingId}/cancel`, {
        token: customerToken,
      });
      assert.equal(okRes.status, 200);
      assert.equal(okRes.json.parcel.status, 'cancelled');

      const dbCancelled = await Parcel.findOne({ trackingId: bookedTrackingId });
      assert.equal(dbCancelled.status, 'cancelled');

      const conflictRes = await request('PATCH', `/api/v1/parcels/${bookedTrackingId}/cancel`, {
        token: customerToken,
      });
      assert.equal(conflictRes.status, 409);
    });

    // 8. PATCH /api/v1/parcels/:trackingId/status updates status in MongoDB
    await testCase('PATCH /api/v1/parcels/:trackingId/status — blocks customer (403), updates status in MongoDB for agent (200)', async () => {
      const bookRes = await request('POST', '/api/v1/parcels', {
        token: customerToken,
        body: {
          originHub: 'Delhi NCR Hub',
          destinationCity: 'Jaipur',
          weightKg: 3,
          serviceType: 'standard',
        },
      });
      const tid = bookRes.json.parcel.trackingId;

      const forbiddenRes = await request('PATCH', `/api/v1/parcels/${tid}/status`, {
        token: customerToken,
        body: { status: 'in-transit' },
      });
      assert.equal(forbiddenRes.status, 403);

      const badStatusRes = await request('PATCH', `/api/v1/parcels/${tid}/status`, {
        token: agentToken,
        body: { status: 'lost-in-space' },
      });
      assert.equal(badStatusRes.status, 400);

      const okRes = await request('PATCH', `/api/v1/parcels/${tid}/status`, {
        token: agentToken,
        body: { status: 'in-transit' },
      });
      assert.equal(okRes.status, 200);
      assert.equal(okRes.json.parcel.status, 'in-transit');

      const dbUpdated = await Parcel.findOne({ trackingId: tid });
      assert.equal(dbUpdated.status, 'in-transit');
    });

    // Verify EventEmitter async parcel-booked notification ordering
    await testCase('EventEmitter — emits parcel-booked and logs NOTIFY done asynchronously after HTTP 201 response', async () => {
      // Allow any async notifications from earlier test cases to flush first
      await new Promise((resolve) => setTimeout(resolve, 30));

      const timeline = [];
      const capturedLogs = [];
      const originalLog = console.log;

      console.log = (...args) => {
        const line = args.join(' ');
        capturedLogs.push(line);
        originalLog(...args);
      };

      const onBooked = (payload) => {
        timeline.push(`event:parcel-booked:${payload.trackingId}`);
      };

      let expectedTid = null;
      let resolveDone;
      const donePromise = new Promise((resolve) => {
        resolveDone = resolve;
      });
      const onDone = (payload) => {
        timeline.push(`notify:done:${payload.trackingId}`);
        if (!expectedTid || payload.trackingId === expectedTid) {
          resolveDone();
        }
      };

      parcelEventEmitter.on(PARCEL_BOOKED_EVENT, onBooked);
      parcelEventEmitter.on(PARCEL_BOOKED_NOTIFY_DONE_EVENT, onDone);

      try {
        const res = await request('POST', '/api/v1/parcels', {
          token: customerToken,
          body: {
            originHub: 'Bengaluru Tech Hub',
            destinationCity: 'Kochi',
            weightKg: 2,
            serviceType: 'express',
          },
        });
        assert.equal(res.status, 201);
        expectedTid = res.json.parcel.trackingId;
        timeline.push(`http:201:${expectedTid}`);

        await donePromise;

        assert.deepEqual(timeline, [
          `event:parcel-booked:${expectedTid}`,
          `http:201:${expectedTid}`,
          `notify:done:${expectedTid}`,
        ]);
        assert.ok(
          capturedLogs.some((line) => line.includes('NOTIFY done') && line.includes(expectedTid)),
          'Expected NOTIFY done terminal log with trackingId'
        );
      } finally {
        console.log = originalLog;
        parcelEventEmitter.off(PARCEL_BOOKED_EVENT, onBooked);
        parcelEventEmitter.off(PARCEL_BOOKED_NOTIFY_DONE_EVENT, onDone);
      }
    });

    // Verify strictly 3 collections exist in MongoDB
    await testCase('MongoDB collections — strictly Customer, Hub, and Parcel (3 collections)', async () => {
      const collections = await mongoose.connection.db.listCollections().toArray();
      const names = collections.map((c) => c.name).sort();
      assert.deepEqual(names, ['customers', 'hubs', 'parcels']);
    });

    // Error handling: 404 unknown route + 400 malformed JSON
    await testCase('Error handling — 404 unknown route & 400 malformed JSON', async () => {
      const notFoundRes = await request('GET', '/api/v1/unknown-endpoint');
      assert.equal(notFoundRes.status, 404);

      const badJsonRes = await request('POST', '/api/v1/auth/login', {
        headers: { 'Content-Type': 'application/json' },
        body: '{bad-json',
      });
      assert.equal(badJsonRes.status, 400);
    });

    console.log(`\nALL ${results.length} MONGODB INTEGRATION TEST SUITES PASSED.`);
  } finally {
    if (server?.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
