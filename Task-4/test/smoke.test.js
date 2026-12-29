const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const User = require('../src/models/user');
const Expense = require('../src/models/expense');

test('Schemas and JSON output', () => {
  const user = new User({ username: ' test ', email: 'TEST@example.com', password: 'GoodPass1!' });
  assert.equal(user.validateSync(), undefined);
  assert.equal(user.email, 'test@example.com');
  assert.equal(user.age, 18);
  assert.equal(user.monthlyBudget, 0);
  assert.equal(user.toJSON().password, undefined);
  assert.equal(user.toJSON().tokens, undefined);
  const bad = new User({ username: 't', email: 'x', password: 'a', age: 0, monthlyBudget: -1 });
  assert.deepEqual(Object.keys(bad.validateSync().errors).sort(), ['age','email','monthlyBudget','password']);
  const e = new Expense({ title: 'ok', amount: 0, category: 'FOOD', owner: user._id });
  assert.ok(e.validateSync().errors.amount);
  assert.ok(e.validateSync().errors.title);
});

test('Password hook and unique session tokens with a collection stub', async t => {
  process.env.JWT_SECRET = 'test-secret';
  t.mock.method(User.collection, 'insertOne', async () => ({ acknowledged: true }));
  t.mock.method(User.collection, 'updateOne', async () => ({ acknowledged: true, matchedCount: 1, modifiedCount: 1 }));
  const user = new User({ username:'A', email:'a@example.com', password:'GoodPass1!' });
  await user.save();
  assert.ok(await bcrypt.compare('GoodPass1!', user.password));
  const oldHash = user.password;
  const a = await user.generateToken();
  const b = await user.generateToken();
  assert.notEqual(a, b);
  assert.equal(user.password, oldHash);
  user.password = 'BetterPass2!';
  await user.save();
  assert.ok(await bcrypt.compare('BetterPass2!', user.password));
  assert.notEqual(oldHash, user.password);
});

test('HTTP smoke: protected routes require auth and enforce owner queries', async t => {
  process.env.JWT_SECRET = 'test-secret';
  const jwt = require('jsonwebtoken');
  const app = require('../src/app');
  const a = new User({ username:'A', email:'a@example.com', password:'GoodPass1!' });
  const b = new User({ username:'B', email:'b@example.com', password:'GoodPass1!' });
  const tokenA = jwt.sign({_id:a._id.toString()},process.env.JWT_SECRET);
  const tokenB = jwt.sign({_id:b._id.toString()},process.env.JWT_SECRET);
  const expense = new Expense({title:'Lunch',amount:10,category:'food',owner:a._id});
  const matching = query => query.owner.toString() === a._id.toString() && query._id === expense._id.toString();
  t.mock.method(User, 'findOne', async q => q._id === a._id.toString() && q.tokens === tokenA ? a : q._id === b._id.toString() && q.tokens === tokenB ? b : null);
  t.mock.method(Expense, 'find', async q => q.owner.equals(a._id) ? [expense] : []);
  t.mock.method(Expense, 'findOne', async q => matching(q) ? expense : null);
  t.mock.method(Expense, 'findOneAndUpdate', async (q, update, options) => {
    assert.equal(options.runValidators,true);
    return matching(q) ? expense : null;
  });
  t.mock.method(Expense, 'findOneAndDelete', async q => matching(q) ? expense : null);
  const server = app.listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  const http = 'http://127.0.0.1:' + server.address().port;
  async function call(path,method,token,body) {
    return fetch(http+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  }
  try {
    assert.equal((await call('/profile','GET')).status,401);
    assert.equal((await call('/profile','GET',tokenA)).status,200);
    assert.equal((await (await call('/expenses','GET',tokenB)).json()).length,0);
    const path='/expenses/'+expense._id;
    assert.equal((await call(path,'GET',tokenA)).status,200);
    assert.equal((await call(path,'GET',tokenB)).status,404);
    assert.equal((await call(path,'PATCH',tokenB,{amount:20})).status,404);
    assert.equal((await call(path,'DELETE',tokenB)).status,404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
