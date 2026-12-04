import React, { Suspense, lazy, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import HeroRobotFallback from "../components/HeroRobotFallback";
import {
  BrainCircuit,
  Mic,
  LineChart,
  MessageSquareText,
  Layers,
  FileText,
  BadgeCheck,
  Coins,
  ArrowRight,
  ArrowUpRight,
  LogIn,
} from "lucide-react";

const Hero3DAccent = lazy(() => import("../components/Hero3DAccent"));

class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

const LandingPage = () => {
  const { user } = useAuth();
  const [enable3D, setEnable3D] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updatePreference = () => {
      setEnable3D(mediaQuery.matches && !motionQuery.matches);
    };

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    motionQuery.addEventListener("change", updatePreference);

    return () => {
      mediaQuery.removeEventListener("change", updatePreference);
      motionQuery.removeEventListener("change", updatePreference);
    };
  }, []);

  const dashboardPath = user?.userType === "admin" ? "/admin/dashboard" : "/dashboard";

  return (
    <div className="flex flex-col min-h-screen bg-stone-50">
      {/* Hero Section with Prominent Studio Robot Visual */}
      <section className="relative overflow-hidden bg-stone-50 pt-12 pb-16 md:pt-16 md:pb-24 border-b border-stone-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 text-center lg:text-left space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200/90 text-stone-700 text-xs font-semibold shadow-sm">
                <BrainCircuit className="w-4 h-4 text-blue-600" />
                <span>Gemini-Powered Mock Interviews &bull; Voice &amp; Text</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-stone-950 leading-[1.08]">
                Practice like the real round.{" "}
                <span className="block mt-2 text-blue-600">
                  Walk in prepared.
                </span>
              </h1>

              <p className="max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-stone-600 leading-relaxed">
                Skip generic question banks. SGS AI builds 8+ custom interview questions around your exact job title, sector, qualification, and experience&mdash;then critiques every answer with what worked, what&apos;s missing, and a stronger sample response.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                {user ? (
                  <Link
                    to={dashboardPath}
                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm sm:text-base shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2.5 transition-all"
                  >
                    <span>Jump Into Your Dashboard</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2.5 transition-all"
                    >
                      <span>Claim 5 Free Practice Credits</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 font-semibold text-sm sm:text-base border border-stone-200/90 shadow-sm flex items-center justify-center gap-2 transition-all"
                    >
                      <LogIn className="w-4 h-4 text-stone-600" />
                      <span>Sign In</span>
                    </Link>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-2 text-xs font-semibold text-stone-600">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  5 free credits on signup
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="w-4 h-4 text-blue-600" />
                  Voice dictation or typing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <LineChart className="w-4 h-4 text-amber-600" />
                  Scored out of 100
                </span>
              </div>
            </div>

            {/* Large Prominent Studio Robot Visual */}
            <div className="lg:col-span-6 flex items-center justify-center">
              <div className="relative w-full max-w-[460px] lg:max-w-[540px] h-[290px] sm:h-[360px] md:h-[440px] lg:h-[500px] rounded-3xl bg-gradient-to-b from-stone-100/90 via-white to-stone-100/60 border border-stone-200/90 shadow-sm flex items-center justify-center overflow-hidden pointer-events-none">
                <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-blue-100/50 blur-3xl"></div>
                <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-amber-100/50 blur-3xl"></div>

                {enable3D ? (
                  <CanvasErrorBoundary fallback={<HeroRobotFallback className="p-6" />}>
                    <Suspense fallback={<HeroRobotFallback className="p-6" />}>
                      <Hero3DAccent />
                    </Suspense>
                  </CanvasErrorBoundary>
                ) : (
                  <HeroRobotFallback className="p-4" />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Section */}
      <section className="py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600">
              Built for Focused Prep
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight">
              Everything you need to sharpen your answers before interview day
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-7 rounded-2xl bg-white border border-stone-200/90 shadow-sm hover:border-blue-300 transition-all">
              <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center mb-5">
                <BrainCircuit className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-stone-950 mb-2.5">
                Tailored to Your Exact Role
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Pick from 10 career fields&mdash;including Tech, Medical, Defence/SSB, Finance, Management, and Design&mdash;and match difficulty and experience level to your target job.
              </p>
            </div>

            <div className="p-7 rounded-2xl bg-white border border-stone-200/90 shadow-sm hover:border-blue-300 transition-all">
              <div className="w-11 h-11 rounded-xl bg-stone-100 border border-stone-200/80 flex items-center justify-center mb-5">
                <Mic className="w-5 h-5 text-stone-800" />
              </div>
              <h3 className="text-lg font-bold text-stone-950 mb-2.5">
                Speak Out Loud with Voice Input
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Dictate your answers hands-free using built-in browser speech recognition&mdash;or type them in&mdash;to build real vocal fluency and composure under interview pressure.
              </p>
            </div>

            <div className="p-7 rounded-2xl bg-white border border-stone-200/90 shadow-sm hover:border-blue-300 transition-all">
              <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center mb-5">
                <LineChart className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="text-lg font-bold text-stone-950 mb-2.5">
                Instant Coaching on Every Reply
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Right after each response, see what you nailed, what key concepts were missing, an optimized sample answer, and a score out of 100.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Session Flow & Credit Callout */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-6 sm:p-10 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-100 pb-6">
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400">
                  From Setup to Transcript
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight">
                  Three simple steps per mock session
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-xs font-bold self-start md:self-auto">
                <Coins className="w-4 h-4 text-amber-600" />
                <span>1 Credit = 1 Full AI Interview</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/90 flex items-center justify-center text-blue-600 shadow-sm">
                    <Layers className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-stone-400">01</span>
                </div>
                <h3 className="text-base font-bold text-stone-950">
                  Configure Your Session
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Select your job field, target title, experience level, difficulty, and interview environment&mdash;from MNCs and startups to hospitals and armed forces boards.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/90 flex items-center justify-center text-stone-800 shadow-sm">
                    <MessageSquareText className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-stone-400">02</span>
                </div>
                <h3 className="text-base font-bold text-stone-950">
                  Answer 8+ Custom Questions
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Work through each question using voice or text with live progress tracking and immediate per-answer Gemini AI evaluation before moving on.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/90 flex items-center justify-center text-emerald-600 shadow-sm">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-stone-400">03</span>
                </div>
                <h3 className="text-base font-bold text-stone-950">
                  Review Your Full Transcript
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Receive your overall composite score out of 100 and summary feedback, with word-for-word transcripts saved in your Interview History.
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl bg-stone-900 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
                  <Coins className="w-4 h-4" />
                  <span>Start Free &bull; Top Up Anytime</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  New candidate accounts start with 5 free credits
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Try five complete AI mock interviews right away. Need more rounds later? Credit packages start at ₹99 with live admin support chat.
                </p>
              </div>

              <div className="shrink-0 w-full md:w-auto">
                {user ? (
                  <Link
                    to={dashboardPath}
                    className="w-full md:w-auto px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Open Dashboard</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="w-full md:w-auto px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Create Free Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
