const jwt = require('jsonwebtoken');

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function generateToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  return jwt.sign({ id: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: ONE_DAY_MS,
  };
}

module.exports = {
  generateToken,
  getCookieOptions,
  ONE_DAY_MS,
};
