const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../model/userSchema');
const { cookieMaxAge, cookieOptions, generateToken } = require('../utils/generateToken');

test('password is excluded from default query selection and JSON output', () => {
  assert.equal(User.schema.path('password').options.select, false);
  const user = new User({ name: 'A', email: 'a@example.com', password: 'Valid!Password', age: 18 });
  assert.equal(Object.hasOwn(user.toJSON(), 'password'), false);
});

test('user schema enforces age and password policy', async () => {
  const invalid = new User({ name: 'A', email: 'a@example.com', password: 'weakpass', age: 17 });
  await assert.rejects(invalid.validate(), (error) => {
    assert.equal(error.name, 'ValidationError');
    assert.ok(error.errors.age);
    assert.ok(error.errors.password);
    return true;
  });
});

test('cookie duration matches supported JWT duration', () => {
  assert.equal(cookieMaxAge('1d'), 86400000);
  assert.equal(cookieMaxAge('2h'), 7200000);
  process.env.NODE_ENV = 'production';
  assert.deepEqual(cookieOptions('1d'), { httpOnly: true, sameSite: 'strict', secure: true, maxAge: 86400000 });
  delete process.env.NODE_ENV;
});

test('JWT carries user id as subject and no role claim', () => {
  process.env.JWT_SECRET = 'unit-test-only-secret';
  process.env.JWT_EXPIRES_IN = '1d';
  const token = generateToken(new mongoose.Types.ObjectId());
  const claims = require('jsonwebtoken').verify(token, process.env.JWT_SECRET);
  assert.equal(typeof claims.sub, 'string');
  assert.equal(Object.hasOwn(claims, 'role'), false);
  assert.equal(Object.hasOwn(claims, 'password'), false);
});
