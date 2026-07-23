const express = require('express');
const router = express.Router();
const { createStory, getStories, deleteStory } = require('../controllers/story.controller');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/', getStories);
router.post('/', createStory);
router.delete('/:id', deleteStory);

module.exports = router;
