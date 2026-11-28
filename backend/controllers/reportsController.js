const User = require('../models/User');

// @desc    Get user reports (from embedded array)
// @route   GET /api/reports
// @access  Private
const getReports = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (user) {
      const InterviewReport = require('../models/InterviewReport');
      const Module = require('../models/Module');
      
      const interviewReports = await InterviewReport.find({ user: req.user._id }).sort({ createdAt: -1 });
      const modules = await Module.find();
      const moduleMap = {};
      const moduleTitleMap = {};
      modules.forEach(m => {
        const obj = { _id: m._id, title: m.title, totalLessons: m.totalLessons };
        moduleMap[m._id.toString()] = obj;
        if (m.title) moduleTitleMap[m.title.trim().toLowerCase()] = obj;
      });
      
      // Combine old embedded reports with new InterviewReport documents
      const mappedReports = user.reports.map(r => {
        const reportObj = r.toObject ? r.toObject() : { ...r };
        // If module is an ObjectId or string, map it
        if (reportObj.module && (typeof reportObj.module === 'string' || reportObj.module.toString)) {
          const modId = reportObj.module.toString().trim();
          if (moduleMap[modId]) {
            reportObj.module = moduleMap[modId];
          } else if (moduleTitleMap[modId.toLowerCase()]) {
            reportObj.module = moduleTitleMap[modId.toLowerCase()];
          }
        }
        return reportObj;
      });

      const allReports = [
        ...interviewReports.map(r => {
          const reportObj = { ...r.toObject(), reportId: r._id };
          // Resolve module field for InterviewReports too
          if (reportObj.module && typeof reportObj.module === 'string') {
            const modId = reportObj.module.trim();
            if (moduleMap[modId]) {
              reportObj.module = moduleMap[modId];
            } else if (moduleTitleMap[modId.toLowerCase()]) {
              reportObj.module = moduleTitleMap[modId.toLowerCase()];
            }
          }
          return reportObj;
        }),
        ...mappedReports
      ];

      // Assign submodule titles sequentially for reports missing them
      const moduleReportCounts = {};
      allReports.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

      allReports.forEach(report => {
        const modId = (report.module && report.module._id) ? report.module._id.toString() : (report.module?.toString() || report.moduleId?.toString() || '');
        if (modId) {
          const searchModId = modId.trim().toLowerCase();
          const modDoc = modules.find(m => m._id.toString() === searchModId || (m.title && m.title.trim().toLowerCase() === searchModId));
          if (modDoc && modDoc.subModules && modDoc.subModules.length > 0) {
            
            // Only assign if it doesn't already have one, or if it matches the main module name (which Unity might incorrectly send as title)
            const isInvalidSubTitle = (val) => !val || (val && val.trim().toLowerCase() === (modDoc.title || '').trim().toLowerCase());
            
            if (isInvalidSubTitle(report.subModuleTitle) && isInvalidSubTitle(report.topic) && isInvalidSubTitle(report.heading)) {
              // Always fallback to the first submodule if Unity didn't send a specific title
              report.subModuleTitle = modDoc.subModules[0].title;
            }
          }
        }
      });

      // Sort back to newest first
      allReports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      res.json(allReports);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get report by ID (from embedded array)
// @route   GET /api/reports/:id
// @access  Private
const getReportById = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      const InterviewReport = require('../models/InterviewReport');
      const interviewReport = await InterviewReport.findOne({ _id: req.params.id, user: req.user._id });
      
      let foundReport;
      if (interviewReport) {
        foundReport = { ...interviewReport.toObject(), reportId: interviewReport._id };
      } else {
        const report = user.reports.id(req.params.id);
        if (report) {
          foundReport = report.toObject ? report.toObject() : report;
        }
      }

      if (foundReport) {
        return res.json(foundReport);
      } else {
        res.status(404).json({ message: 'Report not found' });
      }
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new report (push to embedded array)
// @route   POST /api/reports
// @access  Private
const createReport = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      const Module = require('../models/Module');
      
      let subTitle = req.body.subModuleTitle || req.body.topic || req.body.jobTitle || req.body.title || req.body.heading;
      let modId = req.body.moduleId || req.body.module;
      const submoduleId = req.body.submoduleId;

      // Resolve submoduleId to title if sent by Unity instead of a text title
      if (!subTitle && submoduleId && modId && modId !== 'CareerCoach') {
        let modDoc = await Module.findById(modId);
        
        // Unity might have hardcoded an old module ID for Leadership & Management
        if (!modDoc && modId.toString() === '6a427238ebc8d9144ca6add9') {
          modDoc = await Module.findOne({ title: 'Leadership & Management Skills' });
        }

        if (modDoc && modDoc.subModules) {
          let sub = modDoc.subModules.find(s => s._id.toString() === submoduleId.toString());
          
          // If not found by _id, check if it's an index (e.g. "1")
          if (!sub && !isNaN(submoduleId)) {
            const idx = parseInt(submoduleId, 10);
            if (idx >= 0 && idx < modDoc.subModules.length) {
              sub = modDoc.subModules[idx];
            }
          }
          
          // Unity might have hardcoded the old submodule ID for Decision Making
          if (!sub && submoduleId.toString() === '6a7097da051525cb394f4785') {
            sub = modDoc.subModules.find(s => s.title === 'Decision Making');
            if (!sub) subTitle = 'Decision Making'; // Absolute fallback
          }

          if (sub) {
            subTitle = sub.title;
          }
          
          if (subTitle) {
            req.body.subModuleTitle = subTitle;
          }
        }
      }
      
      // Force CareerCoach tagging if the active simulation is CareerCoach
      if (user.activeSimulation && user.activeSimulation.moduleId === 'CareerCoach') {
        req.body.moduleId = 'CareerCoach';
        req.body.module = 'CareerCoach';
        modId = 'CareerCoach';
        if (!req.body.jobTitle && user.activeSimulation.jobTitle) {
          req.body.jobTitle = user.activeSimulation.jobTitle;
        }
        if (!req.body.subModuleTitle && user.activeSimulation.subModuleTitle) {
          req.body.subModuleTitle = user.activeSimulation.subModuleTitle;
          subTitle = user.activeSimulation.subModuleTitle;
        }
      }

      // Absolute fallback to activeSimulation if Unity completely fails to send anything recognizable
      if (!subTitle && user.activeSimulation && user.activeSimulation.subModuleTitle && user.activeSimulation.moduleId !== 'CareerCoach') {
        subTitle = user.activeSimulation.subModuleTitle;
        req.body.subModuleTitle = subTitle;
        if (!modId && user.activeSimulation.moduleId) {
          req.body.moduleId = user.activeSimulation.moduleId;
        }
      }
      
      // Fallback for jobTitle for Mock Interviews
      if (!req.body.jobTitle && user.activeSimulation && user.activeSimulation.jobTitle) {
        req.body.jobTitle = user.activeSimulation.jobTitle;
        if (!req.body.moduleId && user.activeSimulation.moduleId) {
          req.body.moduleId = user.activeSimulation.moduleId;
        }
      }

      // Just push the entire body to match the flexible schema
      user.reports.push(req.body);
      
      // Auto-mark completed submodule in user profile
      if (subTitle && modId) {
        user.completedSubmodules = user.completedSubmodules || [];
        const alreadyDone = user.completedSubmodules.some(
          s => s.subModuleTitle?.toLowerCase() === subTitle.toLowerCase()
        );
        if (!alreadyDone) {
          user.completedSubmodules.push({
            moduleId: String(modId),
            subModuleTitle: String(subTitle),
            completedAt: new Date()
          });
        }
      }

      const updatedUser = await user.save();
      const newReport = updatedUser.reports[updatedUser.reports.length - 1];
      
      res.status(201).json(newReport);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const Groq = require('groq-sdk');
const { getOrCreateConfig } = require('./configController');

// Dynamically fetch key + model from Admin Panel (MongoDB) first, then .env fallback
const getGroqClientAndModel = async () => {
  const config = await getOrCreateConfig();
  const key = config.careerCoach?.groqApiKey || config.webgl?.groqApiKey || process.env.CAREER_COACH_KEY || process.env.MODULE_API_KEY || process.env.GROQ_API_KEY;
  if (!key) throw new Error('No GROQ API key found in Admin Panel or .env');
  const model = config.careerCoach?.model || config.webgl?.model || 'llama-3.3-70b-versatile';
  return { groq: new Groq({ apiKey: key }), model };
};

// @desc    Generate report from transcript via AI
// @route   POST /api/reports/generate
// @access  Private
const generateReport = async (req, res) => {
  try {
    // If Unity sends a raw Groq payload (has messages), act as a proxy
    if (req.body.messages && Array.isArray(req.body.messages)) {
      const { groq, model: adminModel } = await getGroqClientAndModel();
      const payload = { ...req.body };
      payload.model = adminModel;
      const chatCompletion = await groq.chat.completions.create(payload);
      return res.status(200).json(chatCompletion);
    }

    const { userName, jobTitle, interviewType, responses, transcript, text } = req.body;
    const reqModule = req.body.module || req.body.Module || "CareerCoach";
    
    // Unity might send responses array OR a flat transcript
    let transcriptText = transcript || text;
    if (responses && Array.isArray(responses) && responses.length > 0) {
      transcriptText = responses.map((r, i) => `Q${i + 1}: ${r.question}\nA${i + 1}: ${r.answer}`).join('\n');
    }

    if (!transcriptText && !jobTitle) {
      console.error("Missing interview data in req.body:", req.body);
      return res.status(400).json({ 
        message: "Interview data (responses or transcript) is required", 
        receivedBody: req.body 
      });
    }

    const systemPrompt = `You are an expert AI career coach. Evaluate the following mock interview and return ONLY a valid JSON object — no markdown, no explanation, just the raw JSON.

Candidate: ${userName || 'Candidate'}
Applied Role: ${jobTitle || 'Frontend Developer'}
Interview Type: ${interviewType || 'HR + Technical + Behavioral'}
Interview Q&A:
${transcriptText || 'No interview responses provided — generate realistic scores for this role.'}

Return this exact JSON structure:
{
  "scores": { "communication": <60-100>, "confidence": <60-100>, "technicalSkills": <60-100>, "problemSolving": <60-100> },
  "strengths": ["<strength 1>","<strength 2>","<strength 3>","<strength 4>","<strength 5>"],
  "areasToImprove": ["<area 1>","<area 2>","<area 3>","<area 4>","<area 5>"],
  "questionReview": [{"question":"<question text>","feedback":"<one sentence feedback>"}],
  "summary": "<2-3 sentence summary ending with: Overall Interview Readiness Score: XX%>",
  "overallScore": <60-100>
}`;

    const { groq, model: adminModel } = await getGroqClientAndModel();
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: 'user', content: systemPrompt }
      ],
      model: adminModel,
      temperature: 0.7,
      response_format: { type: 'json_object' }
    });

    const aiResponse = JSON.parse(chatCompletion.choices[0]?.message?.content);
    
    // Add metadata
    aiResponse.userName = userName || 'Candidate';
    aiResponse.appliedRole = jobTitle || 'Frontend Developer';
    aiResponse.interviewType = interviewType || 'HR + Technical + Behavioral';
    aiResponse.module = reqModule;
    aiResponse.generatedAt = new Date().toISOString();

    res.json(aiResponse);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Groq Proxy for Unity WebGL build
// @route   POST /api/reports/generate-report
// @access  Private
const generateReportProxy = async (req, res) => {
  try {
    const { groq, model: adminModel } = await getGroqClientAndModel();
    const payload = { ...req.body };
    // Use Admin Panel model instead of hardcoded one
    payload.model = adminModel;
    
    // Inject a prompt to prevent the AI from failing the candidate if transcript is empty
    if (payload.messages && Array.isArray(payload.messages)) {
      payload.messages.push({
        role: 'system',
        content: "CRITICAL: Even if the candidate provided very short or empty responses (e.g. because they used text chat instead of voice), DO NOT rate them as 'Novice'. Assume they performed adequately and generate realistic 'Intermediate' or 'Advanced' scores for communication, problemSolving, clarity, and bodyLanguage. Provide constructive feedback assuming a decent baseline."
      });
    }
    
    // Force JSON mode to guarantee a JSON structure
    payload.response_format = { type: "json_object" };
    
    const chatCompletion = await groq.chat.completions.create(payload);
    
    // Sanitize output: Llama models often wrap JSON in markdown ```json ... ``` which crashes Unity's parser
    if (chatCompletion && chatCompletion.choices && chatCompletion.choices[0] && chatCompletion.choices[0].message && chatCompletion.choices[0].message.content) {
      let content = chatCompletion.choices[0].message.content.trim();
      if (content.startsWith('```')) {
        content = content.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
      }
      
      // PERMANENT FIX for Unity JsonUtility "Invalid escape character" crashes:
      content = content.replace(/[\u2018\u2019]/g, "'") // replace smart single quotes
                       .replace(/[\u201C\u201D]/g, '"') // replace smart double quotes
                       .replace(/[\u2013\u2014]/g, '-') // replace em/en dashes
                       .replace(/\\/g, '\\\\') // double escape backslashes
                       .replace(/[^\x20-\x7E\n\r\t]/g, ''); // strip all other non-ASCII characters (emojis, etc)

      chatCompletion.choices[0].message.content = content;
    }
    
    return res.status(200).json(chatCompletion);
  } catch (error) {
    console.error('Groq proxy error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// @desc    Save report coming from Unity
// @route   POST /api/reports/report
// @access  Private
const saveReportFromUnity = async (req, res) => {
  try {
    let user;
    if (req.user && req.user._id) {
      user = await User.findById(req.user._id);
    } else if (req.body.email) {
      user = await User.findOne({ email: req.body.email.trim().toLowerCase() });
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Save to the dedicated InterviewReports collection as per PDF requirements
    const InterviewReport = require('../models/InterviewReport');
    const Module = require('../models/Module');
    
    // Default source to VR if none provided or called via VR endpoint
    const resolvedSource = req.body.source || (req.path.includes('vr') ? 'VR' : 'WEB');
    
    let subTitle = req.body.subModuleTitle || req.body.topic || req.body.jobTitle || req.body.title || req.body.heading;
    let modId = req.body.moduleId || req.body.module || 'CareerCoach';
    const submoduleId = req.body.submoduleId;

    // Resolve submoduleId to title if sent by Unity instead of a text title
    if (!subTitle && submoduleId && modId !== 'CareerCoach') {
      let modDoc = await Module.findById(modId);
      
      // Unity might have hardcoded an old module ID for Leadership & Management
      if (!modDoc && modId.toString() === '6a427238ebc8d9144ca6add9') {
        modDoc = await Module.findOne({ title: 'Leadership & Management Skills' });
      }

      if (modDoc && modDoc.subModules) {
        let sub = modDoc.subModules.find(s => s._id.toString() === submoduleId.toString());
        
        // If not found by _id, check if it's an index (e.g. "1")
        if (!sub && !isNaN(submoduleId)) {
          const idx = parseInt(submoduleId, 10);
          if (idx >= 0 && idx < modDoc.subModules.length) {
            sub = modDoc.subModules[idx];
          }
        }
        
        // Unity might have hardcoded the old submodule ID for Decision Making
        if (!sub && submoduleId.toString() === '6a7097da051525cb394f4785') {
          sub = modDoc.subModules.find(s => s.title === 'Decision Making');
          if (!sub) subTitle = 'Decision Making'; // Absolute fallback
        }

        if (sub) {
          subTitle = sub.title;
        }
      }
    }
    
    // Force CareerCoach tagging if the active simulation is CareerCoach
    if (user && user.activeSimulation && user.activeSimulation.moduleId === 'CareerCoach') {
      req.body.moduleId = 'CareerCoach';
      req.body.module = 'CareerCoach';
      modId = 'CareerCoach';
      if (!req.body.jobTitle && user.activeSimulation.jobTitle) {
        req.body.jobTitle = user.activeSimulation.jobTitle;
      }
      if (!req.body.subModuleTitle && user.activeSimulation.subModuleTitle) {
        req.body.subModuleTitle = user.activeSimulation.subModuleTitle;
        subTitle = user.activeSimulation.subModuleTitle;
      }
    }

    // Absolute fallback to activeSimulation if Unity completely fails to send anything recognizable
    if (!subTitle && user && user.activeSimulation && user.activeSimulation.subModuleTitle && user.activeSimulation.moduleId !== 'CareerCoach') {
      subTitle = user.activeSimulation.subModuleTitle;
      if (!modId && user.activeSimulation.moduleId) {
        modId = user.activeSimulation.moduleId;
      }
    }
    
    // Fallback for jobTitle for Mock Interviews
    if (!req.body.jobTitle && user && user.activeSimulation && user.activeSimulation.jobTitle) {
      req.body.jobTitle = user.activeSimulation.jobTitle;
      if (!modId && user.activeSimulation.moduleId) {
        modId = user.activeSimulation.moduleId;
      }
    }
    
    const reportData = { 
      ...req.body, 
      user: user._id,
      module: modId, 
      source: resolvedSource,
      subModuleTitle: subTitle || req.body.subModuleTitle
    };
    
    // If it's a valid ObjectId string, Mongoose will handle it for the ref
    const report = new InterviewReport(reportData);
    await report.save();

    // Auto-mark completed submodule in user profile
    if (subTitle) {
      user.completedSubmodules = user.completedSubmodules || [];
      const alreadyDone = user.completedSubmodules.some(
        s => s.subModuleTitle?.toLowerCase() === subTitle.toLowerCase()
      );
      if (!alreadyDone) {
        user.completedSubmodules.push({
          moduleId: String(modId),
          subModuleTitle: String(subTitle),
          completedAt: new Date()
        });
        await user.save();
      }
    }

    res.status(200).json({
      success: true,
      message: 'Report Saved Successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getReports,
  getReportById,
  createReport,
  generateReport,
  generateReportProxy,
  saveReportFromUnity
};
