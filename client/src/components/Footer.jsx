import React from "react";
import { Sparkles, Heart } from "lucide-react";

const Footer = () => {
  return (
    <footer className="mt-auto border-t border-stone-200/90 bg-white py-5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-xs text-stone-500">
          
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-blue-50 border border-blue-200/80 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <span className="font-semibold text-stone-800">
              SGS - AI Powered Interview Practice Platform
            </span>
          </div>

          <div className="flex items-center gap-1">
            <span>Designed &amp; Developed with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline" />
            <span>by <strong className="text-blue-600 font-semibold">SGS</strong></span>
          </div>

          <div>
            &copy; {new Date().getFullYear()} SGS Platform. All rights reserved.
          </div>

        </div>
      </div>
    </footer>
  );
};

export default Footer;
