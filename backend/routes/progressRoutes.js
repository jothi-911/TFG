const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Module = require('../models/Module');
const { protect } = require('../middleware/auth');
const jwt = require('jsonwebtoken');

// Helper to extract user optionally from token
const extractUserOptional = async (req) => {
  if (req.user) return req.user;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret123');
      return await User.findById(decoded.id);
    } catch (e) {
      return null;
    }
  }
  return null;
};

// GET /api/progress - Get current user's completed submodules
router.get('/', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    res.json({
      success: true,
      completedSubmodules: user.completedSubmodules || []
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/progress/complete - Manually mark a submodule as completed
router.post('/complete', protect, async (req, res) => {
  try {
    const { moduleId, subModuleTitle } = req.body;
    if (!subModuleTitle) {
      return res.status(400).json({ message: 'subModuleTitle is required' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.completedSubmodules = user.completedSubmodules || [];
    
    // Check if already completed
    const exists = user.completedSubmodules.some(
      s => s.subModuleTitle?.toLowerCase() === subModuleTitle.toLowerCase()
    );

    if (!exists) {
      user.completedSubmodules.push({
        moduleId: moduleId || '',
        subModuleTitle: subModuleTitle,
        completedAt: new Date()
      });
      await user.save();
    }

    res.json({
      success: true,
      message: 'Submodule marked as completed',
      completedSubmodules: user.completedSubmodules
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/progress/active
// @desc    Set the currently active module and submodule (called by web frontend before launching Unity)
// @access  Private
router.post('/active', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.activeSimulation = {
      moduleId: req.body.moduleId,
      subModuleTitle: req.body.subModuleTitle,
      jobTitle: req.body.jobTitle,
      updatedAt: new Date()
    };
    
    await user.save();
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/progress/update
// @desc    Update user progress (called by Unity) update hook
router.post('/update', async (req, res) => {
  try {
    console.log('Progress Update Payload Received:', req.body);
    const user = await extractUserOptional(req);
    
    if (user) {
      let subModuleTitle = req.body.subModuleTitle || req.body.topic || req.body.submodule || req.body.title || req.body.heading;
      const moduleId = req.body.moduleId || req.body.module || '';
      const submoduleId = req.body.submoduleId;

      // If Unity sent submoduleId instead of title, resolve it from DB
      if (!subModuleTitle && submoduleId && moduleId) {
        let modDoc = await Module.findById(moduleId);
        
        // Unity might have hardcoded an old module ID for Leadership & Management
        if (!modDoc && moduleId.toString() === '6a427238ebc8d9144ca6add9') {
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
            if (!sub) subModuleTitle = 'Decision Making'; // Absolute fallback
          }

          if (sub) {
            subModuleTitle = sub.title;
          }
        }
      }
      
      const user = await User.findById(req.user._id);
      
      // Absolute fallback to activeSimulation if Unity completely fails to send anything recognizable
      if (!subModuleTitle && user && user.activeSimulation && user.activeSimulation.subModuleTitle) {
        subModuleTitle = user.activeSimulation.subModuleTitle;
        if (!moduleId && user.activeSimulation.moduleId) {
          moduleId = user.activeSimulation.moduleId;
        }
      }

      if (subModuleTitle) {
        user.completedSubmodules = user.completedSubmodules || [];
        const exists = user.completedSubmodules.some(
          s => s.subModuleTitle?.toLowerCase() === subModuleTitle.toLowerCase()
        );
        if (!exists) {
          user.completedSubmodules.push({
            moduleId: String(moduleId),
            subModuleTitle: String(subModuleTitle),
            completedAt: new Date()
          });
          await user.save();
        }
      }
    }

    res.status(200).json({ success: true, message: 'Progress updated successfully' });
  } catch (error) {
    console.error('Error updating progress:', error);
    res.status(200).json({ success: true, message: 'Progress received' });
  }
});

module.exports = router;

