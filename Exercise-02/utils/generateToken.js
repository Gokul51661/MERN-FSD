const jwt = require('jsonwebtoken');

function cookieMaxAge(expiresIn = process.env.JWT_EXPIRES_IN || '1d') {
  if (typeof expiresIn === 'number') return expiresIn * 1000;
  const match = /^\s*(\d+)\s*(s|m|h|d|w)?\s*$/i.exec(String(expiresIn));
  if (!match) throw new Error('JWT_EXPIRES_IN must be a number or a duration such as 1d');
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000 };
  return Number(match[1]) * units[(match[2] || 's').toLowerCase()];
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: cookieMaxAge()
  };
}

function generateToken(userId) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';
  return jwt.sign({}, process.env.JWT_SECRET, { subject: String(userId), expiresIn });
}

module.exports = { generateToken, cookieOptions, cookieMaxAge };
