const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: { type: String, enum: ['player', 'owner', 'admin'], default: 'player' },
    status: { type: String, enum: ['active', 'pending', 'blocked'], default: 'active' }
  },
  { timestamps: true }
);

/** Verify a plaintext password against the stored bcrypt hash. */
userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
