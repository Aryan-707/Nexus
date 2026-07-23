const express = require('express');
const router = express.Router();
const { getSuggestions, getUserProfile, followUser } = require('../controllers/user.controller');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/suggestions', getSuggestions);
router.get('/:id', getUserProfile);
router.put('/:id/follow', followUser);

module.exports = router;
