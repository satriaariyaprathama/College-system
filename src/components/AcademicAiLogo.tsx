"use client";

import { useId } from "react";

export interface AcademicAiLogoProps {
  size?: number;
  className?: string;
  interactive?: boolean;
  thinking?: boolean;
  floating?: boolean;
}

/**
 * Custom interactive SVG emblem for Kuliah Hub's Academic AI Assistant:
 * blends an assistant visor + comms headset with an academic mortarboard cap,
 * emerald tassel beacon, and orbital telemetry halo.
 */
export function AcademicAiLogo({
  size = 32,
  className = "",
  interactive = true,
  thinking = false,
  floating = false,
}: AcademicAiLogoProps) {
  const uid = useId().replace(/:/g, "");
  const rimId = `kh-ai-rim-${uid}`;
  const coreId = `kh-ai-core-${uid}`;
  const capId = `kh-ai-cap-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 select-none ${floating ? "kh-ai-float" : ""} ${className}`}
    >
      <defs>
        <linearGradient id={rimId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id={coreId} x1="18" y1="22" x2="46" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0B1120" />
        </linearGradient>
        <linearGradient id={capId} x1="14" y1="10" x2="50" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>

      {/* Outer orbital telemetry halo */}
      <g
        className={`kh-ai-orbit ${
          interactive ? "transition-transform duration-300 group-hover:scale-105" : ""
        }`}
        style={thinking ? { animationDuration: "5s" } : undefined}
      >
        <circle
          cx="32"
          cy="34"
          r="27"
          stroke={`url(#${rimId})`}
          strokeWidth="1.4"
          strokeOpacity={thinking ? "0.85" : "0.45"}
          strokeDasharray="6 4 2 4"
        />
        <circle cx="32" cy="7" r="2" fill="#38BDF8" />
        <circle cx="57" cy="43" r="1.6" fill="#34D399" />
      </g>

      {/* Assistant headset ear-pods (left & right) */}
      <rect
        x="11"
        y="30"
        width="5"
        height="13"
        rx="2.5"
        fill="#1D4ED8"
        stroke="#60A5FA"
        strokeWidth="1.2"
        className={interactive ? "transition-transform duration-200 group-hover:-translate-x-0.5" : ""}
      />
      <rect
        x="48"
        y="30"
        width="5"
        height="13"
        rx="2.5"
        fill="#1D4ED8"
        stroke="#60A5FA"
        strokeWidth="1.2"
        className={interactive ? "transition-transform duration-200 group-hover:translate-x-0.5" : ""}
      />

      {/* Assistant head shell */}
      <rect
        x="15.5"
        y="22.5"
        width="33"
        height="27"
        rx="11"
        fill={`url(#${coreId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="1.8"
      />

      {/* Dark glass visor */}
      <rect
        x="20"
        y="28"
        width="24"
        height="14"
        rx="6"
        fill="#050912"
        stroke="#1E3A8A"
        strokeWidth="1.1"
      />

      {/* Friendly glowing AI assistant eyes */}
      <g className={interactive ? "transition-transform duration-200 group-hover:scale-110" : ""} style={{ transformOrigin: "32px 34px" }}>
        <rect
          x="24.5"
          y="32"
          width="4.2"
          height="5.2"
          rx="2.1"
          fill="#38BDF8"
          className="kh-ai-blink"
        />
        <rect
          x="35.3"
          y="32"
          width="4.2"
          height="5.2"
          rx="2.1"
          fill="#38BDF8"
          className="kh-ai-blink"
        />
      </g>

      {/* Friendly assistant voice/smile wave bar */}
      <path
        d={thinking ? "M26.5 45.2 Q32 42.5 37.5 45.2" : "M27 44.5 Q32 47.4 37 44.5"}
        stroke="#34D399"
        strokeWidth="1.8"
        strokeLinecap="round"
        className={interactive ? "transition-all duration-200 group-hover:stroke-cyan-300" : ""}
      />

      {/* Academic mortarboard cap crown + emerald tassel */}
      <g
        className={
          interactive
            ? "transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:-rotate-3"
            : ""
        }
        style={{ transformOrigin: "32px 18px" }}
      >
        <path
          d="M32 9L50 16.5L32 23.5L14 16.5L32 9Z"
          fill={`url(#${capId})`}
          stroke="#93C5FD"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M23 19.5V23.2C23 24.4 27 25.5 32 25.5C37 25.5 41 24.4 41 23.2V19.5"
          fill="#0F172A"
          stroke="#60A5FA"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Cap button + hanging emerald tassel */}
        <circle cx="32" cy="16.2" r="1.5" fill="#E0F2FE" />
        <path
          d="M33.5 16.5L47.5 19.5V26.5"
          stroke="#34D399"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="47.5" cy="27.5" r="1.7" fill="#34D399" />
      </g>

      {/* AI 4-point neural spark accent */}
      <path
        d="M53.5 8.5L54.7 11.8L58 13L54.7 14.2L53.5 17.5L52.3 14.2L49 13L52.3 11.8L53.5 8.5Z"
        fill="#38BDF8"
        className={interactive ? "transition-transform duration-300 group-hover:rotate-45 group-hover:scale-110" : ""}
        style={{ transformOrigin: "53.5px 13px" }}
      />
    </svg>
  );
}
