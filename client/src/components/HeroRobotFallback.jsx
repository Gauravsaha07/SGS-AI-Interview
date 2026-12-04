import React from "react";

/**
 * Lightweight static vector fallback of the Studio Interviewer Robot
 * for mobile viewports, reduced-motion preferences, and Suspense loading.
 */
const HeroRobotFallback = ({ className = "" }) => {
  return (
    <div
      className={`w-full h-full flex items-center justify-center pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 320 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full max-w-[300px] sm:max-w-[340px]"
      >
        {/* Subtle studio pedestal shadow */}
        <ellipse cx="160" cy="306" rx="92" ry="14" fill="#E7E5E4" />

        {/* Shoulder Caps */}
        <rect x="46" y="216" width="32" height="52" rx="14" fill="#292524" />
        <rect x="242" y="216" width="32" height="52" rx="14" fill="#292524" />

        {/* Ceramic Torso */}
        <rect
          x="64"
          y="202"
          width="192"
          height="92"
          rx="30"
          fill="#F5F5F4"
          stroke="#D6D3D1"
          strokeWidth="2"
        />

        {/* Collar & Neck Gimbal */}
        <rect x="130" y="164" width="60" height="44" rx="14" fill="#292524" />
        <rect x="124" y="182" width="72" height="8" rx="4" fill="#A8A29E" />

        {/* Chest Acoustic Vent */}
        <rect x="114" y="236" width="92" height="16" rx="8" fill="#1C1917" />
        <rect x="132" y="241" width="56" height="6" rx="3" fill="#2563EB" />
        <circle cx="98" cy="232" r="9" fill="#D6D3D1" />

        {/* Top Sensor Fin */}
        <rect x="136" y="34" width="48" height="16" rx="6" fill="#292524" />

        {/* Acoustic Ear Modules */}
        <rect x="58" y="88" width="20" height="54" rx="10" fill="#1C1917" />
        <rect x="61" y="102" width="6" height="26" rx="3" fill="#2563EB" />
        <rect x="242" y="88" width="20" height="54" rx="10" fill="#1C1917" />
        <rect x="253" y="102" width="6" height="26" rx="3" fill="#2563EB" />

        {/* Sculpted Ceramic Head */}
        <rect
          x="74"
          y="46"
          width="172"
          height="130"
          rx="40"
          fill="#FAFAF9"
          stroke="#D6D3D1"
          strokeWidth="2"
        />

        {/* Smoked Obsidian Optical Visor */}
        <rect x="92" y="68" width="136" height="86" rx="24" fill="#0C0A09" />

        {/* Precision Camera-Lens Optics */}
        <circle cx="132" cy="106" r="17" fill="#292524" />
        <circle cx="132" cy="106" r="12" stroke="#3B82F6" strokeWidth="2.5" fill="#09090B" />
        <circle cx="127" cy="101" r="2.5" fill="#93C5FD" opacity="0.7" />

        <circle cx="188" cy="106" r="17" fill="#292524" />
        <circle cx="188" cy="106" r="12" stroke="#3B82F6" strokeWidth="2.5" fill="#09090B" />
        <circle cx="183" cy="101" r="2.5" fill="#93C5FD" opacity="0.7" />

        {/* Voice Modulation Strip */}
        <rect x="132" y="136" width="56" height="5" rx="2.5" fill="#3B82F6" />

        {/* Studio Condenser Boom Mic */}
        <path
          d="M248 128C248 158 216 164 196 162"
          stroke="#44403C"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <rect x="180" y="156" width="22" height="11" rx="5.5" fill="#1C1917" />
        <rect x="182" y="156" width="5" height="11" rx="2.5" fill="#3B82F6" />
      </svg>
    </div>
  );
};

export default HeroRobotFallback;
