import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { createApp } from '../index.js';

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce';
const testEmail = `auth-test-${randomUUID()}@example.com`;
let httpServer;

test('signup and login work directly without email verification', async () => {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });

  httpServer = await new Promise((resolve) => {
    const server = createApp().listen(0, () => resolve(server));
  });
  const baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
  const post = async (path, payload) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({}));
    return { status: response.status, body };
  };

  try {
    assert.equal((await post('/send-otp', { email: testEmail })).status, 404);
    assert.equal((await post('/verify-otp', { email: testEmail, enteredOtp: '123456' })).status, 404);

    const signup = await post('/signup', {
      name: 'Test User',
      email: testEmail,
      password: 'test-password-123',
      role: 'admin',
    });
    assert.equal(signup.status, 201);
    assert.equal(signup.body.user.email, testEmail);
    assert.equal(signup.body.user.role, 'customer');
    assert.equal('password' in signup.body.user, false);

    const storedUser = await User.findOne({ email: testEmail }).select('+password');
    assert.ok(storedUser);
    assert.notEqual(storedUser.password, 'test-password-123');
    assert.equal(await bcrypt.compare('test-password-123', storedUser.password), true);

    const duplicateSignup = await post('/signup', {
      name: 'Test User',
      email: testEmail,
      password: 'test-password-123',
    });
    assert.equal(duplicateSignup.status, 409);

    const badLogin = await post('/login', {
      email: testEmail,
      password: 'wrong-password-123',
    });
    assert.equal(badLogin.status, 401);

    const login = await post('/login', {
      email: testEmail,
      password: 'test-password-123',
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.email, testEmail);
    assert.equal(jwt.verify(login.body.token, process.env.JWT_SECRET).email, testEmail);

    const adminOnlyResponse = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${login.body.token}`,
      },
      body: JSON.stringify({
        name: 'Unauthorized Product',
        description: 'Should not be created',
        price: 10,
        category: 'Test',
        stock: 1,
        imageUrl: 'https://example.com/product.jpg',
      }),
    });
    assert.equal(adminOnlyResponse.status, 403);

    const adminOverviewResponse = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${login.body.token}` },
    });
    assert.equal(adminOverviewResponse.status, 403);

    const customerListResponse = await fetch(`${baseUrl}/api/customers`, {
      headers: { Authorization: `Bearer ${login.body.token}` },
    });
    assert.equal(customerListResponse.status, 403);
  } finally {
    await User.deleteOne({ email: testEmail });
  }
});

after(async () => {
  if (httpServer) {
    await new Promise((resolve, reject) => {
      httpServer.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});
