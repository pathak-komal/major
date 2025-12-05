const mongoose = require("mongoose");

const ResumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    jd: { type: String, required: true },
    originalResumeUrl: { type: String, required: true },
    generatedResumeUrl: { type: String }, // optional, if ML API returns new resume
    matchScore: { type: Number },
    missingSkills: { type: [String] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Resume", ResumeSchema);
