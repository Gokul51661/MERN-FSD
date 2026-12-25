const User = require('../model/userSchema');

async function registerUser({ name, email, password, age }) {
  const user = new User({
    name,
    email,
    password,
    age,
    role: 'USER',
  });
  await user.save();
  return user;
}

async function loginUser(email, password) {
  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    return { notFound: true };
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return { invalidPassword: true };
  }

  return { user };
}

module.exports = {
  registerUser,
  loginUser,
};
