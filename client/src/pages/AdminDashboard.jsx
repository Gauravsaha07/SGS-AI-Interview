import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useSocket } from "../context/SocketContext";
import { API_URL } from "../config/api";
import { ShieldCheck, Users, Award, ShoppingBag, CheckCircle2, XCircle, Clock, MessageSquare, Bot, QrCode, Send, FileText, X, AlertCircle, Lock, Upload } from "lucide-react";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [creditRequests, setCreditRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("pending");

  const [activeChatRequest, setActiveChatRequest] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [adminReplyText, setAdminReplyText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [candidateInterviewsModal, setCandidateInterviewsModal] = useState(null);

  const socket = useSocket();
  const chatBottomRef = useRef(null);
  const chatMessagesContainerRef = useRef(null);
  const adminFileInputRef = useRef(null);

  useEffect(() => {
    fetchAdminData();
  }, [filterStatus]);

  const fetchAdminData = async () => {
    try {
      const [statsRes, reqsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/stats`),
        axios.get(`${API_URL}/admin/credit-requests?status=${filterStatus === "all" ? "" : filterStatus}`),
      ]);
      setStats(statsRes.data.stats);
      setCreditRequests(reqsRes.data.creditRequests || []);
    } catch (err) {
      console.error("Fetch admin data error:", err);
    } finally {
      setLoading(false);
    }
  };

  const openAdminChat = (reqObj) => {
    setActiveChatRequest(reqObj);
    setChatMessages(reqObj.chatMessages || []);
    if (socket) {
      socket.emit("join_room", `credit_request_${reqObj._id}`);
    }
  };

  const closeAdminChat = () => {
    if (socket && activeChatRequest) {
      socket.emit("leave_room", `credit_request_${activeChatRequest._id}`);
    }
    setActiveChatRequest(null);
    setChatMessages([]);
  };

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (data) => {
      if (activeChatRequest && data.requestId === activeChatRequest._id) {
        setChatMessages((prev) => [...prev, data.message]);
      }
    };

    const handleStatusUpdated = (data) => {
      setCreditRequests((prev) =>
        prev.map((r) =>
          r._id === data.requestId
            ? { ...r, status: data.status, isClosed: data.isClosed ?? r.isClosed }
            : r
        )
      );

      if (activeChatRequest && activeChatRequest._id === data.requestId) {
        setActiveChatRequest((prev) =>
          prev
            ? { ...prev, status: data.status, isClosed: data.isClosed ?? prev.isClosed }
            : null
        );
        if (data.message) {
          setChatMessages((prev) => [...prev, data.message]);
        }
      }

      fetchAdminData();
    };

    socket.on("new_chat_message", handleNewMessage);
    socket.on("credit_status_updated", handleStatusUpdated);

    return () => {
      socket.off("new_chat_message", handleNewMessage);
      socket.off("credit_status_updated", handleStatusUpdated);
    };
  }, [socket, activeChatRequest?._id]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
    if (chatMessagesContainerRef.current) {
      chatMessagesContainerRef.current.scrollTop = chatMessagesContainerRef.current.scrollHeight;
    }
  }, [chatMessages, activeChatRequest]);

  const handleSendAdminMessage = async (imagePayload = null) => {
    if (!activeChatRequest || sendingMessage || activeChatRequest.isClosed) return;
    if (!imagePayload && !adminReplyText.trim()) return;

    setSendingMessage(true);
    try {
      await axios.post(
        `${API_URL}/admin/credit-requests/${activeChatRequest._id}/message`,
        {
          text: imagePayload ? "Payment QR Code uploaded by Admin. Please scan to complete payment:" : adminReplyText.trim(),
          image: imagePayload || "",
        }
      );
      if (!imagePayload) {
        setAdminReplyText("");
      }
      fetchAdminData();
    } catch (err) {
      console.error("Admin send message error:", err);
      alert("Failed to send reply");
    } finally {
      setSendingMessage(false);
    }
  };

  const handleAdminQrCodeUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Please upload a QR code image smaller than 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      handleSendAdminMessage(reader.result);
      if (e.target) e.target.value = "";
    };
    reader.readAsDataURL(file);
  };

  const handleDirectUpdateStatus = async (reqId, status) => {
    if (statusUpdating) return;
    if (!window.confirm(`Are you sure you want to set request status to ${status.toUpperCase()}?`)) return;

    setStatusUpdating(true);
    try {
      await axios.post(
        `${API_URL}/admin/credit-requests/${reqId}/status`,
        { status }
      );

      setCreditRequests((prev) =>
        prev.map((r) => (r._id === reqId ? { ...r, status, isClosed: status === "approved" ? true : r.isClosed } : r))
      );

      if (activeChatRequest && activeChatRequest._id === reqId) {
        setActiveChatRequest((prev) =>
          prev ? { ...prev, status, isClosed: status === "approved" ? true : prev.isClosed } : null
        );
      }

      fetchAdminData();
    } catch (err) {
      console.error("Direct status update error:", err);
      alert(err.response?.data?.message || "Status update failed");
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleUpdateStatus = async (status) => {
    if (!activeChatRequest) return;
    await handleDirectUpdateStatus(activeChatRequest._id, status);
  };

  const handleManualDisableChat = async () => {
    if (!activeChatRequest || statusUpdating) return;
    if (!window.confirm("Are you sure you want to manually disable/close this chat thread?")) return;

    setStatusUpdating(true);
    try {
      await axios.post(`${API_URL}/admin/credit-requests/${activeChatRequest._id}/close`);
      alert("Chat thread has been disabled.");
      fetchAdminData();
    } catch (err) {
      console.error("Manual disable chat error:", err);
      alert("Failed to disable chat");
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleViewCandidateInterviews = async (userId) => {
    try {
      const res = await axios.get(`${API_URL}/admin/users/${userId}/interviews`);
      setCandidateInterviewsModal(res.data);
    } catch (err) {
      console.error("Fetch candidate interviews error:", err);
      alert("Failed to fetch candidate interview history");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-stone-200/90 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-stone-200/90 text-blue-600 text-[11px] font-bold uppercase tracking-[0.14em] mb-2 shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            Admin Operations Panel
          </div>
          <h1 className="text-3xl font-extrabold text-stone-950 tracking-tight">
            Platform Statistics &amp; Credit Queue
          </h1>
        </div>

        <Link
          to="/admin/ai-assistant"
          className="px-5 py-3 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-xs shadow-sm flex items-center gap-2 transition-all"
        >
          <Bot className="w-4 h-4" />
          <span>Ask Admin AI Assistant</span>
        </Link>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

          <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
              <span>Total Registered Users</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center">
                <Users className="w-4 h-4 text-blue-600" />
              </div>
            </div>
            <div className="text-3xl font-black text-stone-950 tabular-nums">{stats.totalUsers}</div>
            <div className="text-[11px] text-stone-500 tabular-nums">
              Candidates: <strong className="text-stone-900">{stats.totalCandidates}</strong> &bull; Admins: <strong className="text-stone-900">{stats.totalAdmins}</strong>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
              <span>Interviews Conducted</span>
              <div className="w-8 h-8 rounded-xl bg-stone-100 border border-stone-200/80 flex items-center justify-center">
                <Award className="w-4 h-4 text-stone-800" />
              </div>
            </div>
            <div className="text-3xl font-black text-stone-950 tabular-nums">{stats.totalInterviews}</div>
            <div className="text-[11px] text-stone-500 tabular-nums">
              Completed: <strong className="text-emerald-600">{stats.completedInterviews}</strong> &bull; In-Progress: <strong className="text-amber-700">{stats.inProgressInterviews}</strong>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
              <span>Credit Requests</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-amber-600" />
              </div>
            </div>
            <div className="text-3xl font-black text-stone-950 tabular-nums">{stats.totalCreditRequests}</div>
            <div className="text-[11px] text-stone-500 tabular-nums">
              Pending: <strong className="text-amber-700">{stats.pendingCreditRequests}</strong> &bull; Approved: <strong className="text-emerald-600">{stats.approvedCreditRequests}</strong>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
              <span>Credits Distributed</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="text-3xl font-black text-blue-600 tabular-nums">{stats.totalCreditsDistributed}</div>
            <div className="text-[11px] text-stone-500">
              Approved purchases overall
            </div>
          </div>

        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-sm space-y-4 p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-stone-950">Credit Recharge Requests Queue</h2>

          <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl border border-stone-200/90 text-xs">
            <button
              onClick={() => setFilterStatus("pending")}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all tabular-nums ${filterStatus === "pending"
                  ? "bg-white text-stone-950 shadow-sm"
                  : "text-stone-500 hover:text-stone-950"
                }`}
            >
              Pending ({stats?.pendingCreditRequests || 0})
            </button>
            <button
              onClick={() => setFilterStatus("all")}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all ${filterStatus === "all"
                  ? "bg-stone-900 text-white shadow-sm"
                  : "text-stone-500 hover:text-stone-950"
                }`}
            >
              All Requests
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-stone-500 text-xs animate-pulse">
            Loading credit requests queue...
          </div>
        ) : creditRequests.length === 0 ? (
          <div className="p-8 text-center text-stone-500 text-xs">
            No credit requests found for status "{filterStatus}".
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider font-bold border-b border-stone-200/90">
                <tr>
                  <th className="p-3">Candidate</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Package Requested</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {creditRequests.map((reqItem) => (
                  <tr key={reqItem._id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="p-3">
                      <div className="font-bold text-stone-950">{reqItem.user?.name}</div>
                      <div className="text-[10px] text-stone-500">{reqItem.user?.qualification}</div>
                    </td>
                    <td className="p-3 text-stone-500">
                      <div>{reqItem.user?.email}</div>
                      <div>{reqItem.user?.phone}</div>
                    </td>
                    <td className="p-3 font-bold text-blue-600 tabular-nums">
                      {reqItem.packageSelected} ({reqItem.creditsRequested} Credits)
                    </td>
                    <td className="p-3 font-semibold text-stone-800 tabular-nums">₹{reqItem.amount}</td>
                    <td className="p-3 text-stone-500 tabular-nums">{new Date(reqItem.createdAt).toLocaleDateString()}</td>
                    <td className="p-3">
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

                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {reqItem.status === "pending" && (
                          <>
                            <button
                              onClick={() => handleDirectUpdateStatus(reqItem._id, "approved")}
                              disabled={statusUpdating}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] shadow-sm inline-flex items-center gap-1 transition-all"
                              title="Approve request & add credits"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleDirectUpdateStatus(reqItem._id, "rejected")}
                              disabled={statusUpdating}
                              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] shadow-sm inline-flex items-center gap-1 transition-all"
                              title="Reject request"
                            >
                              <XCircle className="w-3 h-3" />
                              Reject
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => handleViewCandidateInterviews(reqItem.user?._id)}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 font-semibold text-[11px] shadow-sm inline-flex items-center gap-1 transition-all"
                          title="View Candidate Interviews"
                        >
                          <FileText className="w-3 h-3" />
                          History
                        </button>
                        <button
                          onClick={() => openAdminChat(reqItem)}
                          className="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-blue-600 text-white font-semibold text-[11px] shadow-sm inline-flex items-center gap-1 transition-all"
                        >
                          <MessageSquare className="w-3 h-3" />
                          Live Chat
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {activeChatRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-sm">
          <div className="max-w-2xl w-full bg-white border border-stone-200/90 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] h-[700px] overflow-hidden">

            <div className="p-4 bg-white border-b border-stone-200/90 flex items-center justify-between shrink-0">
              <div>
                <div className="text-xs font-bold text-stone-950 flex items-center gap-2">
                  <span>Candidate: {activeChatRequest.user?.name}</span>
                  <span className="text-blue-600">({activeChatRequest.packageSelected} - ₹{activeChatRequest.amount})</span>
                </div>
                <div className="text-[10px] text-stone-500 mt-0.5">
                  Phone: {activeChatRequest.user?.phone} &bull; Email: {activeChatRequest.user?.email} &bull; Status: <strong className="capitalize text-amber-700">{activeChatRequest.status}</strong>
                  {activeChatRequest.isClosed && <span className="ml-2 text-rose-600 font-semibold">(Chat Closed)</span>}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!activeChatRequest.isClosed && (
                  <button
                    onClick={handleManualDisableChat}
                    disabled={statusUpdating}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/90 text-xs font-bold flex items-center gap-1.5 transition-all"
                    title="Manually close this chat thread"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Disable Chat</span>
                  </button>
                )}

                <button
                  onClick={closeAdminChat}
                  className="p-1.5 rounded-xl bg-stone-100 text-stone-500 hover:text-stone-950 hover:bg-stone-200 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={chatMessagesContainerRef}
              className="flex-1 max-h-[420px] overflow-y-auto p-4 space-y-4 bg-stone-50/70"
            >
              {chatMessages.map((msg, index) => {
                const isAdmin = msg.senderType === "admin";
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
                    className={`flex flex-col ${isAdmin ? "items-end" : "items-start"}`}
                  >
                    <div className="text-[10px] text-stone-400 mb-1">
                      {msg.senderName} &bull; {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>

                    <div
                      className={`max-w-[80%] p-3.5 rounded-2xl text-xs space-y-2 ${isAdmin
                          ? "bg-blue-600 text-white rounded-br-none shadow-sm"
                          : "bg-white text-stone-800 border border-stone-200/90 rounded-bl-none shadow-sm"
                        }`}
                    >
                      {msg.text && <p className="leading-relaxed">{msg.text}</p>}

                      {msg.image && (
                        <img
                          src={msg.image}
                          alt="Attachment"
                          className="rounded-xl max-h-56 w-full object-contain border border-stone-200 bg-stone-50 mt-2"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={chatBottomRef} />
            </div>

            <div className="p-4 bg-white border-t border-stone-200/90 space-y-3 shrink-0">

              {activeChatRequest.isClosed ? (
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/90 text-center text-xs text-stone-500 italic">
                  This chat thread is closed.
                </div>
              ) : (
                <>
                  <input
                    type="file"
                    ref={adminFileInputRef}
                    accept="image/*"
                    onChange={handleAdminQrCodeUpload}
                    className="hidden"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adminFileInputRef.current?.click()}
                      disabled={sendingMessage}
                      className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200/80 flex items-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <QrCode className="w-4 h-4 text-blue-600" />
                      <span>Upload QR Code (Image)</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={adminReplyText}
                      onChange={(e) => setAdminReplyText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendAdminMessage(null)}
                      placeholder="Type admin reply to candidate..."
                      className="flex-1 px-4 py-2.5 bg-stone-50 focus:bg-white border border-stone-200/90 rounded-xl text-stone-950 text-xs placeholder-stone-400 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendAdminMessage(null)}
                      disabled={sendingMessage || !adminReplyText.trim()}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold text-xs shadow-sm"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>

                  {activeChatRequest.status === "pending" && (
                    <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus("approved")}
                        disabled={statusUpdating}
                        className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve &amp; Add {activeChatRequest.creditsRequested} Credits</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUpdateStatus("rejected")}
                        disabled={statusUpdating}
                        className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject Credit Request</span>
                      </button>
                    </div>
                  )}
                </>
              )}

            </div>

          </div>
        </div>
      )}

      {candidateInterviewsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-sm">
          <div className="max-w-3xl w-full bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-stone-950">
                  Candidate Interview Records: {candidateInterviewsModal.candidate?.name}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Email: {candidateInterviewsModal.candidate?.email} &bull; Qualification: {candidateInterviewsModal.candidate?.qualification}
                </p>
              </div>
              <button
                onClick={() => setCandidateInterviewsModal(null)}
                className="p-1.5 rounded-xl bg-stone-100 text-stone-500 hover:text-stone-950 hover:bg-stone-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {candidateInterviewsModal.interviews?.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-xs">
                Candidate has not conducted any interviews yet.
              </div>
            ) : (
              <div className="space-y-4">
                {candidateInterviewsModal.interviews?.map((inv) => {
                  const isTabTerminated = inv.status !== "completed" && inv.terminationReason === "tab_switch";
                  return (
                    <div key={inv._id} className="p-4 rounded-xl bg-stone-50 border border-stone-200/90 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-stone-950">
                        <span className="flex flex-wrap items-center gap-2">
                          <span>{inv.jobTitle} ({inv.jobField})</span>
                          {isTabTerminated && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold">
                              Terminated — Suspicious Activity
                            </span>
                          )}
                        </span>
                        <span className={`tabular-nums ${isTabTerminated ? "text-rose-600" : "text-emerald-600"}`}>
                          Score: {inv.status === "completed" ? inv.overallScore : 0}/100
                        </span>
                      </div>
                      <div className="text-stone-500">
                        Difficulty: {inv.difficulty} &bull; Exp: {inv.experienceLevel} &bull; Date: {new Date(inv.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-stone-700 italic">
                        "{inv.status === "completed"
                          ? inv.overallFeedback
                          : isTabTerminated
                          ? "Interview ended due to suspicious activity (repeated tab switching detected). Score: 0/100."
                          : "Incomplete interview session (0/100). This session was abandoned or interrupted before completion."}"
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
