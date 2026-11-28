const express = require('express');
const router = express.Router();
const { handleSearch, handleTrending } = require('../controllers/productController');

router.get('/search', handleSearch);
router.post('/compare', handleSearch);
router.get('/trending', handleTrending);

module.exports = router;
