const Config = require('../models/Config');
const mongoose = require('mongoose');
const getOrCreateConfig = async () => {
  let config = await Config.findOne();
  if (!config) {
    config = new Config({});
    await config.save();
  }

  // --- AUTOMATIC MIGRATION ---
  try {
    let needsSave = false;
    // We must fetch raw from DB because Mongoose hides fields not in the current schema
    const rawConfig = await mongoose.connection.db.collection('configs').findOne({ _id: config._id });
    
    if (rawConfig) {
      const oldGroqApiKeys = rawConfig.groqApiKeys;
      const oldGoogleTts = rawConfig.googleTtsApiKey;
      
      if (oldGroqApiKeys && oldGroqApiKeys.length > 0) {
        const oldKey = oldGroqApiKeys[0];
        if (!config.resume.groqApiKey) { config.resume.groqApiKey = oldKey; needsSave = true; }
        if (!config.vguard.groqSttApiKey) { config.vguard.groqSttApiKey = oldKey; needsSave = true; }
        if (!config.webgl.groqApiKey) { config.webgl.groqApiKey = oldKey; needsSave = true; }
        if (!config.careerCoach.groqApiKey) { config.careerCoach.groqApiKey = oldKey; needsSave = true; }
        
        // Remove from raw DB so we don't migrate again
        await mongoose.connection.db.collection('configs').updateOne(
          { _id: config._id },
          { $unset: { groqApiKeys: "", activeModel: "" } }
        );
      }
      
      if (oldGoogleTts) {
        if (!config.vguard.ttsApiKey) { config.vguard.ttsApiKey = oldGoogleTts; needsSave = true; }
        await mongoose.connection.db.collection('configs').updateOne(
          { _id: config._id },
          { $unset: { googleTtsApiKey: "" } }
        );
      }

      if (needsSave) {
        await config.save();
      }
    }

    // --- SYNC WITH .ENV IF DEFINED ---
    let envSynced = false;
    if (process.env.GROQ_STT_KEY && config.vguard && config.vguard.groqSttApiKey !== process.env.GROQ_STT_KEY) {
      config.vguard.groqSttApiKey = process.env.GROQ_STT_KEY;
      envSynced = true;
    }
    if (process.env.GROQ_API_KEY && config.resume && config.resume.groqApiKey !== process.env.GROQ_API_KEY) {
      config.resume.groqApiKey = process.env.GROQ_API_KEY;
      envSynced = true;
    }
    if (process.env.MODULE_API_KEY && config.webgl && config.webgl.groqApiKey !== process.env.MODULE_API_KEY) {
      config.webgl.groqApiKey = process.env.MODULE_API_KEY;
      envSynced = true;
    }
    if (process.env.CAREER_COACH_KEY && config.careerCoach && config.careerCoach.groqApiKey !== process.env.CAREER_COACH_KEY) {
      config.careerCoach.groqApiKey = process.env.CAREER_COACH_KEY;
      envSynced = true;
    }
    if (process.env.GOOGLE_TTS_API_KEY && config.vguard && config.vguard.ttsApiKey !== process.env.GOOGLE_TTS_API_KEY) {
      config.vguard.ttsApiKey = process.env.GOOGLE_TTS_API_KEY;
      envSynced = true;
    }
    if (envSynced) {
      await config.save();
    }
  } catch (err) {
    console.error("Migration error:", err);
  }
  // ---------------------------

  return config;
};

// GET /api/config
const getConfig = async (req, res) => {
  try {
    const config = await getOrCreateConfig();
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUT /api/config
const updateConfig = async (req, res) => {
  try {
    const { resume, vguard, webgl, careerCoach } = req.body;
    let config = await getOrCreateConfig();

    if (resume) Object.assign(config.resume, resume);
    if (vguard) Object.assign(config.vguard, vguard);
    if (webgl) Object.assign(config.webgl, webgl);
    if (careerCoach) Object.assign(config.careerCoach, careerCoach);

    await config.save();
    res.json({ message: 'Configuration updated successfully', config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getConfig,
  updateConfig,
  getOrCreateConfig
};
