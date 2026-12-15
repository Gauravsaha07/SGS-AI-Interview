import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../config/api";
import VoiceInput from "../components/VoiceInput";
import Toast from "../components/Toast";
import { Sparkles, Send, CheckCircle2, ArrowRight, Trophy, AlertCircle, Award, Lightbulb, MessageSquareQuote, Check, XCircle, ShieldAlert } from "lucide-react";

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
  const [warningToast, setWarningToast] = useState(null);
  const [terminatedSummary, setTerminatedSummary] = useState(null);
  const [isFinalizingTermination, setIsFinalizingTermination] = useState(false);
  const [terminationError, setTerminationError] = useState("");
  const [redirectSeconds, setRedirectSeconds] = useState(null);

  const strikeCountRef = useRef(0);
  const isAwayRef = useRef(false);
  const lastStrikeAtRef = useRef(0);
  const blurTimerRef = useRef(null);
  const isMicFlowActiveRef = useRef(false);
  const micFlowTimerRef = useRef(null);
  const isUnloadingRef = useRef(false);
  const isTerminatingRef = useRef(false);

  useEffect(() => {
    strikeCountRef.current = 0;
    isAwayRef.current = false;
    lastStrikeAtRef.current = 0;
    isMicFlowActiveRef.current = false;
    isUnloadingRef.current = false;
    isTerminatingRef.current = false;
    setWarningToast(null);
    setTerminatedSummary(null);
    setIsFinalizingTermination(false);
    setTerminationError("");
    setRedirectSeconds(null);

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
        } else if (inv.terminationReason === "tab_switch") {
          isTerminatingRef.current = true;
          setTerminatedSummary({
            overallFeedback:
              inv.overallFeedback ||
              "Interview ended due to suspicious activity (repeated tab switching detected). Score: 0/100.",
            fromReload: true,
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

  const isSessionActive = Boolean(
    !loading &&
      !error &&
      interview &&
      interview.status !== "completed" &&
      !interview.terminationReason &&
      !finalSummary &&
      !terminatedSummary &&
      !isFinalizingTermination &&
      !terminationError
  );

  const handleMicActivity = useCallback((phase) => {
    if (phase === "starting") {
      isMicFlowActiveRef.current = true;
      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
      if (micFlowTimerRef.current) {
        clearTimeout(micFlowTimerRef.current);
      }
      micFlowTimerRef.current = setTimeout(() => {
        isMicFlowActiveRef.current = false;
        micFlowTimerRef.current = null;
      }, 15000);
    } else if (phase === "started" || phase === "ended") {
      if (micFlowTimerRef.current) {
        clearTimeout(micFlowTimerRef.current);
      }
      micFlowTimerRef.current = setTimeout(() => {
        isMicFlowActiveRef.current = false;
        micFlowTimerRef.current = null;
      }, 400);
    }
  }, []);

  const persistTabTermination = useCallback(async () => {
    setIsFinalizingTermination(true);
    setTerminationError("");

    const retryDelays = [2000, 4000, 6000, 8000];
    const maxAttempts = retryDelays.length + 1;
    let lastError = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        console.log(
          `[TERMINATE-CLIENT] Sending POST ${API_URL}/interviews/${id}/terminate (attempt ${attempt}/${maxAttempts}) at ${new Date().toISOString()}`
        );
        const res = await axios.post(
          `${API_URL}/interviews/${id}/terminate`,
          { reason: "tab_switch" },
          { timeout: 65000 }
        );
        console.log(
          `[TERMINATE-CLIENT] Termination API call resolved for interviewId=${id} (status=${res.status}) at ${new Date().toISOString()}:`,
          res.data
        );

        const confirmedFeedback =
          res.data?.overallFeedback ||
          "Interview ended due to suspicious activity (repeated tab switching detected). Score: 0/100.";

        setInterview((prev) =>
          prev
            ? {
                ...prev,
                status: res.data?.status || "in-progress",
                terminationReason: res.data?.terminationReason || "tab_switch",
                overallScore: 0,
                overallFeedback: confirmedFeedback,
                questions: Array.isArray(res.data?.questions)
                  ? res.data.questions
                  : prev.questions,
              }
            : prev
        );

        setIsFinalizingTermination(false);
        setTerminatedSummary({
          overallFeedback: confirmedFeedback,
          fromReload: false,
        });
        return;
      } catch (err) {
        lastError = err;
        const status = err.response?.status;
        const errorType =
          err.code === "ECONNABORTED" ||
          String(err.message || "").toLowerCase().includes("timeout")
            ? "TIMEOUT"
            : !err.response
            ? "NETWORK_ERROR"
            : `HTTP_ERROR_${status}`;
        console.log(
          `[TERMINATE-CLIENT] Termination API call failed (${errorType}) on attempt ${attempt}/${maxAttempts} for interviewId=${id} at ${new Date().toISOString()}:`,
          err
        );
        if (status && status < 500 && status !== 429) {
          break;
        }
        if (attempt < maxAttempts) {
          await new Promise((resolve) =>
            setTimeout(resolve, retryDelays[attempt - 1] || 3000)
          );
        }
      }
    }

    console.error("Terminate interview error:", lastError);
    setIsFinalizingTermination(false);
    setTerminationError(
      lastError?.response?.data?.message ||
        "We detected 3 tab switches and locked your session, but could not confirm saving the termination record with the server. Please click Retry to save."
    );
  }, [id]);

  const triggerTabTermination = useCallback(async () => {
    if (isTerminatingRef.current) return;
    isTerminatingRef.current = true;
    setWarningToast(null);
    setShowReviewModal(false);
    await persistTabTermination();
  }, [persistTabTermination]);

  const handleStrikeDetection = useCallback(() => {
    if (isUnloadingRef.current || isTerminatingRef.current || isAwayRef.current) return;

    const now = Date.now();
    if (now - lastStrikeAtRef.current < 1000) return;

    isAwayRef.current = true;
    lastStrikeAtRef.current = now;

    const nextStrike = strikeCountRef.current + 1;
    strikeCountRef.current = nextStrike;

    if (nextStrike === 1) {
      setWarningToast({
        id: now,
        variant: "warning",
        title: "Tab Switch Detected (Warning 1 of 2)",
        message:
          "Tab switch detected. Please remain on this page — leaving again may end your interview.",
      });
    } else if (nextStrike === 2) {
      setWarningToast({
        id: now,
        variant: "danger",
        title: "Final Warning (Warning 2 of 2)",
        message:
          "Final warning: switching tabs one more time will immediately end this interview.",
      });
    } else {
      console.log(
        `[TERMINATE-CLIENT] 3rd strike detected for interviewId=${id} at ${new Date().toISOString()} — initiating termination call`
      );
      triggerTabTermination();
    }
  }, [id, triggerTabTermination]);

  useEffect(() => {
    if (!isSessionActive) return;

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (blurTimerRef.current) {
          clearTimeout(blurTimerRef.current);
          blurTimerRef.current = null;
        }
        if (isMicFlowActiveRef.current) {
          isMicFlowActiveRef.current = false;
        }
        handleStrikeDetection();
      } else if (document.hasFocus()) {
        isAwayRef.current = false;
      }
    };

    const onWindowBlur = () => {
      if (isUnloadingRef.current || isTerminatingRef.current || isAwayRef.current) return;
      if (isMicFlowActiveRef.current && !document.hidden) return;

      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current);
      }
      blurTimerRef.current = setTimeout(() => {
        blurTimerRef.current = null;
        if (isUnloadingRef.current || isTerminatingRef.current || isAwayRef.current) return;
        if (isMicFlowActiveRef.current && !document.hidden) return;
        if (document.hidden || !document.hasFocus()) {
          handleStrikeDetection();
        }
      }, 150);
    };

    const onWindowFocus = () => {
      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
      if (!document.hidden) {
        isAwayRef.current = false;
      }
      if (isMicFlowActiveRef.current) {
        if (micFlowTimerRef.current) {
          clearTimeout(micFlowTimerRef.current);
        }
        micFlowTimerRef.current = setTimeout(() => {
          isMicFlowActiveRef.current = false;
          micFlowTimerRef.current = null;
        }, 400);
      }
    };

    const onUnloadIntent = () => {
      isUnloadingRef.current = true;
      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("focus", onWindowFocus);
    window.addEventListener("beforeunload", onUnloadIntent);
    window.addEventListener("pagehide", onUnloadIntent);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("focus", onWindowFocus);
      window.removeEventListener("beforeunload", onUnloadIntent);
      window.removeEventListener("pagehide", onUnloadIntent);
      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
      if (micFlowTimerRef.current) {
        clearTimeout(micFlowTimerRef.current);
        micFlowTimerRef.current = null;
      }
    };
  }, [isSessionActive, handleStrikeDetection]);

  useEffect(() => {
    if (!terminatedSummary || terminatedSummary.fromReload) return;

    let intervalId = null;

    const startCountdown = () => {
      if (intervalId !== null || document.hidden) return;
      setRedirectSeconds(6);
      intervalId = setInterval(() => {
        setRedirectSeconds((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(intervalId);
            navigate("/dashboard", { replace: true });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    };

    if (!document.hidden) {
      startCountdown();
    }

    const onReturn = () => {
      if (!document.hidden) {
        startCountdown();
      }
    };

    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);

    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
      if (intervalId !== null) {
        clearInterval(intervalId);
      }
    };
  }, [terminatedSummary, navigate]);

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

      const { aiReview, isLastQuestion, overallScore, overallFeedback, nextQuestionIndex, nextQuestion } = res.data;

      if (isTerminatingRef.current) return;

      if (!isLastQuestion && nextQuestion && typeof nextQuestionIndex === "number") {
        setInterview((prev) => {
          if (!prev || !Array.isArray(prev.questions)) return prev;
          const updatedQuestions = prev.questions.map((qItem, qIdx) =>
            qIdx === nextQuestionIndex ? { ...qItem, ...nextQuestion } : qItem
          );
          return { ...prev, questions: updatedQuestions };
        });
      }

      setReviewData(aiReview);
      setShowReviewModal(true);

      if (isLastQuestion) {
        setFinalSummary({
          overallScore,
          overallFeedback,
        });
      }

    } catch (err) {
      if (isTerminatingRef.current) return;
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

  if (isFinalizingTermination) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white p-8 sm:p-12 rounded-2xl border border-rose-200/90 shadow-sm text-center space-y-6">
          <div className="w-12 h-12 rounded-full border-4 border-rose-600 border-t-transparent animate-spin mx-auto"></div>
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-stone-950 tracking-tight">
              Ending Interview — Saving Session Record...
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-lg mx-auto">
              Repeated tab switching detected. Waiting for server confirmation before finalizing your transcript — this may take a few moments if the server is waking up.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (terminationError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white p-8 sm:p-12 rounded-2xl border border-rose-200/90 shadow-sm text-center space-y-8">
          <div className="w-16 h-16 rounded-2xl bg-rose-600 flex items-center justify-center mx-auto shadow-sm">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-stone-950 tracking-tight">
              Interview Ended — Confirmation Pending
            </h1>
            {interview && (
              <p className="text-sm text-stone-600">
                Role: <strong className="text-stone-900">{interview.jobTitle}</strong> &bull; Sector: <strong className="text-stone-900">{interview.jobField}</strong>
              </p>
            )}
          </div>

          <div className="p-6 rounded-2xl bg-rose-50/70 border border-rose-200/90 text-left space-y-2">
            <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              Save Confirmation Needed
            </h4>
            <p className="text-sm text-stone-700 leading-relaxed">{terminationError}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={persistTabTermination}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-sm transition-all"
            >
              Retry Ending Session
            </button>
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm font-semibold text-xs transition-all"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (terminatedSummary) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white p-8 sm:p-12 rounded-2xl border border-rose-200/90 shadow-sm text-center space-y-8">

          <div className="w-16 h-16 rounded-2xl bg-rose-600 flex items-center justify-center mx-auto shadow-sm">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-stone-950 tracking-tight">
              Interview Ended — Suspicious Activity Detected
            </h1>
            {interview && (
              <p className="text-sm text-stone-600">
                Role: <strong className="text-stone-900">{interview.jobTitle}</strong> &bull; Sector: <strong className="text-stone-900">{interview.jobField}</strong>
              </p>
            )}
          </div>

          <div className="p-6 rounded-2xl bg-rose-50/70 border border-rose-200/90 inline-block max-w-sm mx-auto w-full">
            <div className="text-[11px] uppercase tracking-[0.14em] text-rose-500 font-bold mb-1">
              Session Score
            </div>
            <div className="text-5xl font-black text-rose-600 tabular-nums">
              0 / 100
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-stone-50 border border-stone-200/90 text-left space-y-2">
            <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Reason for Termination
            </h4>
            <p className="text-sm text-stone-700 leading-relaxed">
              {terminatedSummary.overallFeedback}
            </p>
            <p className="text-xs text-stone-500 leading-relaxed">
              Any answers you submitted prior to termination have been saved in your Interview History. The session credit used to start this interview is not refunded.
            </p>
          </div>

          {redirectSeconds !== null && (
            <p className="text-xs font-semibold text-stone-500 tabular-nums">
              Returning to Dashboard in {redirectSeconds} second{redirectSeconds === 1 ? "" : "s"}...
            </p>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
            >
              Return to Dashboard
            </Link>
            <Link
              to="/history"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm font-semibold text-xs transition-all"
            >
              View Interview History
            </Link>
          </div>

        </div>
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
      <Toast toast={warningToast} onDismiss={() => setWarningToast(null)} />
      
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
                  <VoiceInput
                    onTranscript={setAnswerText}
                    textValue={answerText}
                    onMicActivity={handleMicActivity}
                  />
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
