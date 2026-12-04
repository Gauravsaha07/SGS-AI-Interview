import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { API_URL } from "../config/api";
import { Sparkles, Play, AlertTriangle, Layers, Briefcase, Award, Gauge, Building2, Coins } from "lucide-react";

const JOB_FIELDS = [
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
];

const EXPERIENCE_LEVELS = [
  "Fresher",
  "1 year",
  "2 years",
  "3 years",
  "4 years",
  "5+ years",
];

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const INTERVIEW_TYPES = [
  "Top Tech Giant / MNC",
  "Fast-Growing Startup",
  "Government / Public Sector",
  "Hospital / Clinical",
  "School / University",
  "Armed Forces Board",
];

const InterviewSetupPage = () => {
  const { user, credits, updateCredits } = useAuth();
  const navigate = useNavigate();

  const [jobField, setJobField] = useState(JOB_FIELDS[0]);
  const [jobTitle, setJobTitle] = useState("");
  const [experienceLevel, setExperienceLevel] = useState(EXPERIENCE_LEVELS[0]);
  const [difficulty, setDifficulty] = useState(DIFFICULTIES[1]);
  const [interviewType, setInterviewType] = useState(INTERVIEW_TYPES[0]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (credits < 1) {
      setError("Insufficient credits — please buy more");
      return;
    }

    if (!jobTitle.trim()) {
      setError("Please enter a target Job Title / Role");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/interviews/start`, {
        jobField,
        jobTitle: jobTitle.trim(),
        experienceLevel,
        difficulty,
        interviewType,
      });

      if (typeof res.data.creditsRemaining === "number") {
        updateCredits(res.data.creditsRemaining);
      }

      navigate(`/interview/session/${res.data.interviewId}`);
    } catch (err) {
      console.error("Start interview setup error:", err);
      setError(err.response?.data?.message || "Failed to initialize interview");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200/90 shadow-sm space-y-8">
        
        <div className="space-y-2 border-b border-stone-100 pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-50 border border-stone-200/90 text-blue-600 text-[11px] font-bold uppercase tracking-[0.14em]">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            Interview Configuration
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight">
            Configure Your AI Interview Session
          </h1>
          <p className="text-xs text-stone-600">
            Gemini AI will analyze your qualification (<strong className="text-stone-900">{user?.qualification}</strong>) and generate a minimum of 8 custom questions.
          </p>
        </div>

        {credits < 1 ? (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-rose-700 text-xs font-semibold">
              <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
              <span>Insufficient credits — please buy more to start an interview.</span>
            </div>
            <Link
              to="/buy-credits"
              className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-xs shrink-0 shadow-sm text-center transition-colors"
            >
              Buy Credits (1 Credit = ₹99)
            </Link>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-stone-50 border border-stone-200/90 text-xs">
            <span className="text-stone-700 font-medium">
              1 Credit will be deducted upon starting this session.
            </span>
            <span className="font-bold text-amber-800 bg-amber-50 border border-amber-200/90 px-3 py-1 rounded-full flex items-center gap-1.5 self-start sm:self-auto tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {credits} Credits Available
            </span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200/90 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div>
            <label className="block text-xs font-bold text-stone-800 mb-2 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              1. Job Field / Sector
            </label>
            <select
              value={jobField}
              onChange={(e) => setJobField(e.target.value)}
              className="w-full px-4 py-3 bg-stone-50 focus:bg-white border border-stone-200/90 rounded-xl text-stone-950 text-xs focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all"
            >
              {JOB_FIELDS.map((field) => (
                <option key={field} value={field}>
                  {field}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-2 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-blue-600" />
              2. Job Title / Specific Role
            </label>
            <input
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Full Stack Developer, AI/ML Engineer, Air Force Pilot, Staff Nurse"
              className="w-full px-4 py-3 bg-stone-50 focus:bg-white border border-stone-200/90 rounded-xl text-stone-950 text-xs placeholder-stone-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-2 flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600" />
              3. Experience Level
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {EXPERIENCE_LEVELS.map((exp) => (
                <button
                  type="button"
                  key={exp}
                  onClick={() => setExperienceLevel(exp)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                    experienceLevel === exp
                      ? "bg-stone-900 border-stone-900 text-white shadow-sm"
                      : "bg-stone-50 border-stone-200/90 text-stone-600 hover:bg-stone-100 hover:text-stone-950"
                  }`}
                >
                  {exp}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-2 flex items-center gap-2">
              <Gauge className="w-4 h-4 text-blue-600" />
              4. Difficulty Level
            </label>
            <div className="grid grid-cols-3 gap-3">
              {DIFFICULTIES.map((diff) => (
                <button
                  type="button"
                  key={diff}
                  onClick={() => setDifficulty(diff)}
                  className={`py-3 px-4 rounded-xl text-xs font-bold border text-center transition-all ${
                    difficulty === diff
                      ? diff === "Hard"
                        ? "bg-rose-600 border-rose-600 text-white shadow-sm"
                        : diff === "Medium"
                        ? "bg-amber-600 border-amber-600 text-white shadow-sm"
                        : "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                      : "bg-stone-50 border-stone-200/90 text-stone-600 hover:bg-stone-100 hover:text-stone-950"
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-2 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              5. Interview Setting / Environment Type
            </label>
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
              className="w-full px-4 py-3 bg-stone-50 focus:bg-white border border-stone-200/90 rounded-xl text-stone-950 text-xs focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all"
            >
              {INTERVIEW_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading || credits < 1}
            className="w-full py-4 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm shadow-sm shadow-blue-600/20 flex items-center justify-center gap-3 transition-all"
          >
            {loading ? (
              <span>Generating AI Questions with Gemini...</span>
            ) : credits < 1 ? (
              <span>Insufficient Credits — Please Buy More</span>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Start Practice Session (-1 Credit)</span>
              </>
            )}
          </button>

        </form>

      </div>
    </div>
  );
};

export default InterviewSetupPage;
