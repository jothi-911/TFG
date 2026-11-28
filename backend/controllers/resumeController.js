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
      ${textContent}
    `;

    let activeModel = resumeConfig.model || 'llama-3.3-70b-versatile';
    let response;
    try {
        response = await groq.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: activeModel,
            response_format: { type: 'json_object' }
        });
    } catch (modelErr) {
        if (modelErr.message && (modelErr.message.includes('does not exist') || modelErr.message.includes('do not have access'))) {
            activeModel = 'qwen/qwen3.8-27b';
            response = await groq.chat.completions.create({
                messages: [{ role: 'user', content: prompt }],
                model: activeModel,
                response_format: { type: 'json_object' }
            });
        } else {
            throw modelErr;
        }
    }

    const jsonResponse = response.choices[0]?.message?.content || "{}";
    
    const parsedData = JSON.parse(jsonResponse);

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
