const { execSync } = require('child_process');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

async function extractKeys() {
    console.log("=========================================");
    console.log("🔍 EXTRACTING YOUR API KEYS...");
    console.log("=========================================\n");

    // 1. Extract from MongoDB
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const configs = await mongoose.connection.db.collection('configs').find({}).toArray();
        console.log("--- 🗄️ KEYS FOUND IN MONGODB ---");
        configs.forEach(config => {
            if (config.groqApiKeys && config.groqApiKeys.length > 0) {
                console.log("Database Groq Keys:", config.groqApiKeys);
            }
            if (config.googleTtsApiKey) {
                console.log("Database Google TTS Key:", config.googleTtsApiKey);
            }
        });
        await mongoose.disconnect();
    } catch (e) {
        console.log("Could not check MongoDB:", e.message);
    }

    // 2. Extract from Git History
    try {
        console.log("\n--- 🐙 KEYS FOUND IN GIT HISTORY ---");
        const { spawnSync } = require('child_process');
        // Bypass cmd.exe by spawning git directly
        const result = spawnSync('git', ['log', '-p', '-n', '20'], { cwd: path.join(__dirname, '..'), maxBuffer: 1024 * 1024 * 50 });
        
        if (result.error) {
            console.log("Git error:", result.error.message);
        } else {
            const gitLog = result.stdout.toString();
            const matches = gitLog.match(/gsk_[a-zA-Z0-9]{48,52}/g);
            
            if (matches && matches.length > 0) {
                const uniqueKeys = [...new Set(matches)];
                uniqueKeys.forEach(key => console.log("Found Key:", key));
            } else {
                console.log("No plain text gsk_ keys found in recent git history.");
            }
        }
    } catch (e) {
        console.log("Could not check Git History:", e.message);
    }

    console.log("\n✅ DONE!");
}

extractKeys();
