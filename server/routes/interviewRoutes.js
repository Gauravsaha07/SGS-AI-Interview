import express from "express";
import multer from "multer";
import {
  parseResume,
  getInterviewRoundOptions,
  startInterview,
  submitAnswer,
  terminateInterview,
  getInterviewHistory,
  getInterviewById,
} from "../controllers/interviewController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const handleResumeUpload = (req, res, next) => {
  upload.single("resume")(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "Resume file is too large. Maximum allowed size is 5MB.",
        });
      }
      return res.status(400).json({
        message: err.message || "Failed to upload resume file.",
      });
    }
    next();
  });
};

router.post("/parse-resume", protect, handleResumeUpload, parseResume);
router.post("/rounds", protect, getInterviewRoundOptions);
router.post("/start", protect, startInterview);
router.post("/:id/answer", protect, submitAnswer);
router.post("/:id/terminate", protect, terminateInterview);
router.get("/history", protect, getInterviewHistory);
router.get("/:id", protect, getInterviewById);

export default router;
