const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../model/userSchema');
const { app } = require('../index');

// In-memory store substituting Mongoose model queries so contract/validation/hashing
// tests execute end-to-end through Express -> routes -> controller -> service -> errorMiddleware.
const store = new Map();

const wrapDoc = (raw) => ({
  ...raw,
  toObject() {
    const copy = { ...raw };
    return copy;
  },
  toJSON() {
    const copy = { ...raw };
    delete copy.password;
    delete copy.__v;
    return copy;
  },
});

const applySelect = (doc, selectStr) => {
  if (!doc) return null;
  const copy = { ...doc };
  if (typeof selectStr === 'string' && selectStr.includes('-password')) {
    delete copy.password;
  }
  return wrapDoc(copy);
};

const origFindOne = User.findOne;
const origCreate = User.create;
const origFind = User.find;
const origFindById = User.findById;
const origFindByIdAndUpdate = User.findByIdAndUpdate;
const origFindByIdAndDelete = User.findByIdAndDelete;

function installModelMocks() {
  User.findOne = (query) => {
    let found = null;
    for (const user of store.values()) {
      const emailMatch = query.email ? user.email === query.email : true;
      const notSelfMatch =
        query._id && query._id.$ne ? user._id.toString() !== query._id.$ne.toString() : true;
      if (emailMatch && notSelfMatch) {
        found = { ...user };
        break;
      }
    }
    return {
      lean: async () => found,
      then: (resolve, reject) => Promise.resolve(found ? wrapDoc(found) : null).then(resolve, reject),
    };
  };

  User.create = async (data) => {
    for (const user of store.values()) {
      if (user.email === data.email) {
        const err = new Error('Duplicate key');
        err.code = 11000;
        err.keyPattern = { email: 1 };
        throw err;
      }
    }
    const id = new mongoose.Types.ObjectId().toString();
    const now = new Date().toISOString();
    const record = {
      _id: id,
      name: data.name,
      email: data.email,
      password: data.password,
      age: data.age,
      role: data.role || 'USER',
      createdAt: now,
      updatedAt: now,
      __v: 0,
    };
    store.set(id, record);
    return wrapDoc(record);
  };

  User.find = (query = {}) => ({
    select(selectStr) {
      return {
        sort: async () => {
          let results = Array.from(store.values());
          if (query.role) {
            results = results.filter((u) => u.role === query.role);
          }
          if (query.$or) {
            results = results.filter((u) =>
              query.$or.some((cond) => {
                if (cond.name) return cond.name.test(u.name);
                if (cond.email) return cond.email.test(u.email);
                return false;
              })
            );
          }
          results.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
          return results.map((u) => applySelect(u, selectStr));
        },
      };
    },
  });

  User.findById = (id) => ({
    select: async (selectStr) => {
      const record = store.get(id);
      return applySelect(record, selectStr);
    },
  });

  User.findByIdAndUpdate = (id, update) => ({
    select: async (selectStr) => {
      const record = store.get(id);
      if (!record) return null;
      const patch = update.$set || update;
      const updated = {
        ...record,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      store.set(id, updated);
      return applySelect(updated, selectStr);
    },
  });

  User.findByIdAndDelete = (id) => ({
    select: async (selectStr) => {
      const record = store.get(id);
      if (!record) return null;
      store.delete(id);
      return applySelect(record, selectStr);
    },
  });
}

function restoreModelMocks() {
  User.findOne = origFindOne;
  User.create = origCreate;
  User.find = origFind;
  User.findById = origFindById;
  User.findByIdAndUpdate = origFindByIdAndUpdate;
  User.findByIdAndDelete = origFindByIdAndDelete;
}

describe('MERN User Management API - Contract & Validation Tests (26 cases)', () => {
  let server;
  let baseUrl;

  const request = async (path, options = {}) => {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const body = await res.json();
    return { status: res.status, body };
  };

  before(async () => {
    installModelMocks();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    restoreModelMocks();
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    store.clear();
  });

  const seedUser = async (overrides = {}) => {
    const payload = {
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password@1',
      age: 25,
      role: 'USER',
      ...overrides,
    };
    const res = await request('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { payload, res };
  };

  it('1. GET /health returns 200 OK', async () => {
    const { status, body } = await request('/health');
    assert.equal(status, 200);
    assert.deepEqual(body, { status: 'OK', message: 'Server is running' });
  });

  it('2. POST /api/users creates valid USER and hashes password with bcrypt', async () => {
    const { res } = await seedUser();
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'User created successfully');
    assert.equal(res.body.data.role, 'USER');
    assert.equal(res.body.data.password, undefined);

    const stored = store.get(res.body.data._id);
    assert.notEqual(stored.password, 'Password@1');
    const isMatch = await bcrypt.compare('Password@1', stored.password);
    assert.equal(isMatch, true);
  });

  it('3. POST /api/users creates valid ADMIN user', async () => {
    const { res } = await seedUser({ email: 'admin@example.com', role: 'ADMIN' });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.role, 'ADMIN');
    assert.equal(res.body.data.password, undefined);
  });

  it('4. POST /api/users rejects invalid role', async () => {
    const { res } = await seedUser({ role: 'SUPERADMIN' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Validation failed');
    assert.ok(res.body.errors.length > 0);
  });

  it('5. POST /api/users rejects missing name', async () => {
    const { status, body } = await request('/api/users', {
      method: 'POST',
      body: JSON.stringify({ email: 'noname@example.com', password: 'Password@1', age: 22 }),
    });
    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, 'Validation failed');
  });

  it('6. POST /api/users rejects invalid email', async () => {
    const { res } = await seedUser({ email: 'not-an-email' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('7. POST /api/users rejects short password (<8 chars)', async () => {
    const { res } = await seedUser({ password: 'Ab@1' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('8. POST /api/users rejects password without uppercase', async () => {
    const { res } = await seedUser({ password: 'password@1' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('9. POST /api/users rejects password without lowercase', async () => {
    const { res } = await seedUser({ password: 'PASSWORD@1' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('10. POST /api/users rejects password without special character', async () => {
    const { res } = await seedUser({ password: 'Password123' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('11. POST /api/users rejects age 17', async () => {
    const { res } = await seedUser({ age: 17 });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('12. POST /api/users accepts age 18 boundary', async () => {
    const { res } = await seedUser({ age: 18 });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.age, 18);
  });

  it('13. POST /api/users rejects duplicate email with 409', async () => {
    await seedUser({ email: 'dup@example.com' });
    const { res } = await seedUser({ email: 'DUP@EXAMPLE.COM' });
    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Email already exists');
  });

  it('14. GET /api/users returns all users without passwords', async () => {
    await seedUser({ email: 'u1@example.com' });
    await seedUser({ email: 'u2@example.com', role: 'ADMIN' });
    const { status, body } = await request('/api/users');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.count, 2);
    assert.equal(body.data.length, 2);
    body.data.forEach((u) => assert.equal(u.password, undefined));
  });

  it('15. GET /api/users/:id returns user by valid ID', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    const { status, body } = await request(`/api/users/${id}`);
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data._id, id);
    assert.equal(body.data.password, undefined);
  });

  it('16. GET /api/users/:id returns 404 for nonexistent ObjectId', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const { status, body } = await request(`/api/users/${fakeId}`);
    assert.equal(status, 404);
    assert.equal(body.success, false);
    assert.equal(body.message, 'User not found');
  });

  it('17. GET /api/users/:id returns 400 for invalid ObjectId', async () => {
    const { status, body } = await request('/api/users/invalid-id-123');
    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, 'Validation failed');
  });

  it('18. PATCH /api/users/:id updates age only', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    const { status, body } = await request(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ age: 30 }),
    });
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.message, 'User updated successfully');
    assert.equal(body.data.age, 30);
    assert.equal(body.data.password, undefined);
  });

  it('19. PATCH /api/users/:id rejects invalid age', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    const { status, body } = await request(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ age: 15 }),
    });
    assert.equal(status, 400);
    assert.equal(body.success, false);
  });

  it('20. PATCH /api/users/:id rejects duplicate email with 409', async () => {
    await seedUser({ email: 'first@example.com' });
    const { res: second } = await seedUser({ email: 'second@example.com' });
    const { status, body } = await request(`/api/users/${second.body.data._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ email: 'first@example.com' }),
    });
    assert.equal(status, 409);
    assert.equal(body.success, false);
    assert.equal(body.message, 'Email already exists');
  });

  it('21. PATCH /api/users/:id updates valid password and hashes it', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    const { status, body } = await request(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ password: 'NewPassword@2' }),
    });
    assert.equal(status, 200);
    assert.equal(body.data.password, undefined);
    const stored = store.get(id);
    assert.equal(await bcrypt.compare('NewPassword@2', stored.password), true);
  });

  it('22. PATCH /api/users/:id rejects weak password', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    const { status, body } = await request(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ password: 'weak' }),
    });
    assert.equal(status, 400);
    assert.equal(body.success, false);
  });

  it('23. PATCH /api/users/:id rejects empty body', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    const { status, body } = await request(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    });
    assert.equal(status, 400);
    assert.equal(body.success, false);
  });

  it('24. DELETE /api/users/:id deletes existing user', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    const { status, body } = await request(`/api/users/${id}`, {
      method: 'DELETE',
    });
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.message, 'User deleted successfully');
  });

  it('25. DELETE /api/users/:id returns 404 when deleting same user again', async () => {
    const { res: created } = await seedUser();
    const id = created.body.data._id;
    await request(`/api/users/${id}`, { method: 'DELETE' });
    const { status, body } = await request(`/api/users/${id}`, { method: 'DELETE' });
    assert.equal(status, 404);
    assert.equal(body.success, false);
    assert.equal(body.message, 'User not found');
  });

  it('26. Unknown route returns 404', async () => {
    const { status, body } = await request('/api/does-not-exist');
    assert.equal(status, 404);
    assert.equal(body.success, false);
  });
});
