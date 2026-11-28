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

// Search jobs semantically via Gemini
const searchJobs = async (req, res) => {
  try {
    const { role, jobDescription, resumeData, filters } = req.body;
    
    // Build DB query for hard filters
    let query = {};
    if (filters?.location && filters.location !== 'Any') {
      // e.g. "Remote", "Hybrid", or specific cities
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

    // Fetch filtered jobs to pass to Gemini/Groq context
    const jobs = await Job.find(query);
    
    const config = await getOrCreateConfig();
    const ccConfig = config.careerCoach || {};
    const GROQ_KEY = ccConfig.groqApiKey || process.env.CAREER_COACH_KEY || process.env.GROQ_API_KEY;
    if (!GROQ_KEY) {
      // Fallback if no API key
      return res.json({ recommendedJobs: jobs.slice(0, 3) });
    }

    const groq = new Groq({ apiKey: GROQ_KEY });
    
    const prompt = `
      You are an AI job recommendation engine.
      Given a user's resume data, an optional requested role, and an optional requested job description, 
      recommend the top matching jobs from the provided list of available jobs.
      
      User Resume Data: ${JSON.stringify(resumeData || {})}
      Requested Role: ${role || 'None'}
      Requested Job Description: ${jobDescription || 'None'}
      Filters Applied: Location=${filters?.location || 'Any'}, Type=${filters?.employmentType || 'Any'}, Salary=${filters?.salaryRange || 'Any'}
      
      Available Jobs List:
      ${JSON.stringify(jobs)}
      
      Please return a JSON object containing a property "recommendedJobIds" which is an array of the '_id' of the recommended jobs, sorted by relevance.
      Example format: { "recommendedJobIds": ["jobId1", "jobId2"] }
      Output ONLY valid JSON.
    `;
    
    let activeModel = ccConfig.model || 'llama-3.3-70b-versatile';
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
    
    try {
      const parsed = JSON.parse(jsonResponse);
      const recommendedJobIds = parsed.recommendedJobIds || [];
      const recommendedJobs = jobs.filter(job => recommendedJobIds.includes(job._id.toString()));
      
      // Sort recommended jobs according to the AI's order
      recommendedJobs.sort((a, b) => recommendedJobIds.indexOf(a._id.toString()) - recommendedJobIds.indexOf(b._id.toString()));
      
      res.json({ recommendedJobs: recommendedJobs.length > 0 ? recommendedJobs : jobs.slice(0,3) });
    } catch (parseError) {
      console.error("Failed to parse Gemini response", parseError);
      res.json({ recommendedJobs: jobs.slice(0, 3) });
    }

  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ message: error.message });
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
