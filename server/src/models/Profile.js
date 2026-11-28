const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    profileId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60
    },
    nameLower: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      maxlength: 60
    },
    passwordHash: {
      type: String,
      select: false
    },
    avatarColor: {
      type: String,
      default: '#0f766e'
    },
    biometricEnabled: {
      type: Boolean,
      default: true
    },
    savedDeals: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    recentSearches: {
      type: [String],
      default: []
    },
    lastLoginAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Profile', profileSchema);
