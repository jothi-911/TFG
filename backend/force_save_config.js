const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const configSchema = new mongoose.Schema({
  resume: { groqApiKey: String, model: String },
  vguard: { openaiApiKey: String, geminiApiKey: String, ttsApiKey: String, groqSttApiKey: String, activeAi: String, model: String },
  webgl: { groqApiKey: String, model: String },
  careerCoach: { groqApiKey: String, model: String }
}, { timestamps: true });

// Avoid overwriting model if already compiled
const Config = mongoose.models.Config || mongoose.model('Config', configSchema);

async function forceUpdate() {
  console.log("=========================================");
  console.log("🚀 FIXING EVERYTHING AUTOMATICALLY...");
  console.log("=========================================\n");

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to Database.");

    let config = await Config.findOne();
    if (!config) {
      config = new Config({});
    }

    // Keys from .env
    const resumeKey = process.env.GROQ_API_KEY || "";
    const vguardKey = process.env.GROQ_STT_KEY || "";
    const webglKey = process.env.MODULE_API_KEY || "";
    const careerCoachKey = process.env.CAREER_COACH_KEY || "";
    const ttsKey = process.env.GOOGLE_TTS_API_KEY || "";

    if (!config.resume) config.resume = {};
    if (!config.careerCoach) config.careerCoach = {};
    if (!config.vguard) config.vguard = {};
    if (!config.webgl) config.webgl = {};

    config.resume.groqApiKey = resumeKey;
    config.resume.model = "llama-3.3-70b-versatile";

    config.careerCoach.groqApiKey = careerCoachKey;
    config.careerCoach.model = "llama-3.3-70b-versatile";

    config.vguard.groqSttApiKey = vguardKey;
    config.vguard.ttsApiKey = ttsKey;
    config.vguard.activeAi = "groq";
    config.vguard.model = "llama-3.3-70b-versatile";

    config.webgl.groqApiKey = webglKey;
    config.webgl.model = "llama-3.3-70b-versatile";

    await config.save();
    console.log("✅ API Keys injected successfully directly into the database!");
    console.log("🎉 You don't need to use the Admin Panel anymore. Everything is saved!");

    mongoose.connection.close();
  } catch (err) {
    console.error("❌ Error:", err);
    mongoose.connection.close();
  }
}

forceUpdate();
