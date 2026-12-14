import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_URL } from "../config/api";
import { History, ChevronDown, ChevronUp, Trophy, Calendar, Briefcase, Award, Sparkles, MessageSquare, CheckCircle2, AlertCircle, ShieldAlert } from "lucide-react";

const isTabSwitchTermination = (record) =>
  Boolean(record && record.status !== "completed" && record.terminationReason === "tab_switch");

const getSessionSummaryText = (record) => {
  if (!record) return "";
  if (record.status === "completed") {
    return record.overallFeedback;
  }
  if (isTabSwitchTermination(record)) {
    return "Interview ended due to suspicious activity (repeated tab switching detected). Score: 0/100.";
  }
  return "Incomplete interview session (0/100). This session was abandoned or interrupted before completion.";
};

const InterviewHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_URL}/interviews/history`);
      setHistory(res.data.history || []);
    } catch (err) {
      console.error("Fetch history error:", err);
      setError("Failed to fetch interview history");
    } finally {
      setLoading(false);
    }
  };

  const loadTranscript = async (id) => {
    if (selectedInterview?._id === id) {
      setSelectedInterview(null);
      return;
    }

    try {
      const res = await axios.get(`${API_URL}/interviews/${id}?transcript=true`);
      const detail = res.data.interview;
      setSelectedInterview(detail);
      if (detail) {
        setHistory((prev) =>
          prev.map((entry) =>
            entry._id === id
              ? {
                  ...entry,
                  status: detail.status,
                  terminationReason: detail.terminationReason || "",
                  overallScore: detail.status === "completed" ? detail.overallScore : 0,
                }
              : entry
          )
        );
      }
    } catch (err) {
      console.error("Load transcript error:", err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-stone-200/90 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-stone-200/90 text-blue-600 text-[11px] font-bold uppercase tracking-[0.14em] mb-2 shadow-sm">
            <History className="w-3.5 h-3.5 text-blue-600" />
            Interview Transcripts &amp; Archives
          </div>
          <h1 className="text-3xl font-extrabold text-stone-950 tracking-tight">
            Interview History
          </h1>
        </div>

        <div className="text-xs font-semibold text-stone-700 bg-white px-4 py-2 rounded-full border border-stone-200/90 shadow-sm tabular-nums">
          Total Recorded Sessions: <span className="text-blue-600 font-bold">{history.length}</span>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-stone-500 text-sm animate-pulse bg-white rounded-2xl border border-stone-200/90 shadow-sm">
          Loading past interview sessions...
        </div>
      ) : history.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-stone-200/90 shadow-sm text-stone-500 space-y-2">
          <MessageSquare className="w-10 h-10 mx-auto text-stone-400" />
          <h3 className="text-base font-bold text-stone-950">No interview records found</h3>
          <p className="text-xs">Start a practice session from your candidate dashboard to build your transcript history.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => {
            const isExpanded = selectedInterview?._id === item._id;
            const isCompleted = item.status === "completed";
            const isTabTerminated = isTabSwitchTermination(item);
            const selectedIsTabTerminated = isTabSwitchTermination(selectedInterview);

            return (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden transition-all shadow-sm hover:border-blue-300"
              >
                
                <button
                  onClick={() => loadTranscript(item._id)}
                  className="w-full p-5 sm:p-6 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-stone-50/70 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-stone-100 border border-stone-200/80 flex items-center justify-center text-blue-600 shrink-0 mt-0.5">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-blue-600 uppercase tracking-wider">{item.jobField}</span>
                        <span className="text-stone-300">&bull;</span>
                        <span className="text-stone-500">{item.interviewType}</span>
                        {item.interviewRound && (
                          <>
                            <span className="text-stone-300">&bull;</span>
                            <span className="font-semibold text-stone-700">{item.interviewRound}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-stone-950 flex flex-wrap items-center gap-2.5">
                        <span>{item.jobTitle}</span>
                        {isCompleted ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/80 text-[10px] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Completed
                          </span>
                        ) : isTabTerminated ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200/80 text-[10px] inline-flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" /> Terminated — Suspicious Activity
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold border border-amber-200/80 text-[10px] inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> Incomplete
                          </span>
                        )}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                        <span>Exp: {item.experienceLevel}</span>
                        <span>&bull;</span>
                        <span>Difficulty: {item.difficulty}</span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-stone-400" />
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-stone-400 font-bold">Overall Score</div>
                      <div className={`text-xl font-extrabold tabular-nums ${isCompleted ? "text-emerald-600" : isTabTerminated ? "text-rose-600" : "text-amber-600"}`}>
                        {isCompleted ? item.overallScore : 0} / 100
                      </div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-stone-900 text-white flex items-center justify-center shadow-sm">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </button>

                {isExpanded && selectedInterview && (
                  <div className="p-6 border-t border-stone-200/90 bg-stone-50/70 space-y-6">
                    
                    <div className="p-5 rounded-xl bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-bold text-blue-700 uppercase tracking-wider flex flex-wrap items-center gap-2">
                          <span>Interview Session Transcript</span>
                          {selectedInterview.interviewRound && (
                            <span className="px-2.5 py-0.5 rounded-full bg-white text-stone-700 text-[10px] border border-stone-200/90 normal-case font-semibold">
                              {selectedInterview.interviewRound}
                            </span>
                          )}
                          {!isCompleted && (
                            selectedIsTabTerminated ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] border border-rose-200 inline-flex items-center gap-1">
                                <ShieldAlert className="w-3 h-3" />
                                Terminated — Suspicious Activity
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] border border-amber-200">
                                Session Incomplete / Abandoned
                              </span>
                            )
                          )}
                        </div>
                        <p className="text-xs text-stone-700 mt-1.5 leading-relaxed">{getSessionSummaryText(selectedInterview)}</p>
                      </div>
                      <div className={`px-4 py-2 rounded-full font-black text-base border shrink-0 tabular-nums ${
                        isCompleted
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : selectedIsTabTerminated
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}>
                        Overall Score: {isCompleted ? selectedInterview.overallScore : 0} / 100
                      </div>
                    </div>

                    {(() => {
                      const transcriptQuestions = isCompleted
                        ? selectedInterview.questions || []
                        : (selectedInterview.questions || []).filter(
                            (q) => q.candidateAnswer && q.candidateAnswer.trim() !== ""
                          );

                      return transcriptQuestions.length === 0 ? (
                        <div className="p-6 text-center text-stone-500 text-xs italic bg-white rounded-xl border border-stone-200/90">
                          No questions were answered during this session.
                        </div>
                      ) : (
                        <div className="space-y-6 font-mono text-xs">
                          {transcriptQuestions.map((q, idx) => {
                            const num = String(idx + 1).padStart(2, "0");

                          return (
                            <div key={idx} className="p-6 rounded-2xl bg-white border border-stone-200/90 shadow-sm space-y-4">
                              
                              <div className="space-y-1.5">
                                <div className="text-blue-600 font-bold uppercase tracking-wider">
                                  AI Generated Question {num}:
                                </div>
                                <div className="text-stone-950 text-sm font-sans font-semibold pl-3 border-l-2 border-blue-600">
                                  {q.question}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div className="text-stone-700 font-bold uppercase tracking-wider">
                                  Candidate Answer {num}:
                                </div>
                                <div className="text-stone-700 text-sm font-sans pl-3 border-l-2 border-stone-400 bg-stone-50 p-3.5 rounded-r-xl">
                                  {q.candidateAnswer || "(No answer recorded)"}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <div className="text-amber-700 font-bold uppercase tracking-wider">
                                  AI Review on Candidate Answer {num}:
                                </div>
                                <div className="space-y-2 font-sans text-xs bg-stone-50 p-4 rounded-xl border border-stone-200/80">
                                  {typeof q.aiReview?.isCorrect === "boolean" ? (
                                    <>
                                      <div
                                        className={`font-bold ${
                                          q.aiReview.isCorrect ? "text-emerald-700" : "text-rose-700"
                                        }`}
                                      >
                                        <strong>Result:</strong> {q.aiReview.isCorrect ? "Correct" : "Incorrect"}
                                      </div>
                                      <div className="text-stone-700 font-medium">
                                        <strong>Evaluation:</strong> {q.aiReview.evaluation}
                                      </div>
                                      {!q.aiReview.isCorrect && q.aiReview.correctAnswer && (
                                        <div className="text-blue-700 font-semibold space-y-1">
                                          <div><strong>Correct Answer:</strong></div>
                                          <pre className="font-mono text-xs text-stone-800 bg-white p-3 rounded-lg border border-stone-200/80 whitespace-pre-wrap overflow-x-auto">
                                            {q.aiReview.correctAnswer}
                                          </pre>
                                        </div>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      <div className="text-emerald-700 font-semibold">
                                        <strong>Strengths:</strong> {q.aiReview?.strengths || "Good clear response."}
                                      </div>
                                      <div className="text-amber-800 font-semibold">
                                        <strong>Missing Points:</strong> {q.aiReview?.missing || "Could elaborate with deeper technical metrics."}
                                      </div>
                                      <div className="text-blue-700 font-semibold">
                                        <strong>Better Way to Answer:</strong> {q.aiReview?.betterAnswer || "Structure response using STAR format."}
                                      </div>
                                    </>
                                  )}
                                  {q.aiReview?.score > 0 && (
                                    <div className="text-stone-500 pt-2 border-t border-stone-200 font-mono tabular-nums">
                                      Question Score: <strong className="text-stone-950">{q.aiReview.score}/100</strong>
                                    </div>
                                  )}
                                </div>
                              </div>

                            </div>
                          );
                        })}
                        </div>
                      );
                    })()}

                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default InterviewHistoryPage;
