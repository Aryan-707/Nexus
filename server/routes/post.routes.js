const express = require('express');
const router = express.Router();
const {
  createPost,
  getFeed,
  likePost,
  commentOnPost,
  deletePost,
} = require('../controllers/post.controller');
const auth = require('../middleware/auth');

router.use(auth);

router.post('/', createPost);
router.get('/feed', getFeed);
router.put('/:id/like', likePost);
router.post('/:id/comment', commentOnPost);
router.delete('/:id', deletePost);

module.exports = router;
