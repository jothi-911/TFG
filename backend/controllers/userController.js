const User = require('../models/User');
const InterviewReport = require('../models/InterviewReport');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not authenticated or missing ID' });
    }
    const user = await User.findById(req.user._id);

    if (user) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: user.role
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not authenticated or missing ID' });
    }
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.avatarUrl = req.body.avatarUrl || user.avatarUrl;

      if (req.body.password) {
        // Will need hashing if implementing password updates
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatarUrl: updatedUser.avatarUrl,
        role: updatedUser.role
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all users (with enriched stats for Admin)
// @route   GET /api/users
// @access  Private/Admin
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    const InterviewReport = require('../models/InterviewReport');

    // Enrich users with counts and activity
    const enrichedUsers = await Promise.all(
      users.map(async (u) => {
        const userObj = u.toObject();
        const interviewReports = await InterviewReport.find({ user: u._id }).select('overallScore score communication confidence technicalSkills problemSolving createdAt');
        
        const embeddedReports = userObj.reports || [];
        let mockInterviewsCount = userObj.mockInterviews?.length || 0;
        let totalReports = 0;
        let totalScoreSum = 0;
        let validScoresCount = 0;

        // Helper to scale 5-point score to 100-point scale
        const scaleValue = (val) => {
          if (val === undefined || val === null) return 0;
          const num = Number(val);
          if (isNaN(num)) return val;
          if (num <= 5) return num * 20;
          return num;
        };

        const processScoreAndCounts = (item) => {
          const isCareerCoachReport = item.module === 'CareerCoach' || item.moduleId === 'CareerCoach' || !!item.jobTitle || !!item.appliedRole;
          if (isCareerCoachReport) {
            mockInterviewsCount++;
          } else {
            totalReports++;
          }

          let val = item.score || item.overallScore;
          if (!val && (item.communication || item.confidence || item.technicalSkills || item.problemSolving)) {
            const sum = scaleValue(item.communication) + scaleValue(item.confidence) + scaleValue(item.technicalSkills) + scaleValue(item.problemSolving);
            val = Math.round(sum / 4);
          } else {
            val = scaleValue(val);
          }
          if (val && !isNaN(Number(val))) {
            totalScoreSum += Number(val);
            validScoresCount++;
          }
        };

        interviewReports.forEach(processScoreAndCounts);
        embeddedReports.forEach(processScoreAndCounts);

        const averageScore = validScoresCount > 0 ? Math.round(totalScoreSum / validScoresCount) : 0;

        const uniqueCompleted = new Set();
        if (userObj.completedSubmodules) {
          userObj.completedSubmodules.forEach(s => {
             if (s.subModuleTitle) uniqueCompleted.add(s.subModuleTitle.trim().toLowerCase());
          });
        }
        
        const processCompletedTitle = (r) => {
           const obj = r.toObject ? r.toObject() : r;
           const title = obj.subModuleTitle || obj.jobTitle || obj.topic || obj.heading || obj.title || obj.moduleName;
           if (title && title !== 'CareerCoach' && title !== 'Training Simulation') {
             uniqueCompleted.add(String(title).trim().toLowerCase());
           }
        };
        
        interviewReports.forEach(processCompletedTitle);
        embeddedReports.forEach(processCompletedTitle);

        return {
          ...userObj,
          totalReports,
          completedSubmodulesCount: uniqueCompleted.size,
          mockInterviewsCount,
          resumesCount: userObj.resumes?.length || 0,
          averageScore,
          lastActive: userObj.updatedAt || userObj.createdAt
        };
      })
    );

    res.json(enrichedUsers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get detailed user analytics (Admin)
// @route   GET /api/users/:id/details
// @access  Private/Admin
const getUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const InterviewReport = require('../models/InterviewReport');
    const Module = require('../models/Module');
    
    // Fetch all InterviewReports without risky populate to prevent cast errors
    const interviewReports = await InterviewReport.find({ user: user._id }).sort({ createdAt: -1 });

    // Fetch all modules to map IDs to readable titles
    const allModules = await Module.find({});
    const moduleMap = {};
    const moduleTitleMap = {};
    allModules.forEach(m => {
      moduleMap[m._id.toString()] = m.title;
      if (m.title) moduleTitleMap[m.title.trim().toLowerCase()] = m.title;
    });

    const scaleValue = (val) => {
      if (val === undefined || val === null) return 0;
      const num = Number(val);
      if (isNaN(num)) return val;
      if (num <= 5) return num * 20;
      return num;
    };

    const normalizeReport = (r, type) => {
      const obj = r.toObject ? r.toObject() : { ...r };
      let resolvedScore = obj.score || obj.overallScore || 0;
      
      if (!resolvedScore && (obj.communication || obj.confidence || obj.technicalSkills || obj.problemSolving)) {
        const sum = scaleValue(obj.communication) + scaleValue(obj.confidence) + scaleValue(obj.technicalSkills) + scaleValue(obj.problemSolving);
        resolvedScore = Math.round(sum / 4);
      } else {
        resolvedScore = scaleValue(resolvedScore);
      }
      
      const modKey = obj.moduleId || obj.module;
      const modKeyStr = modKey?.toString ? modKey.toString() : String(modKey || '');
      const mappedByTitle = moduleTitleMap[modKeyStr.toLowerCase()];
      const resolvedModuleName = obj.subModuleTitle || obj.jobTitle || obj.topic || moduleMap[modKeyStr] || mappedByTitle || obj.heading || obj.moduleName || (modKeyStr && modKeyStr !== '[object Object]' ? modKeyStr : 'Training Simulation');

      return {
        ...obj,
        type: type || 'Unity/VR',
        reportId: obj._id,
        score: Number(resolvedScore) || 0,
        moduleName: resolvedModuleName,
        communication: scaleValue(obj.communication ?? obj.scores?.communication),
        confidence: scaleValue(obj.confidence ?? obj.scores?.confidence),
        technicalSkills: scaleValue(obj.technicalSkills ?? obj.scores?.technicalSkills),
        problemSolving: scaleValue(obj.problemSolving ?? obj.scores?.problemSolving)
      };
    };

    const allCombinedReports = [
      ...interviewReports.map(r => normalizeReport(r, 'Simulation/Report')),
      ...(user.reports || []).map(r => normalizeReport(r, 'Web/Module'))
    ];

    const allReports = [];
    const mockInterviews = [...(user.mockInterviews || [])];

    allCombinedReports.forEach(r => {
      const isCareerCoachReport = r.module === 'CareerCoach' || r.moduleId === 'CareerCoach' || !!r.jobTitle || !!r.appliedRole;
      if (isCareerCoachReport) {
        mockInterviews.push(r);
      } else {
        allReports.push(r);
      }
    });

    res.json({
      user,
      allReports,
      mockInterviews,
      resumes: user.resumes || [],
      completedSubmodules: user.completedSubmodules || [],
      productTrainingLogs: user.productTrainingLogs || []
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add mock interview record
// @route   POST /api/users/interview
// @access  Private
const addMockInterview = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.mockInterviews.push(req.body);
      await user.save();
      res.status(201).json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add product training log
// @route   POST /api/users/training-log
// @access  Private
const addTrainingLog = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.productTrainingLogs.push(req.body);
      await user.save();
      res.status(201).json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a user and all their data
// @route   DELETE /api/users/:id
// @access  Admin
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete all interview reports for this user
    await InterviewReport.deleteMany({ user: user._id });

    // Delete the user
    await User.findByIdAndDelete(req.params.id);

    res.json({ message: 'User and all related data deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  getUserDetails,
  addMockInterview,
  addTrainingLog,
  deleteUser
};
