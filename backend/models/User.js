const mongoose = require('mongoose');

const embeddedReportSchema = new mongoose.Schema({
  // Any fields can be saved here since Unity payload varies
}, {
  strict: false,
  timestamps: true
});

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  avatarUrl: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  completedSubmodules: [{
    moduleId: { type: String },
    subModuleTitle: { type: String },
    completedAt: { type: Date, default: Date.now }
  }],
  activeSimulation: {
    moduleId: { type: String },
    subModuleTitle: { type: String },
    jobTitle: { type: String },
    updatedAt: { type: Date }
  },
  reports: [embeddedReportSchema],
  mockInterviews: [{
    jobTitle: { type: String, default: 'Mock Interview' },
    overallScore: { type: String, default: '' },
    feedback: { type: String, default: '' },
    date: { type: Date, default: Date.now }
  }],
  resumes: [{
    fileName: { type: String, default: '' },
    parsedData: { type: mongoose.Schema.Types.Mixed },
    date: { type: Date, default: Date.now }
  }],
  productTrainingLogs: [{
    query: { type: String, required: true },
    response: { type: String, required: true },
    date: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});

module.exports = mongoose.model('User', userSchema);
