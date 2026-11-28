const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const Profile = require('../models/Profile');
const { isDBConnected } = require('../config/db');

const MAX_RECENT_SEARCHES = 8;
const BCRYPT_SALT_ROUNDS = 10;

function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || secret === 'your_jwt_secret_here') {
    throw new Error('JWT_SECRET is not configured. Add JWT_SECRET to server/.env.');
  }
  return secret;
}

function signAuthToken(doc) {
  return jwt.sign(
    { id: doc._id, profileId: doc.profileId },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function ensureDB(res) {
  if (!isDBConnected()) {
    res.status(503).json({
      success: false,
      error: 'MongoDB is not connected. Please ensure MongoDB is running and MONGODB_URI is configured.'
    });
    return false;
  }
  return true;
}

function getDealKey(item) {
  return item?.id || item?.link || `${item?.platform || ''}-${item?.title || ''}`;
}

function formatProfileSummary(doc) {
  return {
    profileId: doc.profileId,
    name: doc.name,
    avatarColor: doc.avatarColor,
    biometricEnabled: doc.biometricEnabled,
    savedDealsCount: Array.isArray(doc.savedDeals) ? doc.savedDeals.length : 0,
    recentSearchesCount: Array.isArray(doc.recentSearches) ? doc.recentSearches.length : 0,
    lastLoginAt: doc.lastLoginAt,
    createdAt: doc.createdAt
  };
}

async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(password, storedHash);
  }
  if (!storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function formatProfileFull(doc) {
  return {
    profileId: doc.profileId,
    name: doc.name,
    avatarColor: doc.avatarColor,
    biometricEnabled: doc.biometricEnabled,
    savedDeals: Array.isArray(doc.savedDeals) ? doc.savedDeals : [],
    recentSearches: Array.isArray(doc.recentSearches) ? doc.recentSearches : [],
    lastLoginAt: doc.lastLoginAt,
    createdAt: doc.createdAt
  };
}

exports.signupProfile = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const { name, password, avatarColor, biometricEnabled } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanName) {
      return res.status(400).json({
        success: false,
        error: 'Display name is required.'
      });
    }
    if (rawPassword.length < 4) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 4 characters.'
      });
    }

    const nameLower = cleanName.toLowerCase();
    const existing = await Profile.findOne({ nameLower });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'An account with this name already exists. Please log in.'
      });
    }

    const newId = `prof_${crypto.randomBytes(6).toString('hex')}`;
    const hashedPassword = await hashPassword(rawPassword);
    const created = await Profile.create({
      profileId: newId,
      name: cleanName.slice(0, 60),
      nameLower: nameLower.slice(0, 60),
      passwordHash: hashedPassword,
      avatarColor: typeof avatarColor === 'string' && avatarColor ? avatarColor : '#0f766e',
      biometricEnabled: biometricEnabled !== undefined ? Boolean(biometricEnabled) : true,
      savedDeals: [],
      recentSearches: [],
      lastLoginAt: new Date()
    });

    const token = signAuthToken(created);

    return res.status(201).json({
      success: true,
      token,
      data: formatProfileFull(created)
    });
  } catch (err) {
    console.error('signupProfile error:', err);
    res.status(500).json({ success: false, error: 'Failed to create account' });
  }
};

exports.loginProfile = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const { name, password } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanName || !rawPassword) {
      return res.status(400).json({
        success: false,
        error: 'Display name and password are required.'
      });
    }

    const existing = await Profile.findOne({ nameLower: cleanName.toLowerCase() }).select('+passwordHash');
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: 'Account not found. Please sign up first.'
      });
    }

    if (!(await verifyPassword(rawPassword, existing.passwordHash))) {
      return res.status(401).json({
        success: false,
        error: 'Incorrect password.'
      });
    }

    existing.lastLoginAt = new Date();
    await existing.save();

    const token = signAuthToken(existing);

    return res.json({
      success: true,
      token,
      data: formatProfileFull(existing)
    });
  } catch (err) {
    console.error('loginProfile error:', err);
    res.status(500).json({ success: false, error: 'Failed to log in' });
  }
};

exports.listProfiles = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const profiles = await Profile.find({})
      .sort({ lastLoginAt: -1 })
      .select('profileId name avatarColor biometricEnabled savedDeals recentSearches lastLoginAt createdAt')
      .lean();

    res.json({
      success: true,
      data: profiles.map(formatProfileSummary)
    });
  } catch (err) {
    console.error('listProfiles error:', err);
    res.status(500).json({ success: false, error: 'Failed to list profiles' });
  }
};

exports.authenticateOrCreateProfile = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const { profileId, name, avatarColor, biometricEnabled } = req.body || {};

    if (profileId) {
      const existing = await Profile.findOneAndUpdate(
        { profileId: String(profileId).trim() },
        { $set: { lastLoginAt: new Date() } },
        { new: true }
      );
      if (existing) {
        return res.json({
          success: true,
          data: formatProfileFull(existing)
        });
      }
    }

    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) {
      return res.status(400).json({
        success: false,
        error: 'Profile name is required to create a new profile.'
      });
    }

    const newId = profileId
      ? String(profileId).trim()
      : `prof_${crypto.randomBytes(6).toString('hex')}`;

    const created = await Profile.create({
      profileId: newId,
      name: cleanName.slice(0, 60),
      avatarColor: typeof avatarColor === 'string' && avatarColor ? avatarColor : '#0f766e',
      biometricEnabled: biometricEnabled !== undefined ? Boolean(biometricEnabled) : true,
      savedDeals: [],
      recentSearches: [],
      lastLoginAt: new Date()
    });

    return res.status(201).json({
      success: true,
      data: formatProfileFull(created)
    });
  } catch (err) {
    console.error('authenticateOrCreateProfile error:', err);
    res.status(500).json({ success: false, error: 'Failed to authenticate or create profile' });
  }
};

exports.getProfile = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const profile = await Profile.findOne({ profileId: req.params.profileId });
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }
    res.json({ success: true, data: formatProfileFull(profile) });
  } catch (err) {
    console.error('getProfile error:', err);
    res.status(500).json({ success: false, error: 'Failed to load profile' });
  }
};

exports.updateProfile = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const updates = {};
    const { name, avatarColor, biometricEnabled, savedDeals, recentSearches } = req.body || {};

    if (typeof name === 'string' && name.trim()) {
      updates.name = name.trim().slice(0, 60);
    }
    if (typeof avatarColor === 'string' && avatarColor.trim()) {
      updates.avatarColor = avatarColor.trim();
    }
    if (typeof biometricEnabled === 'boolean') {
      updates.biometricEnabled = biometricEnabled;
    }
    if (Array.isArray(savedDeals)) {
      updates.savedDeals = savedDeals;
    }
    if (Array.isArray(recentSearches)) {
      updates.recentSearches = recentSearches.slice(0, MAX_RECENT_SEARCHES);
    }

    const updated = await Profile.findOneAndUpdate(
      { profileId: req.params.profileId },
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }

    res.json({ success: true, data: formatProfileFull(updated) });
  } catch (err) {
    console.error('updateProfile error:', err);
    res.status(500).json({ success: false, error: 'Failed to update profile' });
  }
};

exports.toggleSavedDeal = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const { deal } = req.body || {};
    if (!deal || typeof deal !== 'object') {
      return res.status(400).json({ success: false, error: 'Deal payload is required' });
    }

    const profile = await Profile.findOne({ profileId: req.params.profileId });
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }

    const key = getDealKey(deal);
    const current = Array.isArray(profile.savedDeals) ? profile.savedDeals : [];
    const existingIndex = current.findIndex((item) => getDealKey(item) === key);

    if (existingIndex >= 0) {
      profile.savedDeals = current.filter((_, idx) => idx !== existingIndex);
    } else {
      profile.savedDeals = [{ ...deal, savedAt: deal.savedAt || new Date().toISOString() }, ...current];
    }

    await profile.save();
    res.json({ success: true, data: profile.savedDeals });
  } catch (err) {
    console.error('toggleSavedDeal error:', err);
    res.status(500).json({ success: false, error: 'Failed to toggle saved deal' });
  }
};

exports.addRecentSearch = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const clean = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!clean) {
      return res.status(400).json({ success: false, error: 'Search query is required' });
    }

    const profile = await Profile.findOne({ profileId: req.params.profileId });
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }

    const lower = clean.toLowerCase();
    const filtered = (profile.recentSearches || []).filter((item) => item.toLowerCase() !== lower);
    profile.recentSearches = [clean, ...filtered].slice(0, MAX_RECENT_SEARCHES);

    await profile.save();
    res.json({ success: true, data: profile.recentSearches });
  } catch (err) {
    console.error('addRecentSearch error:', err);
    res.status(500).json({ success: false, error: 'Failed to save recent search' });
  }
};

exports.clearRecentSearches = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const profile = await Profile.findOneAndUpdate(
      { profileId: req.params.profileId },
      { $set: { recentSearches: [] } },
      { new: true }
    );
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }
    res.json({ success: true, data: [] });
  } catch (err) {
    console.error('clearRecentSearches error:', err);
    res.status(500).json({ success: false, error: 'Failed to clear recent searches' });
  }
};

exports.deleteProfile = async (req, res) => {
  if (!ensureDB(res)) return;
  try {
    const deleted = await Profile.findOneAndDelete({ profileId: req.params.profileId });
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('deleteProfile error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete profile' });
  }
};
