import path from "path";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import Interview from "../model/Interview.js";
import User from "../model/User.js";
import {
  extractResumeProfile,
  generateInterviewRounds,
  generateInterviewQuestions,
  reviewAnswer,
  calculateCompositeScore,
} from "../utils/geminiService.js";

const SETUP_JOB_FIELDS = [
  "Tech & Software Development",
  "Medical & Healthcare",
  "SSB / Defence Services",
  "Management & Business",
  "Design & UI/UX",
  "Marketing & Sales",
  "Finance & Banking",
  "Education & Teaching",
  "Agriculture",
  "Architecture",
  "Law",
];

const SETUP_EXPERIENCE_LEVELS = [
  "Fresher",
  "1 year",
  "2 years",
  "3 years",
  "4 years",
  "5+ years",
];

/**
 * @desc    Parse uploaded .pdf or .docx resume and infer Job Field, Role, Experience & Summary
 * @route   POST /api/interviews/parse-resume
 * @access  Private (Candidate)
 */
export const parseResume = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        message: "Please select a .pdf or .docx resume file to upload.",
      });
    }

    const originalName = req.file.originalname || "";
    const ext = path.extname(originalName).toLowerCase();
    const mime = (req.file.mimetype || "").toLowerCase();

    const isPdf = ext === ".pdf" || mime === "application/pdf";
    const isDocx =
      ext === ".docx" ||
      mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    if (!isPdf && !isDocx) {
      return res.status(400).json({
        message: "Invalid file type. Only .pdf and .docx files are accepted.",
      });
    }

    if (ext && ext !== ".pdf" && ext !== ".docx") {
      return res.status(400).json({
        message: "Invalid file type. Only .pdf and .docx files are accepted.",
      });
    }

    let extractedText = "";

    if (ext === ".pdf" || (!ext && isPdf)) {
      let parser;
      try {
        parser = new PDFParse({ data: req.file.buffer });
        const pdfResult = await parser.getText();
        extractedText = pdfResult?.text || "";
      } catch (pdfErr) {
        console.warn("[Resume PDF Parse Error]:", pdfErr.message);
        return res.status(422).json({
          message:
            "Unable to read this PDF file. Please upload a valid text-based PDF/DOCX or click Skip.",
        });
      } finally {
        if (parser) {
          await parser.destroy().catch(() => {});
        }
      }
    } else {
      try {
        const docxResult = await mammoth.extractRawText({
          buffer: req.file.buffer,
        });
        extractedText = docxResult?.value || "";
      } catch (docxErr) {
        console.warn("[Resume DOCX Parse Error]:", docxErr.message);
        return res.status(422).json({
          message:
            "Unable to read this DOCX file. Please upload a valid Word (.docx) or PDF resume, or click Skip.",
        });
      }
    }

    const cleanedText = String(extractedText || "").trim();
    if (cleanedText.length < 30) {
      return res.status(422).json({
        message:
          "Could not extract enough readable text from this resume (scanned image PDFs are not supported). Please try another file or click Skip.",
      });
    }

    let profile;
    try {
      profile = await extractResumeProfile({
        resumeText: cleanedText,
        jobFields: SETUP_JOB_FIELDS,
        experienceLevels: SETUP_EXPERIENCE_LEVELS,
      });
    } catch (aiErr) {
      console.error("[Resume Gemini Analysis Error]:", aiErr.message);
      return res.status(502).json({
        message:
          "We extracted your file, but AI analysis failed temporarily. Please try again or click Skip to fill setup manually.",
      });
    }

    return res.status(200).json({
      ...profile,
      fileName: originalName,
    });
  } catch (error) {
    console.error("Parse resume error:", error);
    return res.status(500).json({
      message:
        "Unexpected error while processing your resume. Please retry or click Skip.",
    });
  }
};

/**
 * @desc    Dynamically generate sequential Q&A interview round options for field/role/environment
 * @route   POST /api/interviews/rounds
 * @access  Private (Candidate)
 */
export const getInterviewRoundOptions = async (req, res) => {
  try {
    const { jobField, jobTitle, experienceLevel, interviewType } = req.body;

    if (!jobField || !interviewType) {
      return res
        .status(400)
        .json({ message: "Please provide jobField and interviewType" });
    }

    const rounds = await generateInterviewRounds({
      jobField,
      jobTitle: jobTitle || "",
      experienceLevel: experienceLevel || "Fresher",
      interviewType,
    });

    return res.status(200).json({ rounds });
  } catch (error) {
    console.error("Get interview round options error:", error);
    return res.status(200).json({
      rounds: [
        { name: "Domain & Technical Round", isCodeRound: false, isDefault: true },
        { name: "HR & Behavioral Round", isCodeRound: false, isDefault: false },
      ],
    });
  }
};

/**
 * @desc    Start a new interview session (deducts 1 credit ONLY after question generation succeeds)
 * @route   POST /api/interviews/start
 * @access  Private (Candidate)
 */
export const startInterview = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.credits < 1) {
      return res
        .status(400)
        .json({ message: "Insufficient credits — please buy more" });
    }

    const {
      jobField,
      jobTitle,
      experienceLevel,
      difficulty,
      interviewType,
      interviewRound,
      isCodeRound,
      resumeContext,
    } = req.body;

    const resolvedRound =
      typeof interviewRound === "string" && interviewRound.trim()
        ? interviewRound.trim()
        : "General / Domain Round";
    const resolvedIsCodeRound = Boolean(isCodeRound);
    const resolvedResumeContext =
      typeof resumeContext === "string" && resumeContext.trim()
        ? resumeContext.trim().slice(0, 3000)
        : "";

    if (
      !jobField ||
      !jobTitle ||
      !experienceLevel ||
      !difficulty ||
      !interviewType
    ) {
      return res
        .status(400)
        .json({ message: "Please provide all required interview settings" });
    }

    const pastInterviews = await Interview.find({ user: user._id })
      .select("questions.question")
      .lean();

    const previousQuestionsHistory = [];
    if (pastInterviews && pastInterviews.length > 0) {
      for (const inv of pastInterviews) {
        if (inv.questions && Array.isArray(inv.questions)) {
          for (const qObj of inv.questions) {
            if (qObj && qObj.question && typeof qObj.question === "string" && qObj.question.trim()) {
              previousQuestionsHistory.push(qObj.question.trim());
            }
          }
        }
      }
    }

    const uniquePreviousQuestions = Array.from(new Set(previousQuestionsHistory));

    let questionTexts = [];
    try {
      questionTexts = await generateInterviewQuestions({
        jobField,
        jobTitle,
        experienceLevel,
        difficulty,
        interviewType,
        interviewRound: resolvedRound,
        isCodeRound: resolvedIsCodeRound,
        qualification: user.qualification,
        previousQuestionsHistory: uniquePreviousQuestions,
        resumeContext: resolvedResumeContext,
      });
    } catch (genErr) {
      console.error("[Gemini Question Generation Failure]:", genErr);
      return res.status(500).json({
        message: "Failed to generate interview questions. Your credit was not deducted. Please try again.",
        creditsRemaining: user.credits,
      });
    }

    if (!questionTexts || !Array.isArray(questionTexts) || questionTexts.length === 0) {
      return res.status(500).json({
        message: "Failed to generate interview questions. Your credit was not deducted. Please try again.",
        creditsRemaining: user.credits,
      });
    }

    user.credits -= 1;
    await user.save();

    const formattedQuestions = questionTexts.map((qText, index) => ({
      questionNumber: index + 1,
      question: qText,
      candidateAnswer: "",
      aiReview: {
        strengths: "",
        missing: "",
        betterAnswer: "",
        isCorrect: null,
        evaluation: "",
        correctAnswer: "",
        rawText: "",
        score: 0,
      },
    }));

    const interview = await Interview.create({
      user: user._id,
      jobField,
      jobTitle,
      experienceLevel,
      difficulty,
      interviewType,
      interviewRound: resolvedRound,
      isCodeRound: resolvedIsCodeRound,
      candidateQualification: user.qualification,
      status: "in-progress",
      currentQuestionIndex: 0,
      questions: formattedQuestions,
      overallScore: 0,
      overallFeedback: "Incomplete interview session",
    });

    return res.status(201).json({
      interviewId: interview._id,
      totalQuestions: interview.questions.length,
      currentQuestionIndex: 0,
      currentQuestion: interview.questions[0],
      creditsRemaining: user.credits,
    });
  } catch (error) {
    console.error("Start interview error:", error);
    return res.status(500).json({ message: error.message || "Server Error" });
  }
};

/**
 * @desc    Submit answer to a question and get immediate AI review with adaptive follow-up
 * @route   POST /api/interviews/:id/answer
 * @access  Private (Candidate)
 */
export const submitAnswer = async (req, res) => {
  try {
    const { id } = req.params;
    const { questionIndex, answerText } = req.body;

    const interview = await Interview.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!interview) {
      return res.status(404).json({ message: "Interview session not found" });
    }

    if (interview.status === "completed") {
      return res.status(400).json({ message: "This interview has already been completed" });
    }

    if (interview.terminationReason) {
      return res.status(400).json({ message: "This interview session was terminated and can no longer accept answers" });
    }

    const idx = Number(questionIndex);
    if (idx < 0 || idx >= interview.questions.length) {
      return res.status(400).json({ message: "Invalid question index" });
    }

    const targetQuestion = interview.questions[idx];
    const nextQuestionObj = interview.questions[idx + 1];

    const aiReviewResult = await reviewAnswer({
      jobField: interview.jobField,
      jobTitle: interview.jobTitle,
      interviewRound: interview.interviewRound,
      isCodeRound: Boolean(interview.isCodeRound),
      question: targetQuestion.question,
      candidateAnswer: answerText,
      nextQuestionOriginal: nextQuestionObj ? nextQuestionObj.question : "",
    });

    const answeredAt = new Date();
    const updatedAiReview = {
      strengths: aiReviewResult.strengths || "",
      missing: aiReviewResult.missing || "",
      betterAnswer: aiReviewResult.betterAnswer || "",
      isCorrect:
        typeof aiReviewResult.isCorrect === "boolean"
          ? aiReviewResult.isCorrect
          : null,
      evaluation: aiReviewResult.evaluation || "",
      correctAnswer: aiReviewResult.correctAnswer || "",
      rawText: aiReviewResult.rawText || "",
      score: aiReviewResult.score || 0,
    };

    interview.questions[idx].candidateAnswer = answerText;
    interview.questions[idx].aiReview = updatedAiReview;
    interview.questions[idx].answeredAt = answeredAt;

    if (nextQuestionObj && aiReviewResult.adaptedNextQuestion) {
      interview.questions[idx + 1].question = aiReviewResult.adaptedNextQuestion;
    }

    const isLastQuestion = idx === interview.questions.length - 1;

    const updateFields = {
      [`questions.${idx}.candidateAnswer`]: answerText,
      [`questions.${idx}.aiReview`]: updatedAiReview,
      [`questions.${idx}.answeredAt`]: answeredAt,
    };

    if (nextQuestionObj && aiReviewResult.adaptedNextQuestion) {
      updateFields[`questions.${idx + 1}.question`] = aiReviewResult.adaptedNextQuestion;
    }

    let nextOverallScore = 0;
    let nextOverallFeedback = interview.overallFeedback;

    if (isLastQuestion) {
      const { overallScore, overallFeedback } = await calculateCompositeScore(
        interview.questions
      );
      nextOverallScore = overallScore;
      nextOverallFeedback = overallFeedback;
      updateFields.status = "completed";
      updateFields.overallScore = overallScore;
      updateFields.overallFeedback = overallFeedback;
      updateFields.currentQuestionIndex = idx;
    } else {
      updateFields.currentQuestionIndex = idx + 1;
      updateFields.overallScore = 0;
    }

    const updatedInterview = await Interview.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
        status: { $ne: "completed" },
        terminationReason: { $in: ["", null] },
      },
      { $set: updateFields },
      { new: true }
    );

    if (!updatedInterview) {
      return res.status(400).json({
        message: "This interview session is no longer active and cannot accept answers",
      });
    }

    return res.status(200).json({
      questionIndex: idx,
      aiReview: {
        strengths: aiReviewResult.strengths || "",
        missing: aiReviewResult.missing || "",
        betterAnswer: aiReviewResult.betterAnswer || "",
        isCorrect:
          typeof aiReviewResult.isCorrect === "boolean"
            ? aiReviewResult.isCorrect
            : null,
        evaluation: aiReviewResult.evaluation || "",
        correctAnswer: aiReviewResult.correctAnswer || "",
        score: aiReviewResult.score,
      },
      isLastQuestion,
      nextQuestionIndex: isLastQuestion ? null : idx + 1,
      nextQuestion: isLastQuestion ? null : updatedInterview.questions[idx + 1],
      overallScore: isLastQuestion ? nextOverallScore : 0,
      overallFeedback: isLastQuestion ? nextOverallFeedback : updatedInterview.overallFeedback,
    });
  } catch (error) {
    console.error("Submit answer error:", error);
    return res.status(500).json({ message: error.message || "Server Error" });
  }
};

/**
 * @desc    Terminate an active interview early due to tab-switch / suspicious activity detection
 * @route   POST /api/interviews/:id/terminate
 * @access  Private (Candidate)
 */
export const terminateInterview = async (req, res) => {
  console.log(
    `[TERMINATE] Request received for interviewId=${req.params?.id} at ${new Date().toISOString()}`
  );
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    const existingInterview = await Interview.findOne({
      _id: id,
      user: req.user._id,
    }).lean();

    if (!existingInterview) {
      return res.status(404).json({ message: "Interview session not found" });
    }

    if (existingInterview.status === "completed") {
      return res.status(400).json({ message: "This interview has already been completed" });
    }

    const resolvedReason =
      typeof reason === "string" && reason.trim() ? reason.trim() : "tab_switch";

    const askedQuestions = (existingInterview.questions || []).filter(
      (q) => q.candidateAnswer && q.candidateAnswer.trim() !== ""
    );

    const terminationFeedback =
      "Interview ended due to suspicious activity (repeated tab switching detected). Score: 0/100.";

    console.log(
      `[TERMINATE] About to write to DB for interviewId=${id} (reason=${resolvedReason}, trimmedQuestions=${askedQuestions.length}, score=0) at ${new Date().toISOString()}`
    );

    const updatedInterview = await Interview.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
        status: { $ne: "completed" },
      },
      {
        $set: {
          status: "in-progress",
          overallScore: 0,
          terminationReason: resolvedReason,
          overallFeedback: terminationFeedback,
          questions: askedQuestions,
          currentQuestionIndex: askedQuestions.length,
        },
      },
      { new: true }
    );

    if (!updatedInterview) {
      return res.status(400).json({ message: "This interview has already been completed" });
    }

    console.log(
      `[TERMINATE] DB write succeeded for interviewId=${updatedInterview._id} (terminationReason=${updatedInterview.terminationReason}, questionsCount=${updatedInterview.questions.length}) at ${new Date().toISOString()}`
    );

    return res.status(200).json({
      message: "Interview session terminated due to suspicious activity.",
      interviewId: updatedInterview._id,
      status: updatedInterview.status,
      terminationReason: updatedInterview.terminationReason,
      overallScore: 0,
      overallFeedback: updatedInterview.overallFeedback,
      questionsCount: updatedInterview.questions.length,
      questions: updatedInterview.questions,
    });
  } catch (error) {
    console.error(
      `[TERMINATE] Error terminating interviewId=${req.params?.id} at ${new Date().toISOString()}:`,
      error
    );
    return res.status(500).json({ message: error.message || "Server Error" });
  }
};

/**
 * @desc    Get candidate's interview history
 * @route   GET /api/interviews/history
 * @access  Private (Candidate)
 */
export const getInterviewHistory = async (req, res) => {
  try {
    const interviews = await Interview.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .select("jobField jobTitle experienceLevel difficulty interviewType interviewRound isCodeRound status terminationReason overallScore createdAt questions");

    const historySummary = interviews.map((inv) => {
      const isCompleted = inv.status === "completed";
      const askedQuestions = inv.questions.filter(
        (q) => q.candidateAnswer && q.candidateAnswer.trim() !== ""
      );

      return {
        _id: inv._id,
        jobField: inv.jobField,
        jobTitle: inv.jobTitle,
        experienceLevel: inv.experienceLevel,
        difficulty: inv.difficulty,
        interviewType: inv.interviewType,
        interviewRound: inv.interviewRound || "",
        isCodeRound: Boolean(inv.isCodeRound),
        status: inv.status,
        terminationReason: inv.terminationReason || "",
        overallScore: isCompleted ? inv.overallScore : 0,
        totalQuestions: isCompleted ? inv.questions.length : askedQuestions.length,
        createdAt: inv.createdAt,
      };
    });

    return res.status(200).json({ history: historySummary, count: historySummary.length });
  } catch (error) {
    console.error("Get interview history error:", error);
    return res.status(500).json({ message: error.message || "Server Error" });
  }
};

/**
 * @desc    Get full interview session / transcript by ID
 * @route   GET /api/interviews/:id
 * @access  Private (Candidate or Admin)
 */
export const getInterviewById = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id).populate("user", "name email phone qualification");

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    if (
      req.user.userType !== "admin" &&
      interview.user._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Not authorized to view this interview transcript" });
    }

    const isCompleted = interview.status === "completed";
    const resultInterview = interview.toObject();

    resultInterview.overallScore = isCompleted ? interview.overallScore : 0;
    if (!isCompleted) {
      resultInterview.overallFeedback =
        interview.terminationReason === "tab_switch"
          ? "Interview ended due to suspicious activity (repeated tab switching detected). Score: 0/100."
          : "Incomplete interview session (0/100). This session was abandoned or interrupted before completion.";

      if (req.query.transcript === "true" || interview.terminationReason === "tab_switch") {
        resultInterview.questions = (resultInterview.questions || []).filter(
          (q) => q.candidateAnswer && q.candidateAnswer.trim() !== ""
        );
      }
    }

    return res.status(200).json({ interview: resultInterview });
  } catch (error) {
    console.error("Get interview error:", error);
    return res.status(500).json({ message: error.message || "Server Error" });
  }
};
