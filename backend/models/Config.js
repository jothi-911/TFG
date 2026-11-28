const mongoose = require('mongoose');

const configSchema = new mongoose.Schema({
  resume: {
    groqApiKey: { type: String, default: '' },
    model: { type: String, default: 'llama-3.3-70b-versatile' }
  },
  vguard: {
    openaiApiKey: { type: String, default: '' },
    geminiApiKey: { type: String, default: '' },
    ttsApiKey: { type: String, default: '' },
    groqSttApiKey: { type: String, default: '' },
    activeAi: { type: String, default: 'groq' },
    model: { type: String, default: 'llama-3.3-70b-versatile' }
  },
  webgl: {
    groqApiKey: { type: String, default: '' },
    model: { type: String, default: 'llama-3.3-70b-versatile' }
  },
  careerCoach: {
    groqApiKey: { type: String, default: '' },
    model: { type: String, default: 'llama-3.3-70b-versatile' }
  }
}, { timestamps: true });

module.exports = mongoose.model('Config', configSchema);

