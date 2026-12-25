const mongoose = require('mongoose');
const Request = require('../model/requestSchema');

const EDITABLE_FIELDS = ['loanType', 'amount', 'tenureMonths', 'purpose'];

const POPULATE_USER = { path: 'user', select: 'name email role' };
const POPULATE_REVIEWER = { path: 'reviewedBy', select: 'name email' };

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && /^[a-fA-F0-9]{24}$/.test(String(id));
}

function activeFilter(extra = {}) {
  return {
    isDeleted: { $ne: true },
    ...extra,
  };
}

function populateRequestQuery(query) {
  return query.populate(POPULATE_USER).populate(POPULATE_REVIEWER);
}

async function createDraft(userId, payload) {
  const draft = new Request({
    user: userId,
    loanType: payload.loanType,
    amount: payload.amount,
    tenureMonths: payload.tenureMonths,
    purpose: payload.purpose,
    status: 'DRAFT',
    submittedAt: null,
    reviewedBy: null,
    remarks: '',
    reviewedAt: null,
    isDeleted: false,
    deletedAt: null,
  });

  await draft.save();
  return populateRequestQuery(Request.findById(draft._id));
}

async function getMyRequests(userId) {
  return populateRequestQuery(
    Request.find(activeFilter({ user: userId })).sort({ createdAt: -1 })
  );
}

async function getAllRequestsForAdmin() {
  return populateRequestQuery(
    Request.find(activeFilter({ status: { $ne: 'DRAFT' } })).sort({
      createdAt: -1,
    })
  );
}

async function findActiveRequestById(id) {
  return populateRequestQuery(Request.findOne(activeFilter({ _id: id })));
}

async function updateDraft(requestDoc, updates) {
  for (const field of EDITABLE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(updates, field)) {
      requestDoc[field] = updates[field];
    }
  }
  await requestDoc.save();
  return populateRequestQuery(Request.findById(requestDoc._id));
}

async function submitDraft(requestDoc) {
  requestDoc.status = 'PENDING';
  requestDoc.submittedAt = new Date();
  await requestDoc.save();
  return populateRequestQuery(Request.findById(requestDoc._id));
}

async function discardDraft(requestDoc) {
  requestDoc.isDeleted = true;
  requestDoc.deletedAt = new Date();
  await requestDoc.save();
  return requestDoc;
}

async function cancelPendingRequest(requestDoc) {
  requestDoc.status = 'CANCELLED';
  await requestDoc.save();
  return populateRequestQuery(Request.findById(requestDoc._id));
}

async function decidePendingRequest(requestDoc, { status, remarks, reviewerId }) {
  requestDoc.status = status;
  requestDoc.reviewedBy = reviewerId;
  requestDoc.reviewedAt = new Date();
  requestDoc.remarks = remarks !== undefined ? String(remarks).trim() : '';
  await requestDoc.save();
  return populateRequestQuery(Request.findById(requestDoc._id));
}

module.exports = {
  EDITABLE_FIELDS,
  isValidObjectId,
  createDraft,
  getMyRequests,
  getAllRequestsForAdmin,
  findActiveRequestById,
  updateDraft,
  submitDraft,
  discardDraft,
  cancelPendingRequest,
  decidePendingRequest,
};
