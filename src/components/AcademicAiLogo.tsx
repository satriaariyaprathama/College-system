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
 * Abstract Neural Prism emblem for Kuliah Hub's AI Assistant:
 * faceted 4-point neural core, left/right assistant resonance waves,
 * and crossed gyroscopic telemetry orbits.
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
  const prismTopId = `kh-ai-top-${uid}`;
  const prismSideId = `kh-ai-side-${uid}`;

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
        <linearGradient id={rimId} x1="14" y1="13" x2="50" y2="51.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="52%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id={prismTopId} x1="21.5" y1="17.25" x2="42.5" y2="46.75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={prismSideId} x1="32" y1="17.25" x2="42.5" y2="46.75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      {/* Crossed gyroscopic telemetry orbits */}
      <g
        className={`kh-ai-orbit ${
          interactive ? "transition-transform duration-300 group-hover:scale-105" : ""
        }`}
        style={thinking ? { animationDuration: "5s" } : undefined}
      >
        <ellipse
          cx="32"
          cy="32"
          rx="25.25"
          ry="11"
          transform="rotate(-26 32 32)"
          stroke={`url(#${rimId})`}
          strokeOpacity={thinking ? "0.8" : "0.48"}
          strokeWidth="1.2"
          strokeDasharray="8 2.5 1.5 2.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="32"
          cy="32"
          rx="23"
          ry="9.5"
          transform="rotate(26 32 32)"
          stroke="#38BDF8"
          strokeOpacity={thinking ? "0.52" : "0.26"}
          strokeWidth="1"
          strokeDasharray="5 3"
          strokeLinecap="round"
        />
        <circle cx="10.75" cy="42.75" r="1.3" fill="#3B82F6" />
        <circle cx="53.25" cy="21.25" r="1.2" fill="#34D399" />
      </g>

      {/* Symmetric abstract assistant resonance / voice waves */}
      <g
        className={`kh-ai-wave ${
          interactive ? "transition-transform duration-200 group-hover:scale-105" : ""
        }`}
        style={{
          transformOrigin: "32px 32px",
          ...(thinking ? { animationDuration: "0.9s" } : {}),
        }}
      >
        <path
          d="M18.75 22.75 C14 28 14 36 18.75 41.25"
          stroke="#38BDF8"
          strokeOpacity="0.9"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M21.75 26 C18.5 29.5 18.5 34.5 21.75 38"
          stroke="#34D399"
          strokeOpacity="0.82"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M45.25 22.75 C50 28 50 36 45.25 41.25"
          stroke="#38BDF8"
          strokeOpacity="0.9"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M42.25 26 C45.5 29.5 45.5 34.5 42.25 38"
          stroke="#34D399"
          strokeOpacity="0.82"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </g>

      {/* Centerpiece: Abstract faceted 4-point neural prism */}
      <g
        className={
          interactive
            ? "transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
            : ""
        }
        style={{ transformOrigin: "32px 32px" }}
      >
        <path
          d="M32 16.75 L36 28 L47.25 32 L36 36 L32 47.25 L28 36 L16.75 32 L28 28 Z"
          fill={`url(#${prismTopId})`}
          stroke="#BAE6FD"
          strokeOpacity="0.65"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M32 16.75 L36 28 L47.25 32 L36 36 L32 47.25 L32 32 Z"
          fill={`url(#${prismSideId})`}
          fillOpacity="0.45"
        />
        <path
          d="M32 26.25 L34.5 32 L32 37.75 L29.5 32 Z"
          fill="#ECFDF5"
          fillOpacity="0.94"
        />
        <circle cx="32" cy="32" r="1.4" fill="#34D399" />
      </g>

      {/* Micro secondary neural spark */}
      <path
        d="M49.25 12 L50 14 L52 14.75 L50 15.5 L49.25 17.5 L48.5 15.5 L46.5 14.75 L48.5 14 Z"
        fill="#38BDF8"
        className={interactive ? "transition-transform duration-300 group-hover:rotate-45 group-hover:scale-110" : ""}
        style={{ transformOrigin: "49.25px 14.75px" }}
      />
    </svg>
  );
}
