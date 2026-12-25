const express = require('express');
const {
  createUser,
  getUsers,
  getUserById,
  patchUser,
  removeUser,
} = require('../controller/userController');

const router = express.Router();

router.get('/', getUsers);
router.post('/', createUser);
router.get('/:id', getUserById);
router.patch('/:id', patchUser);
router.delete('/:id', removeUser);

module.exports = router;
