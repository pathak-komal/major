const express = require("express");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware");
const Resume = require("../models/Resume");

const router = express.Router();

// -------------------- Multer setup --------------------
const upload = multer({ dest: "uploads/" });

// -------------------- Analyze / Create Resume --------------------
router.post(
  "/analyze",
  authMiddleware,
  upload.single("resume"),
  async (req, res) => {
    try {
      const jd = req.body.jd;
      const resumeFile = req.file;

      if (!resumeFile) {
        return res.status(400).json({ msg: "Resume file is required" });
      }

      // -------------------- Send resume + JD to ML API --------------------
      const formData = new FormData();
      formData.append("resume", fs.createReadStream(resumeFile.path));
      formData.append("jd", jd);

      const apiResponse = await axios.post(process.env.ML_API_URL, formData, {
        headers: { ...formData.getHeaders() },
      });

      const data = apiResponse.data;
      const generatedUrl =
        data.generatedResumeUrl || `/uploads/${resumeFile.filename}`;

      // -------------------- Save analysis to MongoDB --------------------
      const resumeDoc = await Resume.create({
        user: req.user,
        jd,
        originalResumeUrl: `/uploads/${resumeFile.filename}`,
        generatedResumeUrl: generatedUrl,
        matchScore: data.matchScore,
        missingSkills: data.missingSkills,
      });

      res.json({
        analysisId: resumeDoc._id,
        matchScore: data.matchScore,
        missingSkills: data.missingSkills,
        downloadUrl: generatedUrl,
      });
    } catch (err) {
      res
        .status(500)
        .json({ msg: "Error analyzing resume", error: err.message });
    }
  }
);

// -------------------- Fetch History --------------------
router.get("/history", authMiddleware, async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.user }).sort({
      createdAt: -1,
    });
    res.json(resumes);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// -------------------- Download Specific Resume --------------------
router.get("/download/:id", authMiddleware, async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ msg: "Resume not found" });

    const filePath = path.join(
      __dirname,
      "../uploads",
      path.basename(resume.generatedResumeUrl)
    );
    res.download(filePath);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
