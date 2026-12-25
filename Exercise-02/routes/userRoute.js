const express = require('express');
const userController = require('../controller/userController');
const { protect, authorizeRoles, ownProfileOrAdmin, validateUserId } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/', protect, authorizeRoles('ADMIN'), userController.listUsers);
router.get('/:id', protect, validateUserId, ownProfileOrAdmin, userController.getUser);
router.patch('/:id', protect, validateUserId, ownProfileOrAdmin, userController.updateUser);
router.delete('/:id', protect, validateUserId, authorizeRoles('ADMIN'), userController.deleteUser);

module.exports = router;
