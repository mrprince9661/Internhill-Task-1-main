import app from '../src/index.js';
import http from 'http';
import assert from 'assert';

let server;
const PORT = 5099;
const BASE_URL = `http://localhost:${PORT}`;

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

async function runTests() {
  console.log('🧪 Starting Full-Stack Auth Server Tests...\n');
  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    return (async () => {
      try {
        await fn();
        console.log(`  ✅ PASS: ${name}`);
        passed++;
      } catch (err) {
        console.error(`  ❌ FAIL: ${name}`);
        console.error(`     Error: ${err.message}`);
        failed++;
      }
    })();
  }

  // Start test server
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));

  let adminToken = '';
  let userToken = '';
  let userRefreshToken = '';
  const testEmail = `test_${Date.now()}@example.com`;

  // Test 1: Health check
  await test('GET /api/health should return 200 and healthy status', async () => {
    const res = await request('/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.status, 'healthy');
  });

  // Test 2: Admin Login
  await test('POST /api/auth/login with valid admin credentials', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@authvault.io', password: 'Admin@12345' }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.user.role, 'admin');
    assert.ok(res.data.accessToken);
    assert.ok(res.data.refreshToken);
    adminToken = res.data.accessToken;
  });

  // Test 3: Failed Login (Wrong password)
  await test('POST /api/auth/login with invalid password should return 401', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@authvault.io', password: 'WrongPassword!' }
    });
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.data.success, false);
  });

  // Test 4: Registration
  await test('POST /api/auth/register with valid payload', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Runner User',
        email: testEmail,
        password: 'Password@123',
        bio: 'Automated test account'
      }
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.user.email, testEmail);
    assert.ok(res.data.accessToken);
    userToken = res.data.accessToken;
    userRefreshToken = res.data.refreshToken;
  });

  // Test 5: Registration Duplicate Email
  await test('POST /api/auth/register with duplicate email should return 409', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate User',
        email: testEmail,
        password: 'Password@123'
      }
    });
    assert.strictEqual(res.status, 409);
    assert.strictEqual(res.data.success, false);
  });

  // Test 6: Protected /api/auth/me with valid token
  await test('GET /api/auth/me with Bearer token should return profile', async () => {
    const res = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.user.email, testEmail);
    assert.ok(res.data.tokenPayload);
  });

  // Test 7: Protected /api/auth/me without token
  await test('GET /api/auth/me without token should return 401', async () => {
    const res = await request('/api/auth/me');
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.data.success, false);
  });

  // Test 8: Refresh Token exchange
  await test('POST /api/auth/refresh with valid refreshToken gives new accessToken', async () => {
    const res = await request('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken: userRefreshToken }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.accessToken);
    userToken = res.data.accessToken; // update token
  });

  // Test 9: Admin route /api/admin/stats with Admin Token -> 200
  await test('GET /api/admin/stats with admin token should succeed', async () => {
    const res = await request('/api/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.stats.totalUsers >= 2);
  });

  // Test 10: Admin route /api/admin/stats with Regular User Token -> 403 Forbidden
  await test('GET /api/admin/stats with standard user token should return 403 Forbidden', async () => {
    const res = await request('/api/admin/stats', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.data.success, false);
  });

  // Test 11: Update Profile
  await test('PUT /api/user/profile should update user details', async () => {
    const res = await request('/api/user/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userToken}` },
      body: { name: 'Updated Test User', bio: 'Updated bio text' }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.user.name, 'Updated Test User');
    assert.strictEqual(res.data.user.bio, 'Updated bio text');
  });

  // Test 12: Change Password
  await test('PUT /api/user/change-password changes password', async () => {
    const res = await request('/api/user/change-password', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userToken}` },
      body: { currentPassword: 'Password@123', newPassword: 'NewPassword@456' }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
  });

  // Test 13: Logout
  await test('POST /api/auth/logout should revoke token', async () => {
    const res = await request('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: { refreshToken: userRefreshToken }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
  });

  // Close server
  server.close();

  console.log(`\n========================================`);
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
