const mongoose = require('mongoose');

const interviewReportSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  jobTitle: {
    type: String,
    required: true
  },
  communication: {
    type: Number,
    default: 0
  },
  confidence: {
    type: Number,
    default: 0
  },
  technicalSkills: {
    type: Number,
    default: 0
  },
  problemSolving: {
    type: Number,
    default: 0
  },
  strengths: [{
    type: String
  }],
  areasToImprove: [{
    type: String
  }],
  summary: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  strict: false // Allow extra fields if Unity sends them
});

const InterviewReport = mongoose.model('InterviewReport', interviewReportSchema, 'InterviewReports');

module.exports = InterviewReport;
