const User = require('../model/userSchema');

async function register(data) {
  const user = new User({ name: data.name, email: data.email, password: data.password, age: data.age, role: 'USER' });
  await user.save();
  return user;
}

async function login(email, password) {
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user) return { missingUser: true };
  if (!(await user.comparePassword(password))) return { incorrectPassword: true };
  return { user };
}

module.exports = { register, login };
