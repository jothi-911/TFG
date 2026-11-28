const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { getConfig, updateConfig } = require('../controllers/configController');
const auth = require('../middleware/auth'); // ensure this exists

router.get('/', getConfig);
router.put('/', updateConfig);

router.get('/debug', async (req, res) => {
  try {
    const configs = await mongoose.connection.db.collection('configs').find({}).toArray();
    res.json(configs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Test if an API key is valid
router.post('/test-key', async (req, res) => {
  try {
    const { apiKey, type } = req.body;
    if (!apiKey) return res.status(400).json({ success: false, message: 'No API key provided' });

    if (type === 'gemini') {
      // Test Gemini key
      const fetch = (await import('node-fetch')).default;
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Say OK' }] }] })
      });
      const data = await response.json();
      if (response.ok && data.candidates) {
        return res.json({ success: true, message: '✅ Gemini Key Working!' });
      }
      return res.json({ success: false, message: '❌ Invalid: ' + (data.error?.message || 'Key rejected') });
    }

    // Default: Test Groq key
    const Groq = require('groq-sdk');
    const groq = new Groq({ apiKey });
    const result = await groq.chat.completions.create({
      messages: [{ role: 'user', content: 'Say OK' }],
      model: 'llama-3.1-8b-instant',
      max_tokens: 5
    });
    
    if (result.choices && result.choices.length > 0) {
      return res.json({ success: true, message: '✅ Groq Key Working!' });
    }
    return res.json({ success: false, message: '❌ Key did not return valid response' });
  } catch (error) {
    return res.json({ success: false, message: '❌ Invalid: ' + (error.message || 'Connection failed') });
  }
});

module.exports = router;
