const Groq = require('groq-sdk');
const pdfParse = require('pdf-parse');
const { getOrCreateConfig } = require('./configController');

const parseResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    let textContent = '';

    // Handle PDF parsing
    if (req.file.mimetype === 'application/pdf' || req.file.mimetype === 'application/x-pdf') {
      try {
        const data = await pdfParse(req.file.buffer);
        textContent = data.text;
      } catch (parseErr) {
        return res.status(500).json({ message: "PDF extraction failed: " + parseErr.message });
      }
    } else {
      return res.status(400).json({ message: "Only PDF files are currently supported for parsing" });
    }

    const config = await getOrCreateConfig();
    const resumeConfig = config.resume || {};
    const GROQ_KEY = resumeConfig.groqApiKey || process.env.GROQ_API_KEY;

    if (!GROQ_KEY) {
      return res.status(500).json({ message: "GROQ_API_KEY is not configured in DB or .env" });
    }

    const groq = new Groq({ apiKey: GROQ_KEY });
    
    const prompt = `
      You are an expert AI resume parser.
      Extract the following information from the provided resume text and return it strictly as a JSON object. 
      Ensure the JSON structure matches this EXACT format:
      {
        "personalInfo": {
          "fullName": "",
          "email": "",
          "phone": "",
          "address": "",
          "linkedIn": "",
          "github": "",
          "portfolio": ""
        },
        "professionalSummary": "",
        "skills": ["skill1", "skill2"],
        "experience": [
          {
            "company": "",
            "role": "",
            "startDate": "",
            "endDate": "",
            "description": ""
          }
        ],
        "education": [
          {
            "institution": "",
            "degree": "",
            "year": ""
          }
        ],
        "certifications": ["cert1", "cert2"],
        "projects": [
          {
            "title": "",
            "description": "",
            "link": ""
          }
        ],
        "languages": ["lang1", "lang2"],
        "achievements": ["achievement1"],
        "additionalInfo": ""
      }

      Fill in as much information as you can find. If a field is not found, leave it as an empty string or empty array.
      Do not include any markdown formatting, backticks, or explanation in your response. Return ONLY valid JSON.
      
      Resume Text:
      ${(textContent || '').slice(0, 8000)}
    `;

    // Models with higher token limits (openai/gpt-oss-120b & 20b have 8,000 OTPM vs Qwen's 1,000 OTPM)
    const candidateModels = [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b'
    ];

    let response;
    let lastError;

    for (const model of candidateModels) {
      try {
        const maxTokens = model.startsWith('qwen') ? 800 : 1500;
        response = await groq.chat.completions.create({
          messages: [
            { role: 'system', content: 'You are an expert AI resume parser. You must extract structured information and respond strictly in valid JSON format.' },
            { role: 'user', content: prompt }
          ],
          model: model,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' }
        });
        if (response?.choices?.[0]?.message?.content) {
          break;
        }
      } catch (err) {
        console.warn(`Model ${model} failed in resume parse, trying next:`, err.message);
        lastError = err;
      }
    }

    let parsedData = null;
    if (response?.choices?.[0]?.message?.content) {
      try {
        parsedData = JSON.parse(response.choices[0].message.content);
      } catch (e) {
        console.warn("JSON parse error on AI response:", e.message);
      }
    }

    // Fallback extraction if AI models hit limits or fail
    if (!parsedData) {
      const emailMatch = textContent.match(/[\w.-]+@[\w.-]+\.\w+/);
      const phoneMatch = textContent.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
      const lines = textContent.split('\n').map(l => l.trim()).filter(Boolean);
      const fullName = lines[0]?.slice(0, 40) || 'Candidate';
      
      parsedData = {
        personalInfo: {
          fullName,
          email: emailMatch ? emailMatch[0] : '',
          phone: phoneMatch ? phoneMatch[0] : '',
          address: '',
          linkedIn: '',
          github: '',
          portfolio: ''
        },
        professionalSummary: textContent.slice(0, 300),
        skills: lines.slice(1, 15).join(' ').match(/[A-Z][a-zA-Z+#.]{1,15}/g) || ['Communication', 'Problem Solving'],
        experience: [],
        education: [],
        certifications: [],
        projects: [],
        languages: [],
        achievements: [],
        additionalInfo: ''
      };
    }

    // Save to user if authenticated
    if (req.user) {
      const User = require('../models/User');
      const user = await User.findById(req.user._id);
      if (user) {
        user.resumes.push({
          fileName: req.file.originalname || 'Uploaded Resume',
          parsedData: parsedData,
          date: new Date()
        });
        await user.save();
      }
    }

    res.json(parsedData);

  } catch (error) {
    console.error("Resume parse error:", error);
    res.status(500).json({ message: error.error?.error?.message || error.message || "Failed to parse resume" });
  }
};

module.exports = { parseResume };
