import Interview from "../model/Interview.js";
import User from "../model/User.js";
import {
  generateInterviewRounds,
  generateInterviewQuestions,
  reviewAnswer,
  calculateCompositeScore,
} from "../utils/geminiService.js";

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
    } = req.body;

    const resolvedRound =
      typeof interviewRound === "string" && interviewRound.trim()
        ? interviewRound.trim()
        : "General / Domain Round";
    const resolvedIsCodeRound = Boolean(isCodeRound);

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

    interview.questions[idx].candidateAnswer = answerText;
    interview.questions[idx].aiReview = {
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
    interview.questions[idx].answeredAt = new Date();

    if (nextQuestionObj && aiReviewResult.adaptedNextQuestion) {
      interview.questions[idx + 1].question = aiReviewResult.adaptedNextQuestion;
    }

    const isLastQuestion = idx === interview.questions.length - 1;

    if (isLastQuestion) {
      const { overallScore, overallFeedback } = await calculateCompositeScore(
        interview.questions
      );
      interview.status = "completed";
      interview.overallScore = overallScore;
      interview.overallFeedback = overallFeedback;
      interview.currentQuestionIndex = idx;
    } else {
      interview.currentQuestionIndex = idx + 1;
      interview.overallScore = 0;
    }

    await interview.save();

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
      nextQuestion: isLastQuestion ? null : interview.questions[idx + 1],
      overallScore: interview.overallScore,
      overallFeedback: interview.overallFeedback,
    });
  } catch (error) {
    console.error("Submit answer error:", error);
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
      .select("jobField jobTitle experienceLevel difficulty interviewType interviewRound isCodeRound status overallScore createdAt questions");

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
      resultInterview.overallFeedback = "Incomplete interview session (0/100). This session was abandoned or interrupted before completion.";
    }

    return res.status(200).json({ interview: resultInterview });
  } catch (error) {
    console.error("Get interview error:", error);
    return res.status(500).json({ message: error.message || "Server Error" });
  }
};
