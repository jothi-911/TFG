const express = require('express');
const router = express.Router();
const { getJobs, searchJobs, seedJobs, createJob, getJobById } = require('../controllers/jobController');

// Route to get all jobs or jobs by page
router.get('/', getJobs);

// Route to get a single job by id
router.get('/:id', getJobById);

// Route to create a new job (Admin)
router.post('/', createJob);

// Route for semantic job search
router.post('/search', searchJobs);

// Utility route to seed the initial 3 jobs if DB is empty
router.post('/seed', seedJobs);

module.exports = router;
