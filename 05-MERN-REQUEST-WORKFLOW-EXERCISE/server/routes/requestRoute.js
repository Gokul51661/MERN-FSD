const express = require('express');
const controller = require('../controller/requestController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// USER routes (define /my BEFORE /:id)
router.post('/', protect, authorizeRoles('USER'), controller.createRequest);
router.get('/my', protect, authorizeRoles('USER'), controller.getMyRequests);

// ADMIN list route
router.get('/', protect, authorizeRoles('ADMIN'), controller.getAllRequests);

// Owner or ADMIN detail route
router.get('/:id', protect, controller.getRequestById);

// USER draft / pending actions
router.patch('/:id', protect, authorizeRoles('USER'), controller.updateDraftRequest);
router.patch(
  '/:id/submit',
  protect,
  authorizeRoles('USER'),
  controller.submitDraftRequest
);
router.delete(
  '/:id',
  protect,
  authorizeRoles('USER'),
  controller.discardDraftRequest
);
router.patch(
  '/:id/cancel',
  protect,
  authorizeRoles('USER'),
  controller.cancelRequest
);

// ADMIN decision route
router.patch(
  '/:id/status',
  protect,
  authorizeRoles('ADMIN'),
  controller.decideRequestStatus
);

module.exports = router;
