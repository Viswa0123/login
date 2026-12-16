import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration_test_secret_key_that_is_secure_and_long';
process.env.CLIENT_URL = 'http://localhost:5173';

const { default: connectDB } = await import('../config/db.js');
const { createApp } = await import('../server.js');
const { default: User } = await import('../models/User.js');

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/authentication_test_db';

describe('Authentication API Integration Tests', () => {
  let app;

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await User.deleteMany({});
    app = createApp({ maxLoginAttempts: 20 });
  });

  after(async () => {
    await User.deleteMany({});
    if (mongoose.connection.db) {
      await mongoose.connection.db.dropDatabase();
    }
    await mongoose.disconnect();
  });

  it('GET /api/health reports connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('POST /api/auth/register validates required fields and password strength', async () => {
    const weakRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'weak',
    });
    assert.equal(weakRes.status, 400);
    assert.equal(weakRes.body.success, false);

    const mismatchRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'StrongPassword!1',
      confirmPassword: 'DifferentPassword!1',
    });
    assert.equal(mismatchRes.status, 400);

    const badPhoneRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      phone: 'abc',
      password: 'StrongPassword!1',
    });
    assert.equal(badPhoneRes.status, 400);
  });

  it('POST /api/auth/register creates user with hashed password and prevents duplicates', async () => {
    const payload = {
      name: 'Alice Johnson',
      email: 'Alice.Johnson@example.com',
      phone: '+1 (555) 234-5678',
      password: 'StrongPassword!1',
      confirmPassword: 'StrongPassword!1',
      acceptTerms: true,
    };

    const res = await request(app).post('/api/auth/register').send(payload);
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.email, 'alice.johnson@example.com');
    assert.equal(res.body.user.name, 'Alice Johnson');
    assert.equal(res.body.user.password, undefined);

    const savedUser = await User.findOne({ email: 'alice.johnson@example.com' }).select('+password');
    assert.ok(savedUser);
    assert.notEqual(savedUser.password, payload.password);
    assert.match(savedUser.password, /^\$2[aby]\$/);

    const duplicateRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'alice.johnson@example.com',
      password: 'StrongPassword!1',
    });
    assert.equal(duplicateRes.status, 409);
  });

  it('POST /api/auth/login returns generic errors for bad email or password', async () => {
    const unknownEmailRes = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'StrongPassword!1',
    });
    assert.equal(unknownEmailRes.status, 401);
    assert.equal(unknownEmailRes.body.message, 'Invalid email or password');

    const wrongPasswordRes = await request(app).post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'WrongPassword!1',
    });
    assert.equal(wrongPasswordRes.status, 401);
    assert.equal(wrongPasswordRes.body.message, 'Invalid email or password');
  });

  it('POST /api/auth/login sets HTTP-only cookie, GET /api/auth/me works, and logout clears session', async () => {
    const agent = request.agent(app);

    const unauthMe = await agent.get('/api/auth/me');
    assert.equal(unauthMe.status, 401);

    const sessionLogin = await agent.post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'StrongPassword!1',
      rememberMe: false,
    });
    assert.equal(sessionLogin.status, 200);
    assert.equal(sessionLogin.body.user.password, undefined);

    const sessionCookies = sessionLogin.headers['set-cookie'] || [];
    const sessionAuthCookie = sessionCookies.find((c) => c.startsWith('sentinel_auth_token='));
    assert.ok(sessionAuthCookie);
    assert.match(sessionAuthCookie, /HttpOnly/i);
    assert.doesNotMatch(sessionAuthCookie, /Max-Age=/i);

    const meRes = await agent.get('/api/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'alice.johnson@example.com');
    assert.equal(meRes.body.user.password, undefined);

    const logoutRes = await agent.post('/api/auth/logout');
    assert.equal(logoutRes.status, 200);

    const afterLogoutMe = await agent.get('/api/auth/me');
    assert.equal(afterLogoutMe.status, 401);

    const rememberLogin = await agent.post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'StrongPassword!1',
      rememberMe: true,
    });
    assert.equal(rememberLogin.status, 200);
    const rememberCookies = rememberLogin.headers['set-cookie'] || [];
    const rememberCookie = rememberCookies.find((c) => c.startsWith('sentinel_auth_token='));
    assert.ok(rememberCookie);
    assert.match(rememberCookie, /Max-Age=/i);
  });

  it('Rejects tampered JWT cookie on GET /api/auth/me', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['sentinel_auth_token=tampered.jwt.token']);
    assert.equal(res.status, 401);
  });

  it('Enforces CORS allowlist for configured CLIENT_URL', async () => {
    const allowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(allowedRes.headers['access-control-allow-credentials'], 'true');

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    assert.equal(blockedRes.status, 403);
  });

  it('Enforces login rate limiting after repeated requests', async () => {
    const strictApp = createApp({ maxLoginAttempts: 3 });

    for (let i = 0; i < 3; i += 1) {
      const attempt = await request(strictApp).post('/api/auth/login').send({
        email: 'alice.johnson@example.com',
        password: 'WrongPassword!1',
      });
      assert.equal(attempt.status, 401);
    }

    const blockedAttempt = await request(strictApp).post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'WrongPassword!1',
    });
    assert.equal(blockedAttempt.status, 429);
  });

  it('Supports forgot-password and token-based password reset securely', async () => {
    const unknownRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'missing@example.com',
    });
    assert.equal(unknownRes.status, 200);

    const knownRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'alice.johnson@example.com',
    });
    assert.equal(knownRes.status, 200);
    assert.equal(knownRes.body.token, undefined);

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    await User.updateOne(
      { email: 'alice.johnson@example.com' },
      {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: new Date(Date.now() + 10 * 60 * 1000),
      }
    );

    const invalidTokenRes = await request(app)
      .post(`/api/auth/reset-password/${'0'.repeat(64)}`)
      .send({ password: 'NewStrongPassword!2', confirmPassword: 'NewStrongPassword!2' });
    assert.equal(invalidTokenRes.status, 400);

    const resetRes = await request(app)
      .post(`/api/auth/reset-password/${rawToken}`)
      .send({ password: 'NewStrongPassword!2', confirmPassword: 'NewStrongPassword!2' });
    assert.equal(resetRes.status, 200);

    const oldPassLogin = await request(app).post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'StrongPassword!1',
    });
    assert.equal(oldPassLogin.status, 401);

    const newPassLogin = await request(app).post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'NewStrongPassword!2',
    });
    assert.equal(newPassLogin.status, 200);
  });
});
