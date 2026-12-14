import React, { useState, useEffect } from "react";
import { Mic, MicOff, Volume2, AlertCircle } from "lucide-react";

const VoiceInput = ({ onTranscript, textValue = "", onMicActivity }) => {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (event) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + " ";
        }
      }
      if (finalTranscript) {
        onTranscript((prev) => {
          const space = prev && !prev.endsWith(" ") ? " " : "";
          return prev + space + finalTranscript.trim();
        });
      }
    };

    rec.onstart = () => {
      onMicActivity?.("started");
    };

    rec.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      onMicActivity?.("ended");
    };

    rec.onend = () => {
      setIsListening(false);
    };

    setRecognition(rec);

    return () => {
      try {
        rec.stop();
      } catch (_) {}
    };
  }, []);

  const toggleListening = () => {
    if (!recognition) return;

    if (isListening) {
      recognition.stop();
      setIsListening(false);
      onMicActivity?.("ended");
    } else {
      try {
        onMicActivity?.("starting");
        recognition.start();
        setIsListening(true);
      } catch (err) {
        console.error("Error starting speech recognition:", err);
        onMicActivity?.("ended");
      }
    }
  };

  if (!isSupported) {
    return (
      <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>Voice dictation is not supported in this browser (Use Chrome or Edge).</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={toggleListening}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
          isListening
            ? "bg-rose-600 text-white shadow-sm animate-pulse"
            : "bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/90 shadow-sm"
        }`}
      >
        {isListening ? (
          <>
            <MicOff className="w-4 h-4" />
            <span>Stop Recording</span>
          </>
        ) : (
          <>
            <Mic className="w-4 h-4 text-blue-600" />
            <span>Voice Input (Speak)</span>
          </>
        )}
      </button>

      {isListening && (
        <span className="flex items-center gap-2 text-xs text-rose-600 font-medium animate-pulse">
          <Volume2 className="w-4 h-4" />
          Listening... Dictate your answer clearly
        </span>
      )}
    </div>
  );
};

export default VoiceInput;
