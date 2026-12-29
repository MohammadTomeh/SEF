const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

test('Complete API checklist: validation, ownership, profile, authentication sessions', async () => {
  process.env.JWT_SECRET = 'isolated-integration-test-secret';
  const mongo = await MongoMemoryServer.create();
  let server;
  try {
    await mongoose.connect(mongo.getUri());
    const User = require('../src/models/user');
    await User.init();
    const app = require('../src/app');
    server = app.listen(0);
    const base = 'http://127.0.0.1:' + server.address().port;
    async function request(method, path, body, token) {
      const response = await fetch(base + path, {
        method, headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: 'Bearer ' + token } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      });
      const type = response.headers.get('content-type') || '';
      const data = type.includes('json') ? await response.json() : await response.text();
      return { status: response.status, data };
    }
    const safe = user => {
      assert.ok(!('password' in user));
      assert.ok(!('tokens' in user));
    };
    const signup = (username, email, password = 'GoodPass1!') =>
      request('POST', '/users', { username, email, password });
    assert.equal((await signup('Invalid', 'wrong', 'bad')).status, 400);
    const a = await signup('A', 'a@example.com');
    const b = await signup('B', 'b@example.com');
    assert.equal(a.status, 201);
    assert.equal(b.status, 201);
    safe(a.data.user);
    safe(b.data.user);
    assert.equal((await signup('Duplicate', 'a@example.com')).status, 409);
    const tokenA = a.data.token, tokenB = b.data.token;
    assert.equal((await request('GET', '/expenses')).status, 401);
    assert.equal((await request('GET', '/profile', null, 'invalid')).status, 401);
    const loginA = await request('POST', '/login', { email: 'a@example.com', password: 'GoodPass1!' });
    assert.equal(loginA.status, 200);
    safe(loginA.data.user);
    assert.notEqual(tokenA, loginA.data.token);
    const session2 = loginA.data.token;
    const e1 = await request('POST', '/expenses', { title: 'Lunch', amount: 20, category: 'FOOD', owner: b.data.user._id }, tokenA);
    assert.equal(e1.status, 201);
    assert.equal(e1.data.owner, a.data.user._id);
    assert.equal(e1.data.category, 'food');
    const e2 = await request('POST', '/expenses', { title: 'Bus', amount: 5, category: 'transport' }, tokenA);
    assert.equal(e2.status, 201);
    assert.equal((await request('POST', '/expenses', { title: 'Bad', amount: -3, category: 'food' }, tokenA)).status, 400);
    assert.equal((await request('GET', '/expenses', null, tokenA)).data.length, 2);
    assert.equal((await request('GET', '/expenses', null, tokenB)).data.length, 0);
    const path = '/expenses/' + e1.data._id;
    assert.equal((await request('GET', path, null, tokenA)).status, 200);
    assert.equal((await request('GET', path, null, tokenB)).status, 404);
    assert.equal((await request('PATCH', path, { amount: 40 }, tokenB)).status, 404);
    assert.equal((await request('DELETE', path, null, tokenB)).status, 404);
    assert.equal((await request('PATCH', path, { owner: b.data.user._id }, tokenA)).status, 400);
    assert.equal((await request('PATCH', path, { amount: 0 }, tokenA)).status, 400);
    const updated = await request('PATCH', path, { amount: 30 }, tokenA);
    assert.equal(updated.status, 200);
    assert.equal(updated.data.amount, 30);
    const profile = await request('PATCH', '/profile', { password: 'BetterPass2!', monthlyBudget: 100 }, tokenA);
    assert.equal(profile.status, 200);
    safe(profile.data);
    const stored = await User.findById(a.data.user._id);
    assert.notEqual(stored.password, 'BetterPass2!');
    assert.equal((await request('POST', '/login', { email: 'a@example.com', password: 'GoodPass1!' })).status, 400);
    const newLogin = await request('POST', '/login', { email: 'a@example.com', password: 'BetterPass2!' });
    assert.equal(newLogin.status, 200);
    const session3 = newLogin.data.token;
    assert.equal((await request('DELETE', '/logout', null, tokenA)).status, 200);
    assert.equal((await request('GET', '/profile', null, tokenA)).status, 401);
    assert.equal((await request('GET', '/profile', null, session2)).status, 200);
    assert.equal((await request('DELETE', path, null, session2)).status, 200);
    assert.equal((await request('GET', path, null, session2)).status, 404);
    assert.equal((await request('DELETE', '/logoutAll', null, session2)).status, 200);
    assert.equal((await request('GET', '/profile', null, session2)).status, 401);
    assert.equal((await request('GET', '/profile', null, session3)).status, 401);
    assert.equal((await request('GET', '/profile', null, tokenB)).status, 200);
    assert.equal((await request('DELETE', '/profile', null, tokenB)).status, 200);
    assert.equal((await request('GET', '/profile', null, tokenB)).status, 401);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  }
});
