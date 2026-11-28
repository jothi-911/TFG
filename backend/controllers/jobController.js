const Job = require('../models/Job');
const Groq = require('groq-sdk');
const { getOrCreateConfig } = require('./configController');

// Fetch all jobs
const getJobs = async (req, res) => {
  try {
    const jobs = await Job.find().sort({ createdAt: -1 });
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Fetch single job by ID (with fallback for career coach module)
const getJobById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Fallback dummy job for the Career Coach WebGL build
    if (id === 'career_coach_interview') {
      return res.json({
        success: true,
        data: {
          _id: id,
          Id: id,
          title: "Frontend Developer",
          Title: "Frontend Developer",
          jobTitle: "Frontend Developer",
          JobTitle: "Frontend Developer",
          role: "Frontend Developer",
          Role: "Frontend Developer",
          position: "Frontend Developer",
          Position: "Frontend Developer",
          name: "Frontend Developer",
          Name: "Frontend Developer",
          company: "TFG",
          Company: "TFG",
          location: "Remote",
          Location: "Remote",
          employmentType: "Full-time",
          EmploymentType: "Full-time",
          experienceRequired: "2-4 years",
          ExperienceRequired: "2-4 years",
          experience: "2-4 years",
          salaryRange: "$50k - $100k",
          SalaryRange: "$50k - $100k",
          skills: ["HTML", "CSS", "JavaScript", "React"],
          Skills: ["HTML", "CSS", "JavaScript", "React"],
          jobSkills: ["HTML", "CSS", "JavaScript", "React"],
          JobSkills: ["HTML", "CSS", "JavaScript", "React"],
          requirements: ["HTML", "CSS", "JavaScript", "React"],
          Requirements: ["HTML", "CSS", "JavaScript", "React"],
          qualifications: ["HTML", "CSS", "JavaScript", "React"],
          Qualifications: ["HTML", "CSS", "JavaScript", "React"],
          responsibilities: ["Build UI", "Fix bugs"],
          Responsibilities: ["Build UI", "Fix bugs"],
          shortDescription: "Build modern and responsive user interfaces.",
          ShortDescription: "Build modern and responsive user interfaces.",
          description: "Build modern and responsive user interfaces.",
          Description: "Build modern and responsive user interfaces.",
          fullDescription: "We are looking for an experienced Frontend Developer...",
          FullDescription: "We are looking for an experienced Frontend Developer...",
          createdAt: new Date().toISOString()
        }
      });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Unity's JsonUtility is case-sensitive, so we return duplicate fields to match any C# model
    const jobData = job.toObject();
    const unityJob = {
      ...jobData,
      Id: jobData._id.toString(),
      Title: jobData.title,
      jobTitle: jobData.title,
      JobTitle: jobData.title,
      role: jobData.title,
      Role: jobData.title,
      position: jobData.title,
      Position: jobData.title,
      name: jobData.title,
      Name: jobData.title,
      Company: jobData.company,
      Location: jobData.location,
      EmploymentType: jobData.employmentType,
      ExperienceRequired: jobData.experienceRequired,
      experience: jobData.experienceRequired,
      SalaryRange: jobData.salaryRange,
      Skills: jobData.skills,
      jobSkills: jobData.skills,
      JobSkills: jobData.skills,
      requirements: jobData.skills,
      Requirements: jobData.skills,
      qualifications: jobData.skills,
      Qualifications: jobData.skills,
      responsibilities: jobData.skills,
      Responsibilities: jobData.skills,
      ShortDescription: jobData.shortDescription,
      description: jobData.shortDescription,
      Description: jobData.shortDescription,
      FullDescription: jobData.fullDescription
    };

    res.json({
      success: true,
      data: unityJob
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Seed initial 3 jobs
const seedJobs = async (req, res) => {
  try {
    await Job.deleteMany({});
    
    const initialJobs = [
        {
          title: "Frontend Developer",
          company: "TFG Technologies",
          location: "Remote",
          employmentType: "Full-time",
          experienceRequired: "2-4 years",
          salaryRange: "$50k - $100k",
          skills: ["HTML", "CSS", "JavaScript", "React"],
          shortDescription: "Build modern and responsive user interfaces.",
          fullDescription: "We are looking for an experienced Frontend Developer..."
        },
        {
          title: "Sales Executive",
          company: "TFG Solutions",
          location: "Bangalore",
          employmentType: "Full-time",
          experienceRequired: "1-3 years",
          salaryRange: "$0 - $50k",
          skills: ["Negotiation", "Pitching", "CRM"],
          shortDescription: "Drive sales and expand our client base.",
          fullDescription: "As a Sales Executive, you will..."
        },
        {
          title: "UI/UX Designer",
          company: "TFG Innovation Labs",
          location: "Hybrid",
          employmentType: "Full-time",
          experienceRequired: "3+ years",
          salaryRange: "$100k+",
          skills: ["Figma", "Prototyping", "UX Research"],
          shortDescription: "Design intuitive user experiences.",
          fullDescription: "Join our design team..."
        }
      ];
      await Job.insertMany(initialJobs);
      return res.json({ message: "Seed successful", jobs: initialJobs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Algorithmic resume matcher function (computes matchScore, matchedSkills, missingSkills)
function calculateMatch(resumeData, jobs, requestedRole = '') {
  if (!resumeData && !requestedRole) {
    return jobs.map(j => {
      const jobObj = j.toObject ? j.toObject() : { ...j };
      return { ...jobObj, matchScore: 0 };
    });
  }

  const resumeSkills = (resumeData?.skills || []).map(s => String(s).toLowerCase().trim());
  const resumeText = (
    (resumeData?.professionalSummary || '') + ' ' +
    (resumeData?.skills || []).join(' ') + ' ' +
    (resumeData?.experience || []).map(e => (e.role || '') + ' ' + (e.description || '')).join(' ') + ' ' +
    (requestedRole || '')
  ).toLowerCase();

  return jobs.map(jobDoc => {
    const job = jobDoc.toObject ? jobDoc.toObject() : { ...jobDoc };
    const jobSkills = (job.skills || []).map(s => String(s).toLowerCase().trim());
    const matched = [];
    const missing = [];

    jobSkills.forEach(js => {
      if (resumeSkills.some(rs => rs.includes(js) || js.includes(rs)) || resumeText.includes(js)) {
        matched.push(js);
      } else {
        missing.push(js);
      }
    });

    // Title overlap bonus
    let titleBonus = 0;
    const jobTitleWords = (job.title || '').toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (jobTitleWords.some(w => resumeText.includes(w))) {
      titleBonus = 25;
    }

    const skillScore = jobSkills.length > 0 ? (matched.length / jobSkills.length) * 75 : 40;
    const totalScore = Math.min(98, Math.max(0, Math.round(skillScore + titleBonus)));

    let matchReason = '';
    if (matched.length > 0) {
      matchReason = `Matches ${matched.length} key skill${matched.length > 1 ? 's' : ''}: ${matched.slice(0, 3).join(', ')}`;
    } else if (titleBonus > 0) {
      matchReason = `Title and profile align with ${job.title}`;
    } else {
      matchReason = 'Transferable skills and general role potential';
    }

    return {
      ...job,
      matchScore: totalScore,
      matchReason,
      matchedSkills: matched,
      missingSkills: missing
    };
  }).sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
}

// Search jobs semantically via Gemini / Groq with algorithmic fallback
const searchJobs = async (req, res) => {
  try {
    const { role, jobDescription, resumeData, filters } = req.body;
    
    // Build DB query for hard filters
    let query = {};
    if (filters?.location && filters.location !== 'Any') {
      query.location = { $regex: new RegExp(filters.location, 'i') };
    }
    if (filters?.employmentType && filters.employmentType !== 'Any') {
      query.employmentType = filters.employmentType;
    }
    if (filters?.salaryRange && filters.salaryRange !== 'Any') {
      query.salaryRange = filters.salaryRange;
    }
    if (filters?.datePosted && filters.datePosted !== 'Any') {
      const now = new Date();
      if (filters.datePosted === 'Past 24 hours') {
        query.createdAt = { $gte: new Date(now.getTime() - 24*60*60*1000) };
      } else if (filters.datePosted === 'Past Week') {
        query.createdAt = { $gte: new Date(now.getTime() - 7*24*60*60*1000) };
      } else if (filters.datePosted === 'Past Month') {
        query.createdAt = { $gte: new Date(now.getTime() - 30*24*60*60*1000) };
      }
    }

    // Fetch filtered jobs from DB
    const jobs = await Job.find(query);
    if (!jobs || jobs.length === 0) {
      return res.json({ recommendedJobs: [] });
    }

    // Baseline algorithmic match (always reliable)
    const baselineRanked = calculateMatch(resumeData, jobs, role);

    const config = await getOrCreateConfig();
    const ccConfig = config.careerCoach || {};
    const GROQ_KEY = ccConfig.groqApiKey || process.env.CAREER_COACH_KEY || process.env.GROQ_API_KEY;

    if (!GROQ_KEY) {
      return res.json({ recommendedJobs: baselineRanked });
    }

    const groq = new Groq({ apiKey: GROQ_KEY });
    
    const candidateSummary = resumeData ? {
      name: resumeData.personalInfo?.fullName || 'Candidate',
      skills: (resumeData.skills || []).slice(0, 15),
      experience: (resumeData.experience || []).slice(0, 3).map(e => ({ role: e.role, company: e.company })),
      summary: (resumeData.professionalSummary || '').slice(0, 300)
    } : null;

    const prompt = `
Given the candidate's resume and the list of available jobs, evaluate and rank each job according to fit.

Candidate Profile:
${JSON.stringify(candidateSummary || { requestedRole: role, jobDescription: jobDescription })}

Available Jobs:
${JSON.stringify(jobs.map(j => ({ id: j._id.toString(), title: j.title, skills: j.skills, description: j.shortDescription })))}

Return a JSON object with a "matches" array containing an entry for each matching job, sorted by highest matchScore first:
{
  "matches": [
    {
      "jobId": "job id string",
      "matchScore": 95,
      "matchReason": "1 sentence explanation of why this matches candidate profile",
      "matchedSkills": ["skill1", "skill2"],
      "missingSkills": ["skill3"]
    }
  ]
}
Output strictly valid JSON.
`;

    const candidateModels = [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b'
    ];

    let aiResult = null;
    for (const model of candidateModels) {
      try {
        const maxTokens = model.startsWith('qwen') ? 500 : 800;
        const response = await groq.chat.completions.create({
          messages: [
            { role: 'system', content: 'You are an expert AI job recommendation and ATS matching engine. Output strictly valid JSON.' },
            { role: 'user', content: prompt }
          ],
          model: model,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' }
        });

        const raw = response.choices[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.matches) && parsed.matches.length > 0) {
            aiResult = parsed.matches;
            break;
          }
        }
      } catch (err) {
        console.warn(`Model ${model} failed in searchJobs, trying next:`, err.message);
      }
    }

    if (aiResult && aiResult.length > 0) {
      const matchMap = new Map();
      aiResult.forEach(m => matchMap.set(String(m.jobId), m));

      const enrichedJobs = baselineRanked.map(job => {
        const aiMatch = matchMap.get(String(job._id));
        if (aiMatch) {
          return {
            ...job,
            matchScore: typeof aiMatch.matchScore === 'number' ? aiMatch.matchScore : job.matchScore,
            matchReason: aiMatch.matchReason || job.matchReason,
            matchedSkills: Array.isArray(aiMatch.matchedSkills) && aiMatch.matchedSkills.length > 0 ? aiMatch.matchedSkills : job.matchedSkills,
            missingSkills: Array.isArray(aiMatch.missingSkills) ? aiMatch.missingSkills : job.missingSkills
          };
        }
        return job;
      });

      enrichedJobs.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
      return res.json({ recommendedJobs: enrichedJobs });
    }

    // If AI did not return or failed, return the high-quality baseline ranked jobs
    return res.json({ recommendedJobs: baselineRanked });

  } catch (error) {
    console.error("Search error:", error);
    // Even if an unexpected error occurs, never return a 500 to the user!
    try {
      const fallbackJobs = await Job.find({});
      return res.json({ recommendedJobs: calculateMatch(req.body?.resumeData, fallbackJobs, req.body?.role) });
    } catch (dbErr) {
      res.status(500).json({ message: error.message });
    }
  }
};

// Create a new job (Admin)
const createJob = async (req, res) => {
  try {
    const jobData = req.body;
    // ensure required fields if needed, mongoose will handle validation too
    const job = new Job(jobData);
    await job.save();
    res.status(201).json(job);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = { getJobs, seedJobs, searchJobs, createJob, getJobById };
