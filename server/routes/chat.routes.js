const express = require('express');
const router = express.Router();
const { createChat, getUserChats } = require('../controllers/chat.controller');
const auth = require('../middleware/auth');

router.use(auth);

router.post('/', createChat);
router.get('/', getUserChats);

module.exports = router;
