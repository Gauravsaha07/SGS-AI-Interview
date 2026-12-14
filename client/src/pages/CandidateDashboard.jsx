import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { API_URL } from "../config/api";
import { Play, History, Coins, Sparkles, Trophy, Award, ArrowRight, UserCheck, ShieldAlert, CreditCard } from "lucide-react";

const CandidateDashboard = () => {
  const { user, credits } = useAuth();
  const [historyCount, setHistoryCount] = useState(0);
  const [recentInterviews, setRecentInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get(`${API_URL}/interviews/history`);
        setHistoryCount(res.data.count || 0);
        setRecentInterviews((res.data.history || []).slice(0, 3));
      } catch (err) {
        console.error("Fetch dashboard interview history error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        <div className="lg:col-span-8 xl:col-span-9 space-y-8">
          
          <div className="rounded-2xl bg-white border border-stone-200/90 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-50 border border-stone-200/90 text-blue-600 text-[11px] font-bold uppercase tracking-[0.14em]">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Candidate Practice Center</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight">
                Welcome back, {user?.name}! 👋
              </h1>
              <p className="text-sm text-stone-600">
                Qualification: <strong className="text-stone-900 font-semibold">{user?.qualification}</strong> &bull; Location: <strong className="text-stone-900 font-semibold">{user?.location}</strong>
              </p>
            </div>

            <Link
              to="/interview/resume"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-xs shadow-sm transition-all shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Start New Interview</span>
            </Link>
          </div>

          {loading ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-stone-200/90 shadow-sm text-stone-600 text-sm animate-pulse">
              Loading your dashboard statistics...
            </div>
          ) : historyCount === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-stone-200/90 shadow-sm space-y-4">
              <div className="w-14 h-14 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center mx-auto text-blue-600">
                <Trophy className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-stone-950">You have not given any interviews yet</h3>
              <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                Kickstart your career preparation! Practice custom AI interview questions tailored to your field and qualification.
              </p>
              <div className="pt-2 flex items-center justify-center gap-4">
                <Link
                  to="/interview/resume"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm shadow-blue-600/20 transition-all"
                >
                  <Play className="w-4 h-4 fill-white" />
                  Start Interview Practice
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              
              {recentInterviews.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600">
                      Recent Interview Practice Sessions
                    </h3>
                    <Link to="/history" className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1">
                      View All <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <Link
                      to="/interview/resume"
                      className="p-5 rounded-2xl border-2 border-dashed border-stone-300 bg-white/70 hover:bg-white hover:border-blue-400 transition-all flex flex-col items-center justify-center text-center gap-2 min-h-[180px] group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-stone-100 group-hover:bg-blue-600 text-stone-700 group-hover:text-white flex items-center justify-center transition-colors">
                        <Play className="w-4 h-4" />
                      </div>
                      <div className="text-sm font-bold text-stone-900 group-hover:text-blue-600 transition-colors">
                        Start New Interview
                      </div>
                      <div className="text-[11px] text-stone-500">
                        1 Credit per session
                      </div>
                    </Link>

                    {recentInterviews.map((inv) => {
                      const isCompleted = inv.status === "completed";
                      const isTabTerminated = !isCompleted && inv.terminationReason === "tab_switch";
                      const scoreVal = isCompleted ? inv.overallScore : 0;
                      const barWidthClass =
                        scoreVal >= 90
                          ? "w-11/12"
                          : scoreVal >= 75
                          ? "w-4/5"
                          : scoreVal >= 60
                          ? "w-2/3"
                          : scoreVal >= 40
                          ? "w-1/2"
                          : scoreVal > 0
                          ? "w-1/4"
                          : "w-0";

                      return (
                        <Link
                          key={inv._id}
                          to="/history"
                          className="p-5 rounded-2xl bg-white border border-stone-200/90 shadow-sm hover:border-blue-300 transition-all flex flex-col justify-between gap-4 group min-h-[180px]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200/80 text-stone-800 font-bold text-xs flex items-center justify-center shrink-0">
                              {inv.jobField?.slice(0, 2).toUpperCase() || "AI"}
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${
                              isCompleted
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                : isTabTerminated
                                ? "bg-rose-50 text-rose-700 border-rose-200/80"
                                : "bg-amber-50 text-amber-800 border-amber-200/80"
                            }`}>
                              {isCompleted ? `${inv.overallScore}/100` : "0/100"}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="text-sm font-bold text-stone-950 group-hover:text-blue-600 transition-colors line-clamp-1">
                              {inv.jobTitle}
                            </div>
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
                              {new Date(inv.createdAt).toLocaleDateString()} &bull; {inv.jobField}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="text-[11px] text-stone-600 font-medium">
                              {inv.experienceLevel} &bull; {inv.difficulty}
                            </div>
                            <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isCompleted ? "bg-blue-600" : isTabTerminated ? "bg-rose-500" : "bg-amber-500"
                                } ${barWidthClass}`}
                              ></div>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400">
                  Total Sessions
                </div>
                <div className="p-5 rounded-2xl bg-white border border-stone-200/90 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center text-blue-600 shrink-0">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-base font-bold text-stone-950 tabular-nums">{historyCount} Session(s) Recorded</div>
                      <div className="text-xs text-stone-600">Review word-for-word transcripts or start a new practice session</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      to="/history"
                      className="px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm font-semibold text-xs flex items-center gap-2 transition-all"
                    >
                      <History className="w-3.5 h-3.5 text-stone-600" />
                      Check History
                    </Link>
                    <Link
                      to="/interview/resume"
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm shadow-blue-600/20 flex items-center gap-2 transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      Start New Interview
                    </Link>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>

        <aside className="lg:col-span-4 xl:col-span-3 space-y-5">
          
          <div className="p-6 rounded-2xl bg-white border border-stone-200/90 shadow-sm text-center space-y-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center mx-auto">
              <Coins className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="text-3xl font-black text-stone-950 tracking-tight tabular-nums">{credits} Credits</div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400 mt-1">
                Available Credits
              </div>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                to="/buy-credits"
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm shadow-blue-600/20 transition-all text-center"
              >
                Buy More
              </Link>
              <Link
                to="/credit-history"
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm font-semibold text-xs transition-all text-center"
              >
                Credit History
              </Link>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-stone-900 text-white shadow-sm space-y-3">
            <h4 className="text-base font-extrabold tracking-tight text-amber-400">Top Up Practice Credits</h4>
            <p className="text-xs text-stone-300 leading-relaxed">
              1 Interview Session costs 1 Credit. Get instant packages starting at ₹99.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                to="/buy-credits"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-all"
              >
                View Packages
              </Link>
              <Link
                to="/credit-history"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all"
              >
                Credit History
              </Link>
            </div>
          </div>

        </aside>

      </div>
    </div>
  );
};

export default CandidateDashboard;
