const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function scanGitObjects() {
    console.log("=========================================");
    console.log("🔍 SCANNING GIT HISTORY (PURE JS)...");
    console.log("=========================================\n");

    const gitObjectsDir = path.join(__dirname, '..', '.git', 'objects');
    
    if (!fs.existsSync(gitObjectsDir)) {
        console.log("No .git/objects directory found!");
        return;
    }

    const uniqueKeys = new Set();
    const subdirs = fs.readdirSync(gitObjectsDir);

    for (const subdir of subdirs) {
        // Skip info and pack directories for simplicity, mostly blobs are in 2-char dirs
        if (subdir.length !== 2) continue; 
        
        const dirPath = path.join(gitObjectsDir, subdir);
        const files = fs.readdirSync(dirPath);
        
        for (const file of files) {
            const filePath = path.join(dirPath, file);
            try {
                const compressed = fs.readFileSync(filePath);
                const decompressed = zlib.inflateSync(compressed);
                const content = decompressed.toString('utf8');
                
                // Find anything that looks like a Groq key (gsk_...)
                // We'll also check for OpenAI (sk-...) and Gemini (AIza...)
                const groqMatches = content.match(/gsk_[a-zA-Z0-9]{48,52}/g);
                const geminiMatches = content.match(/AIza[a-zA-Z0-9_\\-]{35}/g);
                
                if (groqMatches) {
                    groqMatches.forEach(k => uniqueKeys.add(k));
                }
                if (geminiMatches) {
                    geminiMatches.forEach(k => uniqueKeys.add(k));
                }
            } catch (e) {
                // Ignore inflation errors (some might not be zlib or valid utf8)
            }
        }
    }

    console.log(`Found ${uniqueKeys.size} API keys in your Git history!\n`);
    Array.from(uniqueKeys).forEach(key => console.log("🔑 " + key));
    
    console.log("\n✅ DONE!");
}

scanGitObjects();
