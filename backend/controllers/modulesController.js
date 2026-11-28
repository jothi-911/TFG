const Module = require('../models/Module');

// @desc    Get all modules for Unity WebGL (Wrapped in an object)
// @route   GET /api/unity/modules
// @access  Public
const getUnityModules = async (req, res) => {
  try {
    const modules = await Module.find({});
    const transformedModules = modules.map(m => {
      const transformed = m.toObject();
      transformed.id = transformed._id.toString(); // Unity expects 'id'
      if (transformed.subModules) {
        transformed.submodules = transformed.subModules.map(sm => ({
          ...sm,
          submoduleId: sm._id.toString(),
          id: sm._id.toString() // Unity expects 'id'
        }));
        delete transformed.subModules; // Remove the camelCase version for Unity
      }
      return transformed;
    });

    // Sort modules to match Unity's hardcoded prefab indices
    const moduleOrder = [
      'Leadership & Management Skills',
      'Innovation',
      'Sales Excellence',
      'Customer Experience',
      'Workplace Skills',
      'Employability',
      'Coaching',
      'Functional Mentoring'
    ];
    
    transformedModules.sort((a, b) => {
      let indexA = moduleOrder.indexOf(a.title);
      let indexB = moduleOrder.indexOf(b.title);
      if (indexA === -1) indexA = 99;
      if (indexB === -1) indexB = 99;
      return indexA - indexB;
    });

    // Unity's ModuleApiResponse expects an object, not an array
    res.json({
      success: true,
      data: transformedModules,
      modules: transformedModules // sending both just in case
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all modules
// @route   GET /api/modules
// @access  Private
const getModules = async (req, res) => {
  try {
    const modules = await Module.find({});
    const moduleOrder = [
      'Leadership & Management Skills',
      'Innovation',
      'Sales Excellence',
      'Customer Experience',
      'Workplace Skills',
      'Employability',
      'Coaching',
      'Functional Mentoring'
    ];

    const transformedModules = modules.map(m => {
      const transformed = m.toObject();
      if (transformed.subModules) {
        transformed.subModules = transformed.subModules.map(sm => ({
          ...sm,
          status: sm.status === 'completed' ? 'completed' : 'available'
        }));
        transformed.submodules = transformed.subModules.map(sm => ({
          ...sm,
          submoduleId: sm._id,
          status: sm.status === 'completed' ? 'completed' : 'available'
        }));
      }
      return transformed;
    });

    // Sort to match the predefined order
    transformedModules.sort((a, b) => {
      let indexA = moduleOrder.indexOf(a.title);
      let indexB = moduleOrder.indexOf(b.title);
      if (indexA === -1) indexA = 99;
      if (indexB === -1) indexB = 99;
      return indexA - indexB;
    });

    res.json(transformedModules);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get module by ID
// @route   GET /api/modules/:id
// @access  Private
const getModuleById = async (req, res) => {
  try {
    const moduleItem = await Module.findById(req.params.id);
    if (moduleItem) {
      const transformed = moduleItem.toObject();
      
      // Ensure all submodules default to available (yellow) unless completed
      if (transformed.subModules) {
        transformed.subModules = transformed.subModules.map(sm => ({
          ...sm,
          status: sm.status === 'completed' ? 'completed' : 'available'
        }));
        transformed.submodules = transformed.subModules.map(sm => ({
          ...sm,
          submoduleId: sm._id,
          status: sm.status === 'completed' ? 'completed' : 'available'
        }));
      }
      
      res.json(transformed);
    } else {
      res.status(404).json({ message: 'Module not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get module topics for Unity WebGL
// @route   GET /api/modules/:id/topics
// @access  Public (Unity WebGL might not send auth header here)
const getModuleTopics = async (req, res) => {
  try {
    const moduleItem = await Module.findById(req.params.id);
    if (!moduleItem) {
      return res.status(404).json({ message: 'Module not found' });
    }

    const topics = moduleItem.subModules.map(sm => ({
      heading: sm.title,
      description: `Learn and practice ${sm.title.toLowerCase()} skills in this simulation.`,
      freeFlowHeading: "Free-flow Discussion",
      learningTopics: [
        `${sm.title} principles`,
        "Practical application",
        "Scenario analysis"
      ],
      popularDiscussionTopics: [
        `How to effectively apply ${sm.title.toLowerCase()}?`,
        "Real-world case studies",
        "Handling difficult situations",
        "Best practices"
      ],
      freeFlowDiscussion: [
        `Let's discuss ${sm.title.toLowerCase()}`,
        "Can we practice a scenario?",
        "How do I improve my skills here?"
      ]
    }));

    res.json({ topics });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getModules,
  getModuleById,
  getModuleTopics,
  getUnityModules
};
