const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../model/userSchema');
const { EMAIL_REGEX, VALID_ROLES } = require('../model/userSchema');
const { AppError } = require('../middleware/errorMiddleware');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const ALLOWED_FIELDS = new Set(['name', 'email', 'password', 'age', 'role']);
const SALT_ROUNDS = 10;

const sanitizeUser = (userDoc) => {
  if (!userDoc) return null;
  const userObj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete userObj.password;
  delete userObj.__v;
  return userObj;
};

const validateObjectId = (id) => {
  if (!id || typeof id !== 'string' || !OBJECT_ID_REGEX.test(id) || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'Validation failed', ['Invalid user ID format']);
  }
};

const validatePassword = (password) => {
  const errors = [];

  if (typeof password !== 'string' || password.length === 0) {
    errors.push('Password is required');
    return errors;
  }

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return errors;
};

const validateUserPayload = (payload, { isUpdate = false } = {}) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(400, 'Validation failed', ['Request body must be a valid JSON object']);
  }

  const keys = Object.keys(payload);

  if (isUpdate && keys.length === 0) {
    throw new AppError(400, 'Validation failed', ['Request body cannot be empty']);
  }

  const errors = [];
  const cleanData = {};

  for (const key of keys) {
    if (!ALLOWED_FIELDS.has(key)) {
      errors.push(`Field '${key}' is not allowed`);
    }
  }

  // Name validation
  if (!isUpdate || Object.prototype.hasOwnProperty.call(payload, 'name')) {
    if (typeof payload.name !== 'string' || payload.name.trim().length === 0) {
      errors.push('Name is required and cannot be empty');
    } else {
      cleanData.name = payload.name.trim();
    }
  }

  // Email validation
  if (!isUpdate || Object.prototype.hasOwnProperty.call(payload, 'email')) {
    if (typeof payload.email !== 'string' || payload.email.trim().length === 0) {
      errors.push('Email is required');
    } else {
      const normalizedEmail = payload.email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        errors.push('Please provide a valid email address');
      } else {
        cleanData.email = normalizedEmail;
      }
    }
  }

  // Password validation
  if (!isUpdate || Object.prototype.hasOwnProperty.call(payload, 'password')) {
    const passwordErrors = validatePassword(payload.password);
    if (passwordErrors.length > 0) {
      errors.push(...passwordErrors);
    } else {
      cleanData.password = payload.password;
    }
  }

  // Age validation
  if (!isUpdate || Object.prototype.hasOwnProperty.call(payload, 'age')) {
    if (payload.age === undefined || payload.age === null || payload.age === '') {
      errors.push('Age is required');
    } else if (typeof payload.age === 'boolean' || Array.isArray(payload.age)) {
      errors.push('Age must be a valid number');
    } else {
      const parsedAge = Number(payload.age);
      if (!Number.isFinite(parsedAge)) {
        errors.push('Age must be a valid number');
      } else if (parsedAge < 18) {
        errors.push('Age must be 18 or above');
      } else {
        cleanData.age = parsedAge;
      }
    }
  }

  // Role validation
  if (Object.prototype.hasOwnProperty.call(payload, 'role')) {
    if (typeof payload.role !== 'string' || !VALID_ROLES.includes(payload.role)) {
      errors.push('Role must be either USER or ADMIN');
    } else {
      cleanData.role = payload.role;
    }
  } else if (!isUpdate) {
    cleanData.role = 'USER';
  }

  if (errors.length > 0) {
    throw new AppError(400, 'Validation failed', errors);
  }

  return cleanData;
};

const addUser = async (payload) => {
  const validatedData = validateUserPayload(payload, { isUpdate: false });

  const existingUser = await User.findOne({ email: validatedData.email }).lean();
  if (existingUser) {
    throw new AppError(409, 'Email already exists');
  }

  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hashedPassword = await bcrypt.hash(validatedData.password, salt);

  const createdUser = await User.create({
    ...validatedData,
    password: hashedPassword,
  });

  return sanitizeUser(createdUser);
};

const getAllUsers = async (filters = {}) => {
  const query = {};

  if (filters.role && VALID_ROLES.includes(String(filters.role).toUpperCase())) {
    query.role = String(filters.role).toUpperCase();
  }

  if (filters.search && typeof filters.search === 'string' && filters.search.trim().length > 0) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(query).select('-password').sort({ createdAt: -1 });
  return users.map(sanitizeUser);
};

const getAUser = async (id) => {
  validateObjectId(id);

  const user = await User.findById(id).select('-password');
  if (!user) {
    throw new AppError(404, 'User not found');
  }

  return sanitizeUser(user);
};

const updateUser = async (id, payload) => {
  validateObjectId(id);
  const validatedData = validateUserPayload(payload, { isUpdate: true });

  const existingUser = await User.findById(id).select('-password');
  if (!existingUser) {
    throw new AppError(404, 'User not found');
  }

  if (validatedData.email && validatedData.email !== existingUser.email) {
    const duplicateUser = await User.findOne({
      email: validatedData.email,
      _id: { $ne: id },
    }).lean();

    if (duplicateUser) {
      throw new AppError(409, 'Email already exists');
    }
  }

  if (validatedData.password) {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    validatedData.password = await bcrypt.hash(validatedData.password, salt);
  }

  const updatedUser = await User.findByIdAndUpdate(
    id,
    { $set: validatedData },
    {
      new: true,
      runValidators: true,
    }
  ).select('-password');

  if (!updatedUser) {
    throw new AppError(404, 'User not found');
  }

  return sanitizeUser(updatedUser);
};

const deleteUser = async (id) => {
  validateObjectId(id);

  const deletedUser = await User.findByIdAndDelete(id).select('-password');
  if (!deletedUser) {
    throw new AppError(404, 'User not found');
  }

  return sanitizeUser(deletedUser);
};

module.exports = {
  addUser,
  getAllUsers,
  getAUser,
  updateUser,
  deleteUser,
  validatePassword,
  validateUserPayload,
  validateObjectId,
};
