const express = require('express');
const router = express.Router();
const { getModules, getModuleById, getModuleTopics, getUnityModules } = require('../controllers/modulesController');
const { protect } = require('../middleware/auth');

router.route('/').get(getModules);
router.route('/unity').get(getUnityModules);
router.route('/:id').get(getModuleById);
router.route('/:id/topics').get(getModuleTopics);

module.exports = router;
