import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../config/api";
import VoiceInput from "../components/VoiceInput";
import { Sparkles, Send, CheckCircle2, ArrowRight, Trophy, AlertCircle, Award, Lightbulb, MessageSquareQuote, Check, XCircle } from "lucide-react";

const InterviewSessionPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [reviewData, setReviewData] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [finalSummary, setFinalSummary] = useState(null);

  useEffect(() => {
    const fetchInterview = async () => {
      try {
        const res = await axios.get(`${API_URL}/interviews/${id}`);
        const inv = res.data.interview;
        setInterview(inv);
        setCurrentQuestionIndex(inv.currentQuestionIndex || 0);

        if (inv.status === "completed") {
          setFinalSummary({
            overallScore: inv.overallScore,
            overallFeedback: inv.overallFeedback,
          });
        }
      } catch (err) {
        console.error("Fetch interview session error:", err);
        setError("Failed to load interview session");
      } finally {
        setLoading(false);
      }
    };
    fetchInterview();
  }, [id]);

  const currentQuestion = interview?.questions?.[currentQuestionIndex];
  const totalQuestions = interview?.questions?.length || 0;

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!answerText.trim() || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await axios.post(`${API_URL}/interviews/${id}/answer`, {
        questionIndex: currentQuestionIndex,
        answerText: answerText.trim(),
      });

      const { aiReview, isLastQuestion, overallScore, overallFeedback, nextQuestionIndex } = res.data;

      setReviewData(aiReview);
      setShowReviewModal(true);

      if (isLastQuestion) {
        setFinalSummary({
          overallScore,
          overallFeedback,
        });
      }

    } catch (err) {
      console.error("Submit answer error:", err);
      setError(err.response?.data?.message || "Failed to evaluate answer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestionTransition = () => {
    setShowReviewModal(false);
    setAnswerText("");
    setIsTransitioning(true);

    setTimeout(() => {
      setIsTransitioning(false);
      if (finalSummary) {
      } else {
        setCurrentQuestionIndex((prev) => prev + 1);
      }
    }, 1200);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-stone-500">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full border-4 border-blue-600 border-t-transparent animate-spin mx-auto"></div>
          <p className="text-sm font-semibold">Loading AI Interview Session...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 bg-white rounded-2xl border border-rose-200/90 shadow-sm text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-600 mx-auto" />
        <h2 className="text-xl font-bold text-stone-950">Interview Session Error</h2>
        <p className="text-xs text-stone-600">{error}</p>
        <Link to="/dashboard" className="inline-block px-5 py-2.5 bg-stone-900 hover:bg-blue-600 text-white rounded-xl text-xs font-semibold transition-colors">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  if (finalSummary && !showReviewModal) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white p-8 sm:p-12 rounded-2xl border border-stone-200/90 shadow-sm text-center space-y-8">
          
          <div className="w-16 h-16 rounded-2xl bg-stone-900 flex items-center justify-center mx-auto shadow-sm">
            <Trophy className="w-8 h-8 text-amber-400" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-stone-950 tracking-tight">
              Interview Practice Completed!
            </h1>
            <p className="text-sm text-stone-600">
              Role: <strong className="text-stone-900">{interview.jobTitle}</strong> &bull; Sector: <strong className="text-stone-900">{interview.jobField}</strong>
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-stone-50 border border-stone-200/90 inline-block max-w-sm mx-auto w-full">
            <div className="text-[11px] uppercase tracking-[0.14em] text-stone-400 font-bold mb-1">Overall Composite Score</div>
            <div className="text-5xl font-black text-blue-600 tabular-nums">
              {finalSummary.overallScore} / 100
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-left space-y-2">
            <h4 className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              AI Performance Feedback Summary
            </h4>
            <p className="text-sm text-stone-700 leading-relaxed">
              {finalSummary.overallFeedback}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/history"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              View Full Word-for-Word Transcript
            </Link>
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm font-semibold text-xs transition-all"
            >
              Back to Dashboard
            </Link>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm">
        <div>
          <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">
            {interview.jobField} &bull; {interview.jobTitle}
          </div>
          <div className="text-xs text-stone-500 mt-0.5">
            {interview.difficulty} difficulty &bull; {interview.interviewType}
            {interview.interviewRound && <> &bull; {interview.interviewRound}</>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs font-bold text-stone-700 tabular-nums">
            Question <span className="text-blue-600 font-extrabold text-base">{currentQuestionIndex + 1}</span> of {totalQuestions}
          </div>
          <div className="w-24 bg-stone-100 h-2 rounded-full overflow-hidden border border-stone-200/70">
            <div
              className="bg-blue-600 h-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {isTransitioning && (
        <div className="p-6 rounded-2xl bg-blue-50 border border-blue-200/80 text-center animate-pulse space-y-2">
          <Sparkles className="w-6 h-6 text-blue-600 mx-auto" />
          <p className="text-sm font-bold text-blue-700 italic">
            "Okay, let's move to the next question..."
          </p>
        </div>
      )}

      {!isTransitioning && currentQuestion && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200/90 shadow-sm space-y-6">
          
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-50 border border-stone-200/90 text-blue-600 text-xs font-bold">
              <MessageSquareQuote className="w-4 h-4 text-blue-600" />
              AI Interviewer Question #{currentQuestion.questionNumber}
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-stone-950 leading-relaxed">
              {currentQuestion.question}
            </h2>
          </div>

          <form onSubmit={handleSubmitAnswer} className="space-y-4">
            
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold text-stone-700">
                  {interview.isCodeRound ? "Your Code / Solution" : "Your Answer"}
                </label>
                {!interview.isCodeRound && (
                  <VoiceInput onTranscript={setAnswerText} textValue={answerText} />
                )}
              </div>

              <textarea
                rows={interview.isCodeRound ? 8 : 5}
                required
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder={
                  interview.isCodeRound
                    ? "Write your code or solution here..."
                    : "Type your answer here, or click 'Voice Input' above to dictate using your microphone..."
                }
                className={`w-full p-4 bg-stone-50 focus:bg-white border border-stone-200/90 rounded-xl text-stone-950 text-sm placeholder-stone-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all leading-relaxed ${
                  interview.isCodeRound ? "font-mono text-xs" : ""
                }`}
              />
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={submitting || !answerText.trim()}
                className="px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold text-xs shadow-sm shadow-blue-600/20 flex items-center gap-2 transition-all"
              >
                {submitting ? (
                  <span>Evaluating Answer with Gemini...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Answer</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      )}

      {showReviewModal && reviewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-sm animate-fade-in">
          <div className="max-w-2xl w-full bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2 text-blue-600 font-bold text-sm">
                <Sparkles className="w-5 h-5" />
                AI Answer Review
              </div>
              <div className="px-3.5 py-1 rounded-full bg-blue-50 text-blue-700 font-extrabold text-xs border border-blue-200/80 tabular-nums">
                Score: {reviewData.score} / 100
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {interview.isCodeRound && typeof reviewData.isCorrect === "boolean" ? (
                <>
                  <div
                    className={`p-4 rounded-xl border space-y-1.5 ${
                      reviewData.isCorrect
                        ? "bg-emerald-50 border-emerald-200/80"
                        : "bg-rose-50 border-rose-200/80"
                    }`}
                  >
                    <div
                      className={`font-bold flex items-center gap-2 ${
                        reviewData.isCorrect ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {reviewData.isCorrect ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </div>
                    <p className="text-stone-700 leading-relaxed">{reviewData.evaluation}</p>
                  </div>

                  {!reviewData.isCorrect && reviewData.correctAnswer && (
                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/90 space-y-2">
                      <div className="font-bold text-blue-700 flex items-center gap-2">
                        <Lightbulb className="w-4 h-4" />
                        <span>Correct Answer / Solution</span>
                      </div>
                      <pre className="text-stone-800 font-mono text-xs whitespace-pre-wrap leading-relaxed overflow-x-auto">
                        {reviewData.correctAnswer}
                      </pre>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/80 space-y-1">
                    <div className="font-bold text-emerald-700 flex items-center gap-2">
                      <Check className="w-4 h-4" />
                      What Was Good (Strengths)
                    </div>
                    <p className="text-stone-700 leading-relaxed">{reviewData.strengths}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/80 space-y-1">
                    <div className="font-bold text-amber-800 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      What Was Missing / Improvement Areas
                    </div>
                    <p className="text-stone-700 leading-relaxed">{reviewData.missing}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200/80 space-y-1">
                    <div className="font-bold text-blue-700 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4" />
                      A Better Way to Answer
                    </div>
                    <p className="text-stone-700 leading-relaxed italic">{reviewData.betterAnswer}</p>
                  </div>
                </>
              )}
            </div>

            <div className="pt-2 border-t border-stone-100 flex justify-end">
              <button
                onClick={handleNextQuestionTransition}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                <span>Okay, let's move to the next question</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default InterviewSessionPage;
