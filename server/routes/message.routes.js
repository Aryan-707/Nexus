const express = require('express');
const router = express.Router();
const { sendMessage, getMessages } = require('../controllers/message.controller');
const auth = require('../middleware/auth');

router.use(auth);

router.post('/', sendMessage);
router.get('/:chatId', getMessages);

module.exports = router;
