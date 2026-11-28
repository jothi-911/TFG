const express = require('express');
const router = express.Router();
const multer = require('multer');
const { processTextQuery, processVoiceQuery, welcomeUser } = require('../controllers/trainingController');

const upload = multer({ storage: multer.memoryStorage() });

router.post('/text-query', processTextQuery);
router.post('/voice-query', upload.single('audio'), processVoiceQuery);
router.get('/welcome', welcomeUser);

module.exports = router;
