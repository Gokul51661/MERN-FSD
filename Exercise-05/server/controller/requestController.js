const requestServices = require('../service/requestServices');

function getOwnerId(requestDoc) {
  if (!requestDoc || !requestDoc.user) {
    return '';
  }
  return String(requestDoc.user._id || requestDoc.user);
}

function isOwner(requestDoc, user) {
  return getOwnerId(requestDoc) === String(user._id);
}

async function createRequest(req, res, next) {
  try {
    const { loanType, amount, tenureMonths, purpose } = req.body || {};

    const draft = await requestServices.createDraft(req.user._id, {
      loanType,
      amount,
      tenureMonths,
      purpose,
    });

    return res.status(201).json({
      success: true,
      message: 'Draft created successfully',
      data: draft,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyRequests(req, res, next) {
  try {
    const requests = await requestServices.getMyRequests(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Requests fetched successfully',
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    return next(error);
  }
}

async function getAllRequests(_req, res, next) {
  try {
    const requests = await requestServices.getAllRequestsForAdmin();
    return res.status(200).json({
      success: true,
      message: 'Requests fetched successfully',
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    return next(error);
  }
}

async function getRequestById(req, res, next) {
  try {
    const { id } = req.params;
    if (!requestServices.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request id',
      });
    }

    const requestDoc = await requestServices.findActiveRequestById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (req.user.role === 'ADMIN') {
      if (requestDoc.status === 'DRAFT') {
        return res.status(404).json({
          success: false,
          message: 'Request not found',
        });
      }
    } else if (!isOwner(requestDoc, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you do not own this request',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Request fetched successfully',
      data: requestDoc,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateDraftRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!requestServices.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request id',
      });
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: 'Update body cannot be empty',
      });
    }

    const keys = Object.keys(body);
    if (keys.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Update body cannot be empty',
      });
    }

    const invalidKeys = keys.filter(
      (key) => !requestServices.EDITABLE_FIELDS.includes(key)
    );
    if (invalidKeys.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid update fields: ${invalidKeys.join(', ')}`,
      });
    }

    const requestDoc = await requestServices.findActiveRequestById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (!isOwner(requestDoc, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you do not own this request',
      });
    }

    if (requestDoc.status !== 'DRAFT') {
      return res.status(409).json({
        success: false,
        message: 'Only DRAFT requests can be edited',
      });
    }

    const updated = await requestServices.updateDraft(requestDoc, body);
    return res.status(200).json({
      success: true,
      message: 'Draft updated successfully',
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
}

async function submitDraftRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!requestServices.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request id',
      });
    }

    const requestDoc = await requestServices.findActiveRequestById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (!isOwner(requestDoc, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you do not own this request',
      });
    }

    if (requestDoc.status !== 'DRAFT') {
      return res.status(409).json({
        success: false,
        message: 'Only DRAFT requests can be submitted',
      });
    }

    const submitted = await requestServices.submitDraft(requestDoc);
    return res.status(200).json({
      success: true,
      message: 'Request submitted successfully',
      data: submitted,
    });
  } catch (error) {
    return next(error);
  }
}

async function discardDraftRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!requestServices.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request id',
      });
    }

    const requestDoc = await requestServices.findActiveRequestById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (!isOwner(requestDoc, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you do not own this request',
      });
    }

    if (requestDoc.status !== 'DRAFT') {
      return res.status(409).json({
        success: false,
        message: 'Only DRAFT requests can be discarded',
      });
    }

    await requestServices.discardDraft(requestDoc);
    return res.status(200).json({
      success: true,
      message: 'Draft discarded successfully',
      data: { _id: requestDoc._id, isDeleted: true, deletedAt: requestDoc.deletedAt },
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!requestServices.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request id',
      });
    }

    const requestDoc = await requestServices.findActiveRequestById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (!isOwner(requestDoc, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you do not own this request',
      });
    }

    if (requestDoc.status !== 'PENDING') {
      return res.status(409).json({
        success: false,
        message: 'Only PENDING requests can be cancelled',
      });
    }

    const cancelled = await requestServices.cancelPendingRequest(requestDoc);
    return res.status(200).json({
      success: true,
      message: 'Request cancelled successfully',
      data: cancelled,
    });
  } catch (error) {
    return next(error);
  }
}

async function decideRequestStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!requestServices.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request id',
      });
    }

    const { status, remarks } = req.body || {};
    if (status !== 'APPROVED' && status !== 'REJECTED') {
      return res.status(400).json({
        success: false,
        message: 'Status must be APPROVED or REJECTED',
      });
    }

    const trimmedRemarks = remarks !== undefined ? String(remarks).trim() : '';
    if (status === 'REJECTED' && !trimmedRemarks) {
      return res.status(400).json({
        success: false,
        message: 'Remarks are required when rejecting a request',
      });
    }

    if (trimmedRemarks.length > 300) {
      return res.status(400).json({
        success: false,
        message: 'Remarks must not exceed 300 characters',
      });
    }

    const requestDoc = await requestServices.findActiveRequestById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (requestDoc.status === 'DRAFT') {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (requestDoc.status !== 'PENDING') {
      return res.status(409).json({
        success: false,
        message: 'Only PENDING requests can be approved or rejected',
      });
    }

    const decided = await requestServices.decidePendingRequest(requestDoc, {
      status,
      remarks: trimmedRemarks,
      reviewerId: req.user._id,
    });

    const message =
      status === 'APPROVED'
        ? 'Request approved successfully'
        : 'Request rejected successfully';

    return res.status(200).json({
      success: true,
      message,
      data: decided,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createRequest,
  getMyRequests,
  getAllRequests,
  getRequestById,
  updateDraftRequest,
  submitDraftRequest,
  discardDraftRequest,
  cancelRequest,
  decideRequestStatus,
};
