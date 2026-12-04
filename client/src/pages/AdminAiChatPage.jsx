import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { API_URL } from "../config/api";
import { Bot, Send, Sparkles, User, Database, RefreshCw } from "lucide-react";

const AdminAiChatPage = () => {
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "Hello Admin! I am your SGS AI Assistant connected directly to your MongoDB database. Ask me any question regarding your platform's live stats, interview metrics, or user activity.",
    },
  ]);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [liveStats, setLiveStats] = useState(null);

  const chatBottomRef = useRef(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendPrompt = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    const userMsg = prompt.trim();
    setPrompt("");
    setMessages((prev) => [...prev, { sender: "admin", text: userMsg }]);
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/admin/chat`, {
        prompt: userMsg,
      });

      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: res.data.reply },
      ]);
      setLiveStats(res.data.liveStats);
    } catch (err) {
      console.error("Admin AI Assistant error:", err);
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: "Apologies, I encountered an error connecting to live metrics." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      
      <div className="flex items-center justify-between border-b border-stone-200/90 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-stone-900 flex items-center justify-center shadow-sm">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-stone-950 flex flex-wrap items-center gap-2">
              <span>Admin AI Assistant</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200/80">
                Live MongoDB Integration
              </span>
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Unlimited natural language queries powered by Gemini AI with live platform context
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden flex flex-col h-[550px]">
        
        <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-stone-50/70">
          {messages.map((msg, idx) => {
            const isAi = msg.sender === "ai";

            return (
              <div
                key={idx}
                className={`flex gap-3 ${isAi ? "items-start" : "items-end flex-row-reverse"}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isAi
                      ? "bg-blue-50 text-blue-600 border border-blue-200/80"
                      : "bg-stone-900 text-white"
                  }`}
                >
                  {isAi ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[80%] p-4 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                    isAi
                      ? "bg-white text-stone-800 border border-stone-200/90 rounded-tl-none shadow-sm"
                      : "bg-blue-600 text-white rounded-tr-none shadow-sm"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-3 text-stone-500 text-xs animate-pulse">
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center">
                <Bot className="w-4 h-4 text-blue-600" />
              </div>
              <span>Querying MongoDB live context &amp; generating answer...</span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        <form onSubmit={handleSendPrompt} className="p-4 bg-white border-t border-stone-200/90 flex items-center gap-3">
          <input
            type="text"
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask AI e.g. 'how many active users right now' or 'how many interviews total'..."
            className="flex-1 px-4 py-3 bg-stone-50 focus:bg-white border border-stone-200/90 rounded-xl text-stone-950 text-xs placeholder-stone-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all"
          />

          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold text-xs shadow-sm flex items-center gap-2 transition-all"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask AI</span>
          </button>
        </form>

      </div>

    </div>
  );
};

export default AdminAiChatPage;
