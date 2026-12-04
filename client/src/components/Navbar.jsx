import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sparkles, Coins, LogOut, History, ShoppingBag, LayoutDashboard, Bot, ShieldCheck, CreditCard } from "lucide-react";

const Navbar = () => {
  const { user, credits, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-stone-900 group-hover:bg-blue-600 flex items-center justify-center shadow-sm transition-colors duration-200">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold text-stone-950 tracking-tight">
                SGS AI
              </span>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-blue-600 font-bold -mt-1">
                Interview Platform
              </span>
            </div>
          </Link>

          {user ? (
            <div className="flex items-center gap-4">
              
              {user.userType === "candidate" && (
                <nav className="hidden md:flex items-center gap-1.5 mr-2">
                  <Link
                    to="/dashboard"
                    className={`text-xs font-semibold transition-all px-3.5 py-1.5 rounded-lg ${
                      isActive("/dashboard")
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    Dashboard
                  </Link>

                  <Link
                    to="/history"
                    className={`text-xs font-semibold transition-all px-3.5 py-1.5 rounded-lg ${
                      isActive("/history")
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    Interview History
                  </Link>

                  <Link
                    to="/buy-credits"
                    className={`text-xs font-semibold transition-all px-3.5 py-1.5 rounded-lg ${
                      isActive("/buy-credits")
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    Buy Credits
                  </Link>

                  <Link
                    to="/credit-history"
                    className={`text-xs font-semibold transition-all px-3.5 py-1.5 rounded-lg ${
                      isActive("/credit-history")
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    Credit History
                  </Link>
                </nav>
              )}

              {user.userType === "admin" && (
                <nav className="hidden md:flex items-center gap-1.5 mr-2">
                  <Link
                    to="/admin/dashboard"
                    className={`text-xs font-semibold transition-all px-3.5 py-1.5 rounded-lg ${
                      isActive("/admin/dashboard")
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    Admin Panel
                  </Link>

                  <Link
                    to="/admin/ai-assistant"
                    className={`text-xs font-semibold transition-all px-3.5 py-1.5 rounded-lg ${
                      isActive("/admin/ai-assistant")
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                    }`}
                  >
                    AI Assistant
                  </Link>
                </nav>
              )}

              {user.userType === "candidate" && (
                <Link
                  to="/buy-credits"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 font-bold text-xs tabular-nums hover:bg-amber-100 transition-all cursor-pointer"
                  title="Click to top up credits"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  <span>{credits} Credits</span>
                </Link>
              )}

              <div className="flex items-center gap-2.5 pl-3 border-l border-stone-200">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shadow-sm shrink-0">
                  {user.name?.slice(0, 2).toUpperCase() || "U"}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-stone-950 leading-tight">{user.name}</div>
                  <div className="text-[10px] text-stone-500 capitalize leading-tight">{user.userType}</div>
                </div>

                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-900 hover:bg-blue-600 text-white shadow-sm transition-all"
              >
                Register
              </Link>
            </div>
          )}

        </div>

        {user && (
          <div className="flex md:hidden items-center gap-2 pb-3 pt-2 overflow-x-auto border-t border-stone-100">
            {user.userType === "candidate" && (
              <>
                <Link
                  to="/dashboard"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive("/dashboard")
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Dashboard
                </Link>
                <Link
                  to="/history"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive("/history")
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  Interview History
                </Link>
                <Link
                  to="/buy-credits"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive("/buy-credits")
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Buy Credits
                </Link>
                <Link
                  to="/credit-history"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive("/credit-history")
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Credit History
                </Link>
              </>
            )}

            {user.userType === "admin" && (
              <>
                <Link
                  to="/admin/dashboard"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive("/admin/dashboard")
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin Panel
                </Link>
                <Link
                  to="/admin/ai-assistant"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive("/admin/ai-assistant")
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  AI Assistant
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
