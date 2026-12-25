const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../model/userSchema');
const Request = require('../model/requestSchema');
const { createApp } = require('../index');
const requestController = require('../controller/requestController');
const requestServices = require('../service/requestServices');
const { authorizeRoles } = require('../middleware/authMiddleware');

const validRequest = () => new Request({ user: new mongoose.Types.ObjectId(), loanType: 'HOME', amount: 250000, tenureMonths: 120, purpose: 'Purchase a family home' });
test('User schema enforces required fields, email, password, age and role without a database', async () => {
  const user = new User({ name: 'A', email: 'bad-email', password: 'weak', age: 17, role: 'ROOT' });
  const error = await user.validate().catch((caught) => caught);
  assert.ok(error instanceof mongoose.Error.ValidationError);
  for (const field of ['email', 'password', 'age', 'role']) assert.ok(error.errors[field]);
  const defaults = new User({ name: 'Valid User', email: 'valid@example.com', password: 'Validpass!', age: 30 });
  assert.equal(defaults.role, 'USER');
  assert.equal(defaults.schema.options.timestamps, true);
});
test('User serialization omits password and User fields do not add request data', () => {
  const user = new User({ name: 'A', email: 'a@example.com', password: 'Validpass!', age: 22 });
  assert.equal(Object.hasOwn(user.toJSON(), 'password'), false);
  assert.deepEqual(Object.keys(User.schema.paths).filter((key) => !['_id', 'name', 'email', 'password', 'age', 'role', 'createdAt', 'updatedAt', '__v'].includes(key)), []);
});
test('Request schema uses ObjectId refs, defaults to PENDING, and timestamps', async () => {
  const request = validRequest();
  assert.equal(request.status, 'PENDING');
  assert.equal(request.reviewedBy, null);
  assert.equal(request.reviewedAt, null);
  assert.equal(Request.schema.path('user').instance, 'ObjectId');
  assert.equal(Request.schema.path('user').options.ref, 'User');
  assert.equal(Request.schema.path('reviewedBy').options.ref, 'User');
  assert.equal(Request.schema.options.timestamps, true);
  assert.equal((await request.validate().catch((error) => error)), undefined);
});
test('Request schema rejects invalid enums, ranges, noninteger tenure, purpose and rejected request without remarks', async () => {
  const invalid = new Request({ user: new mongoose.Types.ObjectId(), loanType: 'AUTO', amount: 5, tenureMonths: 6.5, purpose: 'tiny', status: 'REJECTED' });
  const error = await invalid.validate().catch((caught) => caught);
  assert.ok(error instanceof mongoose.Error.ValidationError);
  for (const field of ['loanType', 'amount', 'tenureMonths', 'purpose', 'remarks']) assert.ok(error.errors[field], `${field} should fail`);
});
test('Request schema accepts rejection only when remarks are present', async () => {
  const request = validRequest(); request.status = 'REJECTED'; request.remarks = 'Insufficient supporting documents';
  await request.validate();
});
test('HTTP app exposes health and exact unknown-route responses without connecting MongoDB', async (t) => {
  const server = createApp().listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { success: true, status: 'OK', message: 'Server is running' });
  const missing = await fetch(`${base}/api/unknown`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { success: false, message: 'Route not found' });
});
test('Request delete endpoint is intentionally not registered', async (t) => {
  const server = createApp().listen(0); t.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/requests/507f1f77bcf86cd799439011`, { method: 'DELETE' });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { success: false, message: 'Route not found' });
});

function responseHarness() {
  return { statusCode: 200, body: undefined, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
}
async function invoke(controller, req) {
  const res = responseHarness(); let forwarded;
  await controller(req, res, (error) => { forwarded = error; });
  if (forwarded) throw forwarded;
  return res;
}
function fakeRequest(overrides = {}) {
  return { _id: new mongoose.Types.ObjectId(), user: { _id: new mongoose.Types.ObjectId() }, status: 'PENDING', amount: 20000, save: async function save() {}, populate: async function populate() { return this; }, ...overrides };
}
test('Create ignores injected owner and lifecycle fields and takes owner from authenticated user', async () => {
  const original = requestServices.createRequest; const ownerId = new mongoose.Types.ObjectId(); let saved;
  requestServices.createRequest = async (data) => { saved = data; return { ...data, _id: new mongoose.Types.ObjectId() }; };
  try {
    const res = await invoke(requestController.createRequest, { user: { _id: ownerId }, body: { loanType: 'HOME', amount: 20000, tenureMonths: 12, purpose: 'A sufficiently long purpose', user: new mongoose.Types.ObjectId(), status: 'APPROVED', reviewedBy: new mongoose.Types.ObjectId() } });
    assert.equal(res.statusCode, 201); assert.equal(res.body.message, 'Request created successfully');
    assert.equal(String(saved.user), String(ownerId)); assert.equal(saved.status, 'PENDING'); assert.equal(saved.reviewedBy, undefined);
  } finally { requestServices.createRequest = original; }
});
test('Owner can edit PENDING request while another USER is forbidden', async () => {
  const original = requestServices.findRequest; const ownerId = new mongoose.Types.ObjectId(); const doc = fakeRequest({ user: { _id: ownerId } });
  requestServices.findRequest = async () => doc;
  try {
    const denied = await invoke(requestController.updateRequest, { params: { id: String(doc._id) }, user: { _id: new mongoose.Types.ObjectId() }, body: { amount: 30000 } });
    assert.equal(denied.statusCode, 403); assert.equal(denied.body.message, 'Access denied: only the owner can edit or cancel this request');
    const allowed = await invoke(requestController.updateRequest, { params: { id: String(doc._id) }, user: { _id: ownerId }, body: { amount: 30000 } });
    assert.equal(allowed.statusCode, 200); assert.equal(allowed.body.message, 'Request updated successfully'); assert.equal(doc.amount, 30000);
  } finally { requestServices.findRequest = original; }
});
test('ADMIN role middleware denies owner-only edit routes', () => {
  const res = responseHarness(); let passed = false;
  authorizeRoles('USER')({ user: { role: 'ADMIN' } }, res, () => { passed = true; });
  assert.equal(passed, false); assert.equal(res.statusCode, 403); assert.equal(res.body.message, 'Access denied: USER role required');
});
test('Owner can cancel a pending request and a final request cannot be changed', async () => {
  const original = requestServices.findRequest; const ownerId = new mongoose.Types.ObjectId(); const doc = fakeRequest({ user: { _id: ownerId } });
  requestServices.findRequest = async () => doc;
  try {
    const cancelled = await invoke(requestController.cancelRequest, { params: { id: String(doc._id) }, user: { _id: ownerId } });
    assert.equal(cancelled.statusCode, 200); assert.equal(doc.status, 'CANCELLED');
    const locked = await invoke(requestController.updateRequest, { params: { id: String(doc._id) }, user: { _id: ownerId }, body: { amount: 30000 } });
    assert.equal(locked.statusCode, 409); assert.equal(locked.body.message, 'Request is already CANCELLED and cannot be changed');
  } finally { requestServices.findRequest = original; }
});
test('ADMIN approval and rejection save reviewer/time; rejection needs remarks', async () => {
  const original = requestServices.findRequest; const reviewerId = new mongoose.Types.ObjectId(); const doc = fakeRequest();
  requestServices.findRequest = async () => doc;
  try {
    const missingRemarks = await invoke(requestController.decideRequest, { params: { id: String(doc._id) }, user: { _id: reviewerId }, body: { status: 'REJECTED' } });
    assert.equal(missingRemarks.statusCode, 400); assert.equal(doc.status, 'PENDING');
    const invalid = await invoke(requestController.decideRequest, { params: { id: String(doc._id) }, user: { _id: reviewerId }, body: { status: 'CANCELLED' } });
    assert.equal(invalid.statusCode, 400); assert.equal(invalid.body.message, 'Status must be APPROVED or REJECTED');
    const approved = await invoke(requestController.decideRequest, { params: { id: String(doc._id) }, user: { _id: reviewerId }, body: { status: 'APPROVED', remarks: 'Reviewed' } });
    assert.equal(approved.statusCode, 200); assert.equal(doc.status, 'APPROVED'); assert.equal(String(doc.reviewedBy), String(reviewerId)); assert.ok(doc.reviewedAt instanceof Date);
    const redecision = await invoke(requestController.decideRequest, { params: { id: String(doc._id) }, user: { _id: reviewerId }, body: { status: 'REJECTED', remarks: 'Second look' } });
    assert.equal(redecision.statusCode, 409); assert.equal(redecision.body.message, 'Request is already APPROVED and cannot be changed');
  } finally { requestServices.findRequest = original; }
});
