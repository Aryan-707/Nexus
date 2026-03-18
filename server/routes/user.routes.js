const express = require('express');
const router = express.Router();
const {
  getSuggestions,
  getUserProfile,
  followUser,
  searchUsers,
} = require('../controllers/user.controller');
const auth = require('../middleware/auth');

// All user routes are protected
router.use(auth);

router.get('/suggestions', getSuggestions);
router.get('/search', searchUsers);
router.get('/:id', getUserProfile);
router.put('/:id/follow', followUser);

module.exports = router;
