const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'unit-test-secret-key-only';
process.env.NODE_ENV = 'test';

const { createApp } = require('../index');
const User = require('../model/userSchema');
const Request = require('../model/requestSchema');
const requestServices = require('../service/requestServices');
const { generateToken, getCookieOptions, ONE_DAY_MS } = require('../utils/generateToken');

function makeObjectId(hexByte) {
  return hexByte.repeat(24);
}

const USER_A_ID = makeObjectId('a');
const USER_B_ID = makeObjectId('b');
const ADMIN_ID = makeObjectId('c');
const REQ_ID = makeObjectId('1');

function requestJson(server, method, path, { body, token } = {}) {
  const { port } = server.address();
  const payload = body !== undefined ? JSON.stringify(body) : undefined;

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          ...(payload !== undefined
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
          ...(token ? { Cookie: `token=${token}` } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        });
      }
    );

    req.on('error', reject);
    if (payload !== undefined) {
      req.write(payload);
    }
    req.end();
  });
}

function makeFakeUser(id, role, name, email) {
  return {
    _id: id,
    name,
    email,
    age: 26,
    role,
  };
}

function makeFakeRequest(overrides = {}) {
  const doc = {
    _id: REQ_ID,
    user: { _id: USER_A_ID, name: 'Alice', email: 'alice@example.com', role: 'USER' },
    loanType: 'HOME',
    amount: 500000,
    tenureMonths: 60,
    purpose: 'Home renovation and kitchen remodeling',
    status: 'DRAFT',
    submittedAt: null,
    reviewedBy: null,
    remarks: '',
    reviewedAt: null,
    isDeleted: false,
    deletedAt: null,
    async save() {
      return this;
    },
    ...overrides,
  };
  return doc;
}

test('JWT contains only user id and cookie options are secure', () => {
  const token = generateToken(USER_A_ID);
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(decoded.id, USER_A_ID);
  assert.equal(decoded.role, undefined);
  assert.equal(decoded.email, undefined);

  const opts = getCookieOptions();
  assert.equal(opts.httpOnly, true);
  assert.equal(opts.sameSite, 'strict');
  assert.equal(opts.maxAge, ONE_DAY_MS);
  assert.equal(opts.secure, false);
});

test('User schema validates fields and hides password in JSON', () => {
  const invalid = new User({
    name: '',
    email: 'bad-email',
    password: 'weak',
    age: 17,
  });
  const err = invalid.validateSync();
  assert.ok(err.errors.name);
  assert.ok(err.errors.email);
  assert.ok(err.errors.password);
  assert.ok(err.errors.age);

  const valid = new User({
    name: 'Alice',
    email: 'ALICE@Example.com',
    password: 'Password@1',
    age: 25,
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.role, 'USER');
  assert.equal(valid.email, 'alice@example.com');
  assert.equal(valid.toJSON().password, undefined);
});

test('Request schema enforces loan rules and defaults', () => {
  const invalid = new Request({
    loanType: 'GOLD',
    amount: 500,
    tenureMonths: 12.5,
    purpose: 'short',
  });
  const err = invalid.validateSync();
  assert.ok(err.errors.user);
  assert.ok(err.errors.loanType);
  assert.ok(err.errors.amount);
  assert.ok(err.errors.tenureMonths);
  assert.ok(err.errors.purpose);

  const valid = new Request({
    user: USER_A_ID,
    loanType: 'EDUCATION',
    amount: 250000,
    tenureMonths: 36,
    purpose: 'Higher education tuition fees',
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.status, 'DRAFT');
  assert.equal(valid.isDeleted, false);
});

test('HTTP workflow: auth, RBAC, ownership, draft privacy, transitions, soft delete, validation', async () => {
  const usersById = {
    [USER_A_ID]: makeFakeUser(USER_A_ID, 'USER', 'Alice', 'alice@example.com'),
    [USER_B_ID]: makeFakeUser(USER_B_ID, 'USER', 'Bob', 'bob@example.com'),
    [ADMIN_ID]: makeFakeUser(ADMIN_ID, 'ADMIN', 'Admin', 'admin@example.com'),
  };

  let activeRequest = makeFakeRequest();

  const origFindUser = User.findById;
  const origFindActive = requestServices.findActiveRequestById;
  const origUpdateDraft = requestServices.updateDraft;
  const origSubmitDraft = requestServices.submitDraft;
  const origDiscardDraft = requestServices.discardDraft;
  const origCancelPending = requestServices.cancelPendingRequest;
  const origDecidePending = requestServices.decidePendingRequest;

  User.findById = async (id) => usersById[String(id)] || null;
  requestServices.findActiveRequestById = async (id) => {
    if (String(id) !== REQ_ID || !activeRequest || activeRequest.isDeleted) {
      return null;
    }
    return activeRequest;
  };
  requestServices.updateDraft = async (doc, updates) => {
    Object.assign(doc, updates);
    return doc;
  };
  requestServices.submitDraft = async (doc) => {
    doc.status = 'PENDING';
    doc.submittedAt = new Date();
    return doc;
  };
  requestServices.discardDraft = async (doc) => {
    doc.isDeleted = true;
    doc.deletedAt = new Date();
    return doc;
  };
  requestServices.cancelPendingRequest = async (doc) => {
    doc.status = 'CANCELLED';
    return doc;
  };
  requestServices.decidePendingRequest = async (doc, { status, remarks, reviewerId }) => {
    doc.status = status;
    doc.remarks = remarks;
    doc.reviewedBy = { _id: reviewerId, name: 'Admin', email: 'admin@example.com' };
    doc.reviewedAt = new Date();
    return doc;
  };

  const server = createApp().listen(0);
  const tokenA = generateToken(USER_A_ID);
  const tokenB = generateToken(USER_B_ID);
  const tokenAdmin = generateToken(ADMIN_ID);

  try {
    // Health & 404
    const health = await requestJson(server, 'GET', '/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const unknown = await requestJson(server, 'GET', '/api/unknown');
    assert.equal(unknown.status, 404);
    assert.equal(unknown.body.message, 'Route not found');

    // Unauthenticated
    const unauth = await requestJson(server, 'GET', '/api/requests/my');
    assert.equal(unauth.status, 401);

    // Malformed id
    const badId = await requestJson(server, 'GET', '/api/requests/not-an-id', { token: tokenA });
    assert.equal(badId.status, 400);
    assert.equal(badId.body.message, 'Invalid request id');

    // Role checks
    const adminCreate = await requestJson(server, 'POST', '/api/requests', {
      token: tokenAdmin,
      body: { loanType: 'HOME', amount: 100000, tenureMonths: 12, purpose: 'Testing admin create denial' },
    });
    assert.equal(adminCreate.status, 403);

    const userAdminList = await requestJson(server, 'GET', '/api/requests', { token: tokenA });
    assert.equal(userAdminList.status, 403);

    // Draft privacy: ADMIN opening DRAFT returns 404
    const adminDraft = await requestJson(server, 'GET', `/api/requests/${REQ_ID}`, { token: tokenAdmin });
    assert.equal(adminDraft.status, 404);
    assert.equal(adminDraft.body.message, 'Request not found');

    // Ownership: User B cannot read User A's draft
    const otherUserRead = await requestJson(server, 'GET', `/api/requests/${REQ_ID}`, { token: tokenB });
    assert.equal(otherUserRead.status, 403);

    // Edit whitelist: empty body and extra key return 400
    const emptyEdit = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}`, {
      token: tokenA,
      body: {},
    });
    assert.equal(emptyEdit.status, 400);

    const extraKeyEdit = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}`, {
      token: tokenA,
      body: { status: 'APPROVED' },
    });
    assert.equal(extraKeyEdit.status, 400);

    // Cancel DRAFT returns 409
    const cancelDraft = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}/cancel`, {
      token: tokenA,
    });
    assert.equal(cancelDraft.status, 409);
    assert.equal(cancelDraft.body.message, 'Only PENDING requests can be cancelled');

    // Valid edit draft
    const editOk = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}`, {
      token: tokenA,
      body: { amount: 600000 },
    });
    assert.equal(editOk.status, 200);
    assert.equal(editOk.body.message, 'Draft updated successfully');

    // Submit draft
    const submitOk = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}/submit`, {
      token: tokenA,
    });
    assert.equal(submitOk.status, 200);
    assert.equal(submitOk.body.message, 'Request submitted successfully');
    assert.equal(submitOk.body.data.status, 'PENDING');
    assert.ok(submitOk.body.data.submittedAt);

    // Edit/submit/discard PENDING return 409
    const editPending = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}`, {
      token: tokenA,
      body: { amount: 700000 },
    });
    assert.equal(editPending.status, 409);
    assert.equal(editPending.body.message, 'Only DRAFT requests can be edited');

    const submitPending = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}/submit`, {
      token: tokenA,
    });
    assert.equal(submitPending.status, 409);
    assert.equal(submitPending.body.message, 'Only DRAFT requests can be submitted');

    const discardPending = await requestJson(server, 'DELETE', `/api/requests/${REQ_ID}`, {
      token: tokenA,
    });
    assert.equal(discardPending.status, 409);
    assert.equal(discardPending.body.message, 'Only DRAFT requests can be discarded');

    // Admin validation: invalid status and missing remarks on reject
    const badStatus = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}/status`, {
      token: tokenAdmin,
      body: { status: 'PENDING' },
    });
    assert.equal(badStatus.status, 400);
    assert.equal(badStatus.body.message, 'Status must be APPROVED or REJECTED');

    const rejectNoRemarks = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}/status`, {
      token: tokenAdmin,
      body: { status: 'REJECTED', remarks: '   ' },
    });
    assert.equal(rejectNoRemarks.status, 400);
    assert.equal(rejectNoRemarks.body.message, 'Remarks are required when rejecting a request');

    // Admin reject valid
    const rejectOk = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}/status`, {
      token: tokenAdmin,
      body: { status: 'REJECTED', remarks: 'Insufficient income proof' },
    });
    assert.equal(rejectOk.status, 200);
    assert.equal(rejectOk.body.message, 'Request rejected successfully');
    assert.equal(rejectOk.body.data.status, 'REJECTED');
    assert.equal(rejectOk.body.data.reviewedBy.email, 'admin@example.com');

    // Deciding again returns 409
    const redecide = await requestJson(server, 'PATCH', `/api/requests/${REQ_ID}/status`, {
      token: tokenAdmin,
      body: { status: 'APPROVED' },
    });
    assert.equal(redecide.status, 409);
    assert.equal(redecide.body.message, 'Only PENDING requests can be approved or rejected');

    // Soft delete on a fresh DRAFT hides it from subsequent GET
    activeRequest = makeFakeRequest({ status: 'DRAFT', isDeleted: false });
    const discardOk = await requestJson(server, 'DELETE', `/api/requests/${REQ_ID}`, {
      token: tokenA,
    });
    assert.equal(discardOk.status, 200);
    assert.equal(discardOk.body.message, 'Draft discarded successfully');

    const afterDiscard = await requestJson(server, 'GET', `/api/requests/${REQ_ID}`, {
      token: tokenA,
    });
    assert.equal(afterDiscard.status, 404);
    assert.equal(afterDiscard.body.message, 'Request not found');
  } finally {
    User.findById = origFindUser;
    requestServices.findActiveRequestById = origFindActive;
    requestServices.updateDraft = origUpdateDraft;
    requestServices.submitDraft = origSubmitDraft;
    requestServices.discardDraft = origDiscardDraft;
    requestServices.cancelPendingRequest = origCancelPending;
    requestServices.decidePendingRequest = origDecidePending;
    server.close();
  }
});
