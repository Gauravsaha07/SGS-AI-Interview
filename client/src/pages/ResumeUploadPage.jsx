import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../config/api";
import {
  FileUp,
  FileText,
  ArrowRight,
  SkipForward,
  AlertCircle,
  CheckCircle2,
  X,
  Sparkles,
} from "lucide-react";

const ALLOWED_EXTENSIONS = [".pdf", ".docx"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const ResumeUploadPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const validateAndSelectFile = (file) => {
    setError("");
    if (!file) return;

    const lowerName = (file.name || "").toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );

    if (!hasValidExt) {
      setSelectedFile(null);
      setError(
        "Unsupported file type. Please upload a .pdf or .docx resume file."
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null);
      setError("File size exceeds 5MB. Please upload a smaller resume file.");
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    validateAndSelectFile(file);
    if (e.target) {
      e.target.value = "";
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndSelectFile(file);
  };

  const handleUploadAndContinue = async () => {
    if (!selectedFile || uploading) return;

    setError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("resume", selectedFile);

      const res = await axios.post(
        `${API_URL}/interviews/parse-resume`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      navigate("/interview/setup", {
        state: {
          resumeData: res.data,
        },
      });
    } catch (err) {
      console.error("Resume upload/parse error:", err);
      setError(
        err.response?.data?.message ||
          "Could not process this resume. You can try another file or click Skip to continue."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSkip = () => {
    navigate("/interview/setup");
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200/90 shadow-sm space-y-8">
        <div className="space-y-2 border-b border-stone-100 pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-50 border border-stone-200/90 text-blue-600 text-[11px] font-bold uppercase tracking-[0.14em]">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            Optional Resume Upload
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight">
            Upload Your Resume to Personalize Interview Setup
          </h1>
          <p className="text-xs text-stone-600 leading-relaxed">
            Upload a <strong className="text-stone-900">.pdf</strong> or{" "}
            <strong className="text-stone-900">.docx</strong> resume to auto-fill
            your Job Field, Target Role, and Experience Level&mdash;and tailor
            questions to your real projects and skills. No credits are deducted
            at this step.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200/90 text-rose-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            onClick={() => !uploading && fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all ${
              isDragging
                ? "border-blue-600 bg-blue-50/50"
                : selectedFile
                ? "border-emerald-300 bg-emerald-50/40"
                : "border-stone-300 bg-stone-50/70 hover:bg-stone-50 hover:border-blue-400"
            }`}
          >
            {selectedFile ? (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-700">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-stone-950 flex items-center justify-center gap-2 flex-wrap">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>{selectedFile.name}</span>
                  </div>
                  <div className="text-[11px] text-stone-500 tabular-nums">
                    {(selectedFile.size / 1024).toFixed(1)} KB &bull; Ready to analyze
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                    setError("");
                  }}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-stone-100 text-stone-700 border border-stone-200/90 text-xs font-semibold shadow-sm transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove file</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-stone-200/90 shadow-sm flex items-center justify-center mx-auto text-blue-600">
                  <FileUp className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-stone-950">
                    Click to select or drag &amp; drop your resume
                  </div>
                  <div className="text-xs text-stone-500">
                    Accepted formats: <strong className="text-stone-700">.pdf</strong> and{" "}
                    <strong className="text-stone-700">.docx</strong> (max 5MB)
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={handleSkip}
            disabled={uploading}
            className="px-5 py-3.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm font-semibold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <SkipForward className="w-4 h-4 text-stone-600" />
            <span>Skip &amp; Configure Manually</span>
          </button>

          <button
            type="button"
            onClick={handleUploadAndContinue}
            disabled={!selectedFile || uploading}
            className="px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white font-semibold text-xs shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2 transition-all"
          >
            {uploading ? (
              <span>Analyzing Resume with AI...</span>
            ) : (
              <>
                <span>Upload &amp; Continue to Setup</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResumeUploadPage;
