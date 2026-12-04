import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../config/api";
import { Coins, Check, Sparkles, ShoppingBag, ArrowRight, ShieldCheck, Zap } from "lucide-react";

const BuyCreditsPage = () => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingPkgId, setSubmittingPkgId] = useState(null);
  const [successModal, setSuccessModal] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const res = await axios.get(`${API_URL}/credits/packages`);
        setPackages(res.data.packages || []);
      } catch (err) {
        console.error("Fetch credit packages error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPackages();
  }, []);

  const handleBuy = async (pkgId) => {
    setSubmittingPkgId(pkgId);
    try {
      const res = await axios.post(`${API_URL}/credits/request`, {
        packageId: pkgId,
      });

      const { creditRequest } = res.data;
      setSuccessModal(creditRequest);
    } catch (err) {
      console.error("Buy credit error:", err);
      alert(err.response?.data?.message || "Failed to generate credit request");
    } finally {
      setSubmittingPkgId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-[11px] font-bold uppercase tracking-[0.14em]">
          <Coins className="w-3.5 h-3.5 text-amber-600" />
          SGS Instant Credit Recharge
        </div>
        <h1 className="text-3xl font-extrabold text-stone-950 tracking-tight sm:text-4xl">
          Choose Your Practice Package
        </h1>
        <p className="text-xs sm:text-sm text-stone-600">
          Each credit unlocks 1 full AI interview practice session (minimum 8 tailored questions with per-answer evaluations).
        </p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-stone-500 text-sm animate-pulse bg-white rounded-2xl border border-stone-200/90 shadow-sm">
          Loading credit package offers...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`bg-white p-6 rounded-2xl border transition-all flex flex-col justify-between shadow-sm ${
                pkg.creditsRequested >= 5
                  ? "border-blue-600 ring-1 ring-blue-600/15"
                  : "border-stone-200/90 hover:border-blue-300"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-blue-600 uppercase tracking-[0.14em]">
                    Package
                  </span>
                  {pkg.creditsRequested >= 5 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200/80">
                      Popular
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-2xl font-black text-stone-950">
                    {pkg.packageSelected}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-blue-600 tabular-nums">
                      ₹{pkg.amount}
                    </span>
                    <span className="text-xs text-stone-400">total</span>
                  </div>
                </div>

                <ul className="space-y-2 text-xs text-stone-600 pt-3 border-t border-stone-100">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{pkg.creditsRequested} Interview Practice Session(s)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Tailored Gemini AI Questions</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Instant Real-Time Support Chat</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => handleBuy(pkg.id)}
                disabled={submittingPkgId === pkg.id}
                className="mt-6 w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                {submittingPkgId === pkg.id ? (
                  <span>Generating Request...</span>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Buy {pkg.packageSelected}</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {successModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-sm">
          <div className="max-w-md w-full bg-white border border-stone-200/90 rounded-2xl p-8 shadow-2xl text-center space-y-6">
            <div className="w-14 h-14 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200/80">
              <Check className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-stone-950">Credit Request Generated</h3>
              <p className="text-xs text-stone-600">
                Your request for <strong className="text-blue-600">{successModal.packageSelected}</strong> (₹{successModal.amount}) has been created.
              </p>
            </div>

            <p className="text-xs text-stone-700 bg-stone-50 p-4 rounded-xl border border-stone-200/90 text-left leading-relaxed">
              💬 <strong>Live Admin Support Chat Opened:</strong> You can now send a payment screenshot or ask support questions directly to the admin in your credit history panel.
            </p>

            <button
              onClick={() => {
                setSuccessModal(null);
                navigate(`/credit-history?requestId=${successModal._id}`);
              }}
              className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
            >
              <span>Open Support Chat &amp; Payment Verification</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default BuyCreditsPage;
