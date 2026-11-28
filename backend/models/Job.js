const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema({
  title: { type: String },
  company: { type: String },
  location: { type: String },
  employmentType: { type: String, default: 'Full-time' },
  experienceRequired: { type: String },
  skills: [{ type: String }],
  salaryRange: { type: String },
  shortDescription: { type: String },
  fullDescription: { type: String },
  applyLink: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Job', JobSchema);
