const express = require('express');
const router = express.Router();
const { proxyWebglChat, proxyCareerCoachChat } = require('../controllers/proxyController');
const cors = require('cors');

router.use(cors());

// Aggressively parse all incoming requests to proxy as JSON, because Unity sometimes forgets Content-Type
router.use(express.json({ type: '*/*' }));

// POST /api/proxy/webgl/chat/completions
router.post('/webgl/chat/completions', proxyWebglChat);

// POST /api/proxy/careercoach/chat/completions
router.post('/careercoach/chat/completions', proxyCareerCoachChat);

module.exports = router;
