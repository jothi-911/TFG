const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Groq = require('groq-sdk');
const { getOrCreateConfig } = require('./configController');

async function generateTTS(text, langCode, voiceGender = 'male') {
    const log = (msg) => {
        try {
            fs.appendFileSync('c:\\Users\\anany\\Metaverse\\tts_debug.log', `[${new Date().toISOString()}] ${msg}\n`);
        } catch (e) {}
    };

    log(`Starting TTS generation. Text: "${text}". Language Code: "${langCode}". Gender: "${voiceGender}"`);

    const config = await getOrCreateConfig();
    let TTS_KEY = config.vguard?.ttsApiKey;
    log(`Configured Google TTS Key: "${TTS_KEY || 'none'}"`);

    if (!TTS_KEY || !TTS_KEY.startsWith('AIza')) {
        log(`No valid key in config, trying env/default`);
        TTS_KEY = process.env.GOOGLE_TTS_API_KEY || 'AIzaSyDu2tIG5NhNBVJibuKBWvJc6Q9_pkfXNNI';
    }

    const fetch = (await import('node-fetch')).default || global.fetch;
    const audioDir = path.join(__dirname, '../../public/audio');
    if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });
    const filename = `${uuidv4()}.mp3`;
    const outputPath = path.join(audioDir, filename);

    if (TTS_KEY && TTS_KEY.trim() !== '') {
        // Use Official Google Cloud TTS
        let voiceName = 'en-IN-Standard-B'; // Default Male
        const isFemale = voiceGender === 'female';

        if (langCode.startsWith('ta')) {
            voiceName = isFemale ? 'ta-IN-Standard-A' : 'ta-IN-Standard-B';
        } else if (langCode.startsWith('ml')) {
            voiceName = isFemale ? 'ml-IN-Standard-A' : 'ml-IN-Standard-B';
        } else if (langCode.startsWith('hi')) {
            voiceName = isFemale ? 'hi-IN-Standard-A' : 'hi-IN-Standard-B';
        } else {
            voiceName = isFemale ? 'en-IN-Standard-A' : 'en-IN-Standard-B';
        }

        log(`Attempting Google Cloud TTS. Voice: "${voiceName}". Target Language Code: "${langCode}"`);

        try {
            // Align language code with voice name to prevent 400 Bad Request
            const alignedLangCode = voiceName.substring(0, 5); // e.g. en-IN, ta-IN, ml-IN, hi-IN
            log(`Aligning languageCode to "${alignedLangCode}" to match voice "${voiceName}"`);

            const response = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${TTS_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    input: { text },
                    voice: { languageCode: alignedLangCode, name: voiceName },
                    audioConfig: { audioEncoding: 'MP3' }
                })
            });

            if (!response.ok) {
                const errBody = await response.text();
                log(`Google Cloud TTS API Error: ${response.status} - ${errBody}`);
                throw new Error('TTS failed: ' + response.statusText);
            }
            const data = await response.json();
            fs.writeFileSync(outputPath, Buffer.from(data.audioContent, 'base64'));
            log(`Google Cloud TTS Success! Audio written to ${filename}`);
            return `/audio/${filename}`;
        } catch (cloudError) {
            log(`Google Cloud TTS Exception: ${cloudError.message}`);
        }
    }

    // Safe Fallback 1: OpenAI TTS (High Quality, since user has an OPENAI_API_KEY)
    try {
        const openaiKey = config.vguard?.openaiApiKey || process.env.OPENAI_API_KEY;
        log(`Configured OpenAI API Key: "${openaiKey || 'none'}"`);
        if (openaiKey && openaiKey.startsWith('sk-')) {
            const voice = voiceGender === 'female' ? 'shimmer' : 'onyx';
            log(`Attempting OpenAI TTS. Voice: "${voice}"`);
            const response = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${openaiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'tts-1',
                    input: text.trim(),
                    voice: voice
                })
            });
            if (response.ok) {
                const arrayBuffer = await response.arrayBuffer();
                fs.writeFileSync(outputPath, Buffer.from(arrayBuffer));
                log(`OpenAI TTS Success! Audio written to ${filename}`);
                return `/audio/${filename}`;
            } else {
                const errText = await response.text();
                log(`OpenAI TTS API Error: ${response.status} - ${errText}`);
            }
        } else {
            log(`OpenAI TTS Skipped: No valid sk- key found`);
        }
    } catch (openAiError) {
        log(`OpenAI TTS Exception: ${openAiError.message}`);
    }

    // Safe Fallback 2: TikTok TTS free voices (mainly male for English)
    try {
        if (langCode.startsWith('en')) {
            const tiktokVoice = voiceGender === 'female' ? 'en_us_001' : 'en_us_006';
            log(`Attempting TikTok TTS. Voice: "${tiktokVoice}"`);
            const response = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: text.trim(),
                    voice: tiktokVoice
                })
            });
            if (response.ok) {
                const result = await response.json();
                if (result.success && result.data) {
                    fs.writeFileSync(outputPath, Buffer.from(result.data, 'base64'));
                    log(`TikTok TTS Success! Audio written to ${filename}`);
                    return `/audio/${filename}`;
                } else {
                    log(`TikTok TTS API error: ${JSON.stringify(result)}`);
                }
            } else {
                log(`TikTok TTS HTTP error: ${response.status}`);
            }
        } else {
            log(`TikTok TTS skipped: non-English language code "${langCode}"`);
        }
    } catch (tiktokError) {
        log(`TikTok TTS Exception: ${tiktokError.message}`);
    }

    // FINAL Failsafe: Google Translate Free TTS (Guaranteed to work in all languages)
    try {
        log(`Attempting Google Translate Free TTS Failsafe`);
        const targetTl = (langCode || 'en').substring(0, 2).toLowerCase();
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text.trim())}&tl=${targetTl}&client=tw-ob`;
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });
        if (!response.ok) throw new Error('Google Translate TTS failed: ' + response.statusText);
        const arrayBuffer = await response.arrayBuffer();
        fs.writeFileSync(outputPath, Buffer.from(arrayBuffer));
        log(`Google Translate Free TTS Success (${targetTl})! Audio written to ${filename}`);
        return `/audio/${filename}`;
    } catch (fallbackError) {
        log(`Google Translate Free TTS Exception: ${fallbackError.message}`);
        throw fallbackError;
    }
}

async function retrieveContext(query) {
    // Replaced OpenAI and Pinecone with a static knowledge base to save API usage!
    return `
V-Guard offers a variety of premium fans including Ceiling Fans, Pedestal Fans, Wall Fans, and Exhaust Fans.
V-Guard Water Heaters come with advanced safety features and energy-efficient heating.
V-Guard Stabilizers are known for protecting appliances from voltage fluctuations.
V-Guard Wires and Cables are made with 99.97% pure copper for high conductivity.
V-Guard Inverters provide long-lasting power backup with smart battery management.
`;
}

async function processCoreLogic(query, voiceGender = 'male', targetLanguage = 'auto') {
    const context = await retrieveContext(query);
    
    let langInstruction = "Respond in the EXACT same language the user asked the question in (e.g. Tamil, Malayalam, English, Hindi).";
    let defaultLangCode = "en-IN";

    if (targetLanguage && targetLanguage.startsWith('ta')) {
        langInstruction = "The user has explicitly selected TAMIL (தமிழ்). You MUST respond strictly in fluent, natural spoken Tamil (தமிழ்). Keep brand and model names in English (e.g. V-Guard, INSIGHT-G, BLDC, BEE, RPM). Output JSON with language_code: 'ta-IN'.";
        defaultLangCode = "ta-IN";
    } else if (targetLanguage && targetLanguage.startsWith('hi')) {
        langInstruction = "The user has explicitly selected HINDI (हिंदी). You MUST respond in Hindi. Output JSON with language_code: 'hi-IN'.";
        defaultLangCode = "hi-IN";
    } else if (targetLanguage && targetLanguage.startsWith('ml')) {
        langInstruction = "The user has explicitly selected MALAYALAM (മലയാളം). You MUST respond in Malayalam. Output JSON with language_code: 'ml-IN'.";
        defaultLangCode = "ml-IN";
    }

    const systemPrompt = `
You are a helpful V-Guard Fan training assistant.
Answer the user's question accurately using ONLY the provided context. 
If the context doesn't contain the answer, say you don't know based on V-Guard documentation.
${langInstruction}
Keep your response concise (max 2 sentences) because it will be spoken by a 3D avatar.

Context:
${context}

You MUST output your response in JSON format like this:
{
  "response": "Your actual answer",
  "language_code": "${defaultLangCode}"
}
`;

    const config = await getOrCreateConfig();
    const vConfig = config.vguard || {};
    const activeAi = vConfig.activeAi || 'groq';
    let chatContent = '';

    const fetch = (await import('node-fetch')).default || global.fetch;

    if (activeAi === 'gemini') {
        const geminiKey = vConfig.geminiApiKey || process.env.GEMINI_API_KEY;
        const model = vConfig.model || 'gemini-2.0-flash';
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: systemPrompt + '\n\nUser: ' + query }] }],
                generationConfig: { responseMimeType: 'application/json' }
            })
        });
        const data = await response.json();
        chatContent = data.candidates[0].content.parts[0].text;
    } else if (activeAi === 'openai') {
        const openaiKey = vConfig.openaiApiKey || process.env.OPENAI_API_KEY;
        const model = vConfig.model || 'gpt-4o-mini';
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${openaiKey}` },
            body: JSON.stringify({
                messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: query }],
                model: model,
                response_format: { type: 'json_object' }
            })
        });
        const data = await response.json();
        chatContent = data.choices[0].message.content;
    } else {
        // Default to Groq
        const groqKey = process.env.GROQ_STT_KEY || vConfig.groqSttApiKey || process.env.GROQ_API_KEY;
        let model = vConfig.model || 'llama-3.3-70b-versatile';
        const groq = new Groq({ apiKey: groqKey });
        
        try {
            const chatCompletion = await groq.chat.completions.create({
                messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: query }],
                model: model,
                response_format: { type: 'json_object' }
            });
            chatContent = chatCompletion.choices[0].message.content;
        } catch (groqErr) {
            // If the key doesn't have access to llama-3.3 or hits rate limits, fallback to other available models
            const fallbackModels = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
            let succeeded = false;
            for (const fbModel of fallbackModels) {
                try {
                    const chatCompletion = await groq.chat.completions.create({
                        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: query }],
                        model: fbModel,
                        max_tokens: fbModel.startsWith('qwen') ? 500 : 1000,
                        response_format: { type: 'json_object' }
                    });
                    chatContent = chatCompletion.choices[0].message.content;
                    succeeded = true;
                    break;
                } catch (fbErr) {
                    console.warn(`Fallback model ${fbModel} failed:`, fbErr.message);
                }
            }
            if (!succeeded) {
                throw groqErr;
            }
        }
    }

    let responseText = "";
    let langCode = 'en-IN';
    try {
        let cleanContent = chatContent ? chatContent.trim() : "";
        if (cleanContent.startsWith('```')) {
            cleanContent = cleanContent.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
        }
        const parsed = JSON.parse(cleanContent);
        responseText = parsed.response || cleanContent;
        langCode = parsed.language_code || 'en-IN';
    } catch (parseErr) {
        responseText = (chatContent || "").trim();
    }
    
    let audioUrl = null;
    try {
        audioUrl = await generateTTS(responseText, langCode, voiceGender);
    } catch (e) {
        console.error("TTS Error:", e);
    }

    return {
        response_text: responseText,
        audio_url: audioUrl,
        detected_language: langCode
    };
}

const processTextQuery = async (req, res) => {
    try {
        const { query, voice_gender, language } = req.body;
        if (!query) return res.status(400).json({ error: "Missing query" });
        const result = await processCoreLogic(query, voice_gender || 'male', language || 'auto');
        res.json({ ...result, transcript: query });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const processVoiceQuery = async (req, res) => {
    let tempPath = null;
    try {
        if (!req.file) return res.status(400).json({ error: "No audio file uploaded" });
        const reqLanguage = req.body.language || 'auto';
        
        // Write buffer to temp file for Groq STT
        tempPath = path.join(__dirname, `temp_${uuidv4()}.webm`);
        fs.writeFileSync(tempPath, req.file.buffer);

        const config = await getOrCreateConfig();
        const GROQ_STT_KEY = process.env.GROQ_STT_KEY || config.vguard?.groqSttApiKey || process.env.GROQ_API_KEY;
        const groq = new Groq({ apiKey: GROQ_STT_KEY });
        
        const sttOptions = {
            file: fs.createReadStream(tempPath),
            model: "whisper-large-v3",
            response_format: "json",
            prompt: "V-Guard, BLDC fan, ceiling fan, product, category, motor, inverter, remote, warranty, model, price, rating, INSIGHT-G, ENVIRO, GLADO, FINESTA, AIRHEW, ROMANZA, HUSHER, VEEMAGIK, konjam product category solla mudiyuma, BLDC fan price enna, ceiling fan specifications, fan models list pannga."
        };
        if (reqLanguage && reqLanguage !== 'auto') {
            sttOptions.language = reqLanguage.substring(0, 2).toLowerCase();
        }

        const transcription = await groq.audio.transcriptions.create(sttOptions);

        const transcript = transcription.text;
        const voice_gender = req.body.voice_gender || 'male';
        const result = await processCoreLogic(transcript, voice_gender, reqLanguage);
        res.json({ ...result, transcript });
    } catch (error) {
        res.status(500).json({ error: error.message });
    } finally {
        if (tempPath && fs.existsSync(tempPath)) {
            try { fs.unlinkSync(tempPath); } catch (e) {}
        }
    }
};

const welcomeUser = async (req, res) => {
    try {
        const lang = req.query.language || 'en';
        const voice_gender = req.query.voice_gender || 'male';
        let responseText = "Hello! I am the V-Guard Assistant. How can I help you today?";
        let langCode = 'en-IN';

        if (lang.startsWith('ta')) {
            responseText = "வணக்கம்! நான் V-Guard உதவியாளர். நான் உங்களுக்கு எப்படி உதவ முடியும்?";
            langCode = 'ta-IN';
        } else if (lang.startsWith('ml')) {
            responseText = "നമസ്കാരം! ഞാൻ V-Guard അസിസ്റ്റന്റ് ആണ്. നിങ്ങളെ എങ്ങനെ സഹായിക്കാം?";
            langCode = 'ml-IN';
        } else if (lang.startsWith('hi')) {
            responseText = "नमस्ते! मैं V-Guard सहायक हूँ। मैं आपकी कैसे मदद कर सकता हूँ?";
            langCode = 'hi-IN';
        }

        const audioUrl = await generateTTS(responseText, langCode, voice_gender).catch(e => {
            console.error('[welcomeUser] TTS Error:', e.message);
            return null;
        });

        res.json({
            response_text: responseText,
            audio_url: audioUrl
        });
    } catch (error) {
        console.error("Welcome API Error:", error.message);
        res.status(500).json({ error: error.message });
    }
};

module.exports = { processTextQuery, processVoiceQuery, welcomeUser };
