import React, { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../config/api";
import { ShoppingBag, MessageSquare, Image, Send, X, Clock, CheckCircle2, XCircle, HelpCircle, ShieldCheck, Lock, Eye } from "lucide-react";

const CreditHistoryPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeRequest, setActiveRequest] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [candidateInputText, setCandidateInputText] = useState("");
  const [sending, setSending] = useState(false);

  const socket = useSocket();
  const { user } = useAuth();
  const location = useLocation();
  const fileInputRef = useRef(null);
  const chatBottomRef = useRef(null);
  const chatMessagesContainerRef = useRef(null);

  useEffect(() => {
    fetchHistory();
  }, [location.search]);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_URL}/credits/history`);
      const list = res.data.requests || [];
      setRequests(list);

      const queryParams = new URLSearchParams(location.search);
      const reqId = queryParams.get("requestId");
      if (reqId) {
        const found = list.find((r) => r._id === reqId);
        if (found) {
          openChat(found);
        }
      }
    } catch (err) {
      console.error("Fetch credit history error:", err);
    } finally {
      setLoading(false);
    }
  };

  const openChat = async (reqObj) => {
    setActiveRequest(reqObj);
    setChatMessages(reqObj.chatMessages || []);
    setCandidateInputText("");

    if (socket) {
      socket.emit("join_room", `credit_request_${reqObj._id}`);
    }
  };

  const closeChat = () => {
    if (socket && activeRequest) {
      socket.emit("leave_room", `credit_request_${activeRequest._id}`);
    }
    setActiveRequest(null);
    setChatMessages([]);
    setCandidateInputText("");
  };

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (data) => {
      if (activeRequest && data.requestId === activeRequest._id) {
        setChatMessages((prev) => [...prev, data.message]);
      }
    };

    const handleStatusUpdated = (data) => {
      setRequests((prev) =>
        prev.map((r) =>
          r._id === data.requestId
            ? { ...r, status: data.status, isClosed: data.isClosed ?? r.isClosed }
            : r
        )
      );

      if (activeRequest && activeRequest._id === data.requestId) {
        setActiveRequest((prev) =>
          prev
            ? { ...prev, status: data.status, isClosed: data.isClosed ?? prev.isClosed }
            : null
        );
        if (data.message) {
          setChatMessages((prev) => [...prev, data.message]);
        }
      }
    };

    socket.on("new_chat_message", handleNewMessage);
    socket.on("credit_status_updated", handleStatusUpdated);

    return () => {
      socket.off("new_chat_message", handleNewMessage);
      socket.off("credit_status_updated", handleStatusUpdated);
    };
  }, [socket, activeRequest?._id]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
    if (chatMessagesContainerRef.current) {
      chatMessagesContainerRef.current.scrollTop = chatMessagesContainerRef.current.scrollHeight;
    }
  }, [chatMessages, activeRequest]);

  const lastNonSystemMessage = chatMessages
    .slice()
    .reverse()
    .find((m) => m.senderType === "candidate" || m.senderType === "admin");

  const isWaitingForAdmin = lastNonSystemMessage?.senderType === "candidate";

  const sendCandidateMessage = async ({ text, image }) => {
    if (!activeRequest || sending || isWaitingForAdmin || activeRequest.isClosed) return;

    setSending(true);
    try {
      await axios.post(
        `${API_URL}/credits/request/${activeRequest._id}/message`,
        { text, image }
      );
      setCandidateInputText("");
      fetchHistory();
    } catch (err) {
      console.error("Send message error:", err);
      alert(err.response?.data?.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleSendTextForm = (e) => {
    e.preventDefault();
    if (!candidateInputText.trim()) return;
    sendCandidateMessage({ text: candidateInputText.trim() });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Please upload an image smaller than 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      sendCandidateMessage({ image: reader.result });
      if (e.target) e.target.value = "";
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      <div className="flex items-center justify-between border-b border-stone-200/90 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-stone-200/90 text-blue-600 text-[11px] font-bold uppercase tracking-[0.14em] mb-2 shadow-sm">
            <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
            Credit Requests &amp; Payment Support
          </div>
          <h1 className="text-3xl font-extrabold text-stone-950 tracking-tight">
            Credit History &amp; Support Chat
          </h1>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-stone-500 text-sm animate-pulse bg-white rounded-2xl border border-stone-200/90 shadow-sm">
          Loading credit request history...
        </div>
      ) : requests.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-stone-200/90 shadow-sm text-stone-500 space-y-2">
          <ShoppingBag className="w-10 h-10 mx-auto text-stone-400" />
          <h3 className="text-base font-bold text-stone-950">No credit requests found</h3>
          <p className="text-xs">Purchased credit packages and live support rooms will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider font-bold border-b border-stone-200/90">
                <tr>
                  <th className="p-4">Package</th>
                  <th className="p-4">Credits</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Support Chat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {requests.map((reqItem) => {
                  const isHighlighted = activeRequest?._id === reqItem._id;

                  return (
                    <tr
                      key={reqItem._id}
                      className={`transition-colors ${
                        isHighlighted ? "bg-blue-50/70 border-l-4 border-l-blue-600" : "hover:bg-stone-50/80"
                      }`}
                    >
                      <td className="p-4 font-bold text-stone-950">{reqItem.packageSelected}</td>
                      <td className="p-4 text-blue-600 font-bold tabular-nums">{reqItem.creditsRequested} Credits</td>
                      <td className="p-4 font-semibold text-stone-800 tabular-nums">₹{reqItem.amount}</td>
                      <td className="p-4 text-stone-500 tabular-nums">{new Date(reqItem.createdAt).toLocaleDateString()}</td>
                      <td className="p-4">
                        {reqItem.status === "approved" && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/80 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </span>
                        )}
                        {reqItem.status === "rejected" && (
                          <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200/80 inline-flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Rejected
                          </span>
                        )}
                        {reqItem.status === "pending" && (
                          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 font-bold border border-amber-200/80 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Pending
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        {reqItem.isClosed ? (
                          <button
                            onClick={() => openChat(reqItem)}
                            className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 font-semibold text-xs shadow-sm transition-all inline-flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" />
                            View Chat History
                          </button>
                        ) : (
                          <button
                            onClick={() => openChat(reqItem)}
                            className="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-xs shadow-sm transition-all inline-flex items-center gap-1.5"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Open Support Chat
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-sm">
          <div className="max-w-xl w-full bg-white border border-stone-200/90 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] h-[680px] overflow-hidden">
            
            <div className="p-4 bg-white border-b border-stone-200/90 flex items-center justify-between shrink-0">
              <div>
                <div className="text-xs font-bold text-stone-950 flex items-center gap-2">
                  <span>Support Chat - {activeRequest.packageSelected} (₹{activeRequest.amount})</span>
                </div>
                <div className="text-[10px] text-stone-500 mt-0.5">
                  Status: <strong className="capitalize text-amber-700">{activeRequest.status}</strong>
                  {activeRequest.isClosed && <span className="ml-2 text-rose-600 font-semibold">(Chat Closed &bull; Read-Only)</span>}
                </div>
              </div>
              <button
                onClick={closeChat}
                className="p-1.5 rounded-xl bg-stone-100 text-stone-500 hover:text-stone-950 hover:bg-stone-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeRequest.isClosed && (
              <div className="p-3 bg-stone-50 border-b border-stone-200/90 text-center text-xs space-y-0.5 shrink-0">
                <div className="font-bold text-stone-800">
                  This request was <span className={`capitalize font-extrabold ${activeRequest.status === "approved" ? "text-emerald-600" : "text-rose-600"}`}>{activeRequest.status}</span> on {new Date(activeRequest.updatedAt || activeRequest.createdAt).toLocaleDateString()} &bull; Chat is Closed
                </div>
                <p className="text-[11px] text-stone-500">Full conversation history is preserved below in read-only mode.</p>
              </div>
            )}

            <div
              ref={chatMessagesContainerRef}
              className="flex-1 max-h-[380px] overflow-y-auto p-4 space-y-4 bg-stone-50/70"
            >
              {chatMessages.map((msg, index) => {
                const isCandidate = msg.senderType === "candidate";
                const isSystem = msg.senderType === "system";

                if (isSystem) {
                  return (
                    <div key={index} className="text-center my-2">
                      <span className="px-3 py-1 rounded-full bg-stone-200/80 text-stone-600 text-[10px] font-medium inline-block">
                        {msg.text}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={index}
                    className={`flex flex-col ${isCandidate ? "items-end" : "items-start"}`}
                  >
                    <div className="text-[10px] text-stone-400 mb-1">
                      {msg.senderName} &bull; {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>

                    <div
                      className={`max-w-[80%] p-3.5 rounded-2xl text-xs space-y-2 ${
                        isCandidate
                          ? "bg-blue-600 text-white rounded-br-none shadow-sm"
                          : "bg-white text-stone-800 rounded-bl-none border border-stone-200/90 shadow-sm"
                      }`}
                    >
                      {msg.text && <p className="leading-relaxed">{msg.text}</p>}

                      {msg.image && (
                        <img
                          src={msg.image}
                          alt="Attachment"
                          className="rounded-xl max-h-48 w-full object-cover border border-stone-200 mt-2"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={chatBottomRef} />
            </div>

            <div className="p-4 bg-white border-t border-stone-200/90 space-y-3 shrink-0">
              
              {activeRequest.isClosed ? (
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/90 text-center text-xs text-stone-500 italic">
                  This chat thread is closed. No new messages can be sent.
                </div>
              ) : isWaitingForAdmin ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/90 text-center text-xs text-amber-800 font-semibold animate-pulse flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>Waiting for admin's reply before sending another message...</span>
                </div>
              ) : (
                <>
                  <form onSubmit={handleSendTextForm} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={candidateInputText}
                      onChange={(e) => setCandidateInputText(e.target.value)}
                      disabled={sending || isWaitingForAdmin || activeRequest.isClosed}
                      placeholder="Type your support message..."
                      className="flex-1 px-4 py-2.5 bg-stone-50 focus:bg-white border border-stone-200/90 rounded-xl text-stone-950 text-xs placeholder-stone-400 focus:outline-none focus:border-blue-600 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={sending || isWaitingForAdmin || !candidateInputText.trim() || activeRequest.isClosed}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-all shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </form>

                  <div className="pt-2 border-t border-stone-100 space-y-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={sending || isWaitingForAdmin || activeRequest.isClosed}
                      className="w-full py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold border border-stone-200/90 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                      <Image className="w-4 h-4 text-blue-600" />
                      <span>Upload Payment Screenshot (Image)</span>
                    </button>

                    <div className="grid grid-cols-1 gap-1.5">
                      {activeRequest.status === "pending" && (
                        <button
                          type="button"
                          disabled={sending || isWaitingForAdmin || activeRequest.isClosed}
                          onClick={() =>
                            sendCandidateMessage({ text: "Why is my credit request still pending?" })
                          }
                          className="w-full py-2 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-medium border border-amber-200/90 text-left flex items-center gap-2 transition-all disabled:opacity-50"
                        >
                          <HelpCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                          <span>Ask: "Why is my credit request still pending?"</span>
                        </button>
                      )}

                      {activeRequest.status === "rejected" && (
                        <button
                          type="button"
                          disabled={sending || isWaitingForAdmin || activeRequest.isClosed}
                          onClick={() =>
                            sendCandidateMessage({
                              text: "Why was my credit request rejected? I had done the payment",
                            })
                          }
                          className="w-full py-2 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-medium border border-rose-200/90 text-left flex items-center gap-2 transition-all disabled:opacity-50"
                        >
                          <HelpCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                          <span>Ask: "Why was my credit request rejected? I had done the payment"</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default CreditHistoryPage;
