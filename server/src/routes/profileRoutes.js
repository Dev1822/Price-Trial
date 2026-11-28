const express = require('express');
const router = express.Router();
const {
  listProfiles,
  authenticateOrCreateProfile,
  signupProfile,
  loginProfile,
  getProfile,
  updateProfile,
  toggleSavedDeal,
  addRecentSearch,
  clearRecentSearches,
  deleteProfile
} = require('../controllers/profileController');

router.get('/', listProfiles);
router.post('/register', signupProfile);
router.post('/signup', signupProfile);
router.post('/login', loginProfile);
router.post('/auth', authenticateOrCreateProfile);
router.get('/:profileId', getProfile);
router.patch('/:profileId', updateProfile);
router.delete('/:profileId', deleteProfile);
router.post('/:profileId/saved-deals/toggle', toggleSavedDeal);
router.post('/:profileId/recent-searches', addRecentSearch);
router.delete('/:profileId/recent-searches', clearRecentSearches);

module.exports = router;
