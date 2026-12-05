import React from "react";
import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { LayoutDashboard, History, ShoppingBag, CreditCard, ShieldCheck, Bot, Sparkles } from "lucide-react";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

import CandidateDashboard from "./pages/CandidateDashboard";
import ResumeUploadPage from "./pages/ResumeUploadPage";
import InterviewSetupPage from "./pages/InterviewSetupPage";
import InterviewSessionPage from "./pages/InterviewSessionPage";
import InterviewHistoryPage from "./pages/InterviewHistoryPage";
import BuyCreditsPage from "./pages/BuyCreditsPage";
import CreditHistoryPage from "./pages/CreditHistoryPage";

import AdminDashboard from "./pages/AdminDashboard";
import AdminAiChatPage from "./pages/AdminAiChatPage";

const CandidateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.userType === "admin") return <Navigate to="/admin/dashboard" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.userType !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
};

const App = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <div className="text-xs font-semibold text-stone-500">Loading SGS Platform...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-950 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      <Navbar />
      <div className="flex-1 flex">
        {user && (
          <aside className="hidden md:flex flex-col items-center justify-between w-16 shrink-0 bg-white border-r border-stone-200/90 py-5 sticky top-16 h-[calc(100vh-4rem)]">
            <div className="flex flex-col items-center gap-2.5">
              <Link
                to={user.userType === "admin" ? "/admin/dashboard" : "/dashboard"}
                title="Home"
                className="w-10 h-10 rounded-xl bg-stone-900 hover:bg-blue-600 flex items-center justify-center text-white shadow-sm mb-2 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
              </Link>

              {user.userType === "candidate" && (
                <>
                  <Link
                    to="/dashboard"
                    title="Dashboard"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      isActive("/dashboard")
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-stone-500 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/history"
                    title="Interview History"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      isActive("/history")
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-stone-500 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    <History className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/buy-credits"
                    title="Buy Credits"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      isActive("/buy-credits")
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-stone-500 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/credit-history"
                    title="Credit History"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      isActive("/credit-history")
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-stone-500 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                  </Link>
                </>
              )}

              {user.userType === "admin" && (
                <>
                  <Link
                    to="/admin/dashboard"
                    title="Admin Panel"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      isActive("/admin/dashboard")
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-stone-500 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/admin/ai-assistant"
                    title="AI Assistant"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      isActive("/admin/ai-assistant")
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-stone-500 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    <Bot className="w-4 h-4" />
                  </Link>
                </>
              )}
            </div>

            <div
              className="w-9 h-9 rounded-full bg-stone-100 border border-stone-200/90 text-stone-800 text-xs font-bold flex items-center justify-center"
              title={user.name}
            >
              {user.name?.slice(0, 2).toUpperCase() || "U"}
            </div>
          </aside>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1">
            <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/dashboard"
            element={
              <CandidateRoute>
                <CandidateDashboard />
              </CandidateRoute>
            }
          />
          <Route
            path="/interview/resume"
            element={
              <CandidateRoute>
                <ResumeUploadPage />
              </CandidateRoute>
            }
          />
          <Route
            path="/interview/setup"
            element={
              <CandidateRoute>
                <InterviewSetupPage />
              </CandidateRoute>
            }
          />
          <Route
            path="/interview/session/:id"
            element={
              <CandidateRoute>
                <InterviewSessionPage />
              </CandidateRoute>
            }
          />
          <Route
            path="/history"
            element={
              <CandidateRoute>
                <InterviewHistoryPage />
              </CandidateRoute>
            }
          />
          <Route
            path="/buy-credits"
            element={
              <CandidateRoute>
                <BuyCreditsPage />
              </CandidateRoute>
            }
          />
          <Route
            path="/credit-history"
            element={
              <CandidateRoute>
                <CreditHistoryPage />
              </CandidateRoute>
            }
          />

          <Route
            path="/admin/dashboard"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/ai-assistant"
            element={
              <AdminRoute>
                <AdminAiChatPage />
              </AdminRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default App;
