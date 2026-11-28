const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const { getOrCreateConfig } = require('./configController');

const proxyGroqCompletions = async (req, res, moduleName) => {
  try {
    const config = await getOrCreateConfig();
    const moduleConfig = config[moduleName];

    if (!moduleConfig || !moduleConfig.groqApiKey) {
      // Fallback to module-specific env key, then global
      const envKeyMap = { webgl: 'MODULE_API_KEY', careerCoach: 'CAREER_COACH_KEY' };
      const fallbackKey = process.env[envKeyMap[moduleName]] || process.env.GROQ_API_KEY;
      if (!fallbackKey) {
        return res.status(500).json({ error: { message: `No Groq API Key configured for ${moduleName} or fallback.` } });
      }
      moduleConfig.groqApiKey = fallbackKey;
    }

    const payload = req.body ? { ...req.body } : {};
    console.log('Received payload from Unity:', req.body ? JSON.stringify(req.body).slice(0, 500) : 'undefined');
    console.log('Request Headers:', req.headers['content-type']);
    let isGeminiFormat = false;

    // Detect if Unity is sending a Gemini payload (has 'contents')
    if (payload.contents) {
      isGeminiFormat = true;
      const messages = [];
      
      // Convert system instruction
      if (payload.systemInstruction && payload.systemInstruction.parts) {
        messages.push({
          role: 'system',
          content: payload.systemInstruction.parts.map(p => p.text).join('\n')
        });
      }
      
      // Convert chat history
      payload.contents.forEach(item => {
        let role = item.role === 'model' ? 'assistant' : 'user';
        let content = item.parts ? item.parts.map(p => p.text).join('\n') : '';
        messages.push({ role, content });
      });
      
      payload.messages = messages;
      delete payload.contents;
      delete payload.systemInstruction;
      
      // Convert config
      if (payload.generationConfig) {
        if (payload.generationConfig.maxOutputTokens) payload.max_tokens = payload.generationConfig.maxOutputTokens;
        if (payload.generationConfig.temperature !== undefined) payload.temperature = payload.generationConfig.temperature;
        delete payload.generationConfig;
      }
    }
    
    // Override the model with the one from our DB if configured
    if (moduleConfig.model) {
      payload.model = moduleConfig.model;
    }

    if (!payload.messages) {
      // If we are about to send to Groq without 'messages', Groq WILL fail.
      // Let's intercept it and return a custom error so we can see what Unity actually sent!
      const payloadKeys = Object.keys(payload).join(', ');
      return res.status(400).json({ 
        error: { 
          message: `Translation failed. Received keys: [${payloadKeys}]. Please show this to the developer.`, 
          type: "debug_error" 
        } 
      });
    }

    // Force JSON mode if Unity explicitly asks for JSON
    let isJsonRequest = false;
    if (payload.messages) {
      const lastMessage = payload.messages[payload.messages.length - 1];
      if (lastMessage && lastMessage.content && 
          (lastMessage.content.includes('Return JSON') || lastMessage.content.includes('valid JSON'))) {
        isJsonRequest = true;
        // Groq requires the prompt to have "JSON" explicitly if json_object is used
        payload.response_format = { type: "json_object" };
      }
    }

    let response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${moduleConfig.groqApiKey}`
      },
      body: JSON.stringify(payload)
    });

    let data = await response.json();

    // Fallback if model is not accessible or rate limited
    if (!response.ok && data.error && (data.error.message?.includes('does not exist') || data.error.message?.includes('do not have access') || data.error.message?.includes('rate_limit'))) {
      const fallbackModels = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];
      for (const fbModel of fallbackModels) {
        payload.model = fbModel;
        response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${moduleConfig.groqApiKey}`
          },
          body: JSON.stringify(payload)
        });
        data = await response.json();
        if (response.ok) break;
      }
    }
    
    // Sanitize output: Llama models often wrap JSON in markdown ```json ... ``` which crashes Unity's parser
    if (response.ok && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
      let content = data.choices[0].message.content.trim();
      if (content.startsWith('```')) {
        content = content.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
      }
      
      // PERMANENT FIX for Unity JsonUtility "Invalid escape character" crashes:
      // Strip all weird unicode, smart quotes, and unescaped backslashes that small models generate
      content = content.replace(/[\u2018\u2019]/g, "'") // replace smart single quotes
                       .replace(/[\u201C\u201D]/g, '"') // replace smart double quotes
                       .replace(/[\u2013\u2014]/g, '-') // replace em/en dashes
                       .replace(/\\/g, '\\\\') // double escape backslashes
                       .replace(/[^\x20-\x7E\n\r\t]/g, ''); // strip all other non-ASCII characters (emojis, etc)

      data.choices[0].message.content = content;
    }
    
    // Translate response back to Gemini format if Unity expects it
    if (response.ok && isGeminiFormat) {
      const geminiResponse = {
        candidates: [
          {
            content: {
              role: "model",
              parts: [
                { text: data.choices[0]?.message?.content || "" }
              ]
            }
          }
        ]
      };
      return res.status(200).json(geminiResponse);
    }

    res.status(response.status).json(data);
  } catch (error) {
    console.error('Groq Proxy Error:', error);
    res.status(500).json({ error: { message: error.message } });
  }
};

const proxyWebglChat = (req, res) => proxyGroqCompletions(req, res, 'webgl');
const proxyCareerCoachChat = (req, res) => proxyGroqCompletions(req, res, 'careerCoach');

module.exports = {
  proxyWebglChat,
  proxyCareerCoachChat
};
