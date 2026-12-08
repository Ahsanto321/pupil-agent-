import React from "react";

// Pupil Agent brand mark — the classic eye/pupil design.
// The iris follows the theme's primary color; the rest of the mark uses currentColor.
// The pupil breathes (dilates/contracts), the iris glows and sweeps color, and the
// highlights shimmer — all on a slow loop.
export default function BrandMark({ size = 24, className, title = "PUPIL AGENT" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={title}
      style={{ display: "inline-block", verticalAlign: "middle" }}
    >
      <defs>
        {/* Iris fill: base theme primary, brightened toward the top for a lit look */}
        <linearGradient id="iris-fill" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--md-sys-color-primary)" stop-opacity="1" />
          <stop offset="100%" stopColor="var(--md-sys-color-primary)" stop-opacity="0.78" />
        </linearGradient>

        {/* Soft glow behind the iris, tinted by the theme primary */}
        <filter id="iris-glow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Inner shadow ring to give the eye socket depth */}
        <radialGradient id="eye-shading" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#0d0b14" stopOpacity="0.5" />
          <stop offset="75%" stopColor="#0d0b14" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#0d0b14" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer eye shape - currentColor adapts to theme */}
      <path
        fill="currentColor"
        d="M50 4 C24.86 4 4 24.86 4 50 s20.86 46 46 46 46-20.86 46-46 S75.14 4 50 4 Z M50 0 C77.61 0 100 22.39 100 50 S77.61 100 50 100 0 77.61 0 50 22.39 0 50 0 Z"
      />
      {/* Inner shading for depth */}
      <path
        fill="url(#eye-shading)"
        d="M50 4 C24.86 4 4 24.86 4 50 s20.86 46 46 46 46-20.86 46-46 S75.14 4 50 4 Z"
      />

      {/* Iris - theme primary color, breathing glow + color sweep */}
      <circle cx="50" cy="50" r="24" fill="url(#iris-fill)" filter="url(#iris-glow)">
        <animate attributeName="r" values="24;27;24" dur="3s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.58 1; 0.42 0 0.58 1" keyTimes="0;0.5;1" />
        <animate attributeName="opacity" values="0.9;1;0.9" dur="3s" repeatCount="indefinite" />
        {/* Color sweep: light runs across the iris on each pulse */}
        <animate attributeName="fill" values="var(--md-sys-color-primary);var(--md-sys-color-secondary);var(--md-sys-color-primary)" dur="3s" repeatCount="indefinite" />
      </circle>

      {/* Pupil - dark center, dilates with the iris */}
      <circle cx="50" cy="50" r="12" fill="#0d0b14">
        <animate attributeName="r" values="12;16;12" dur="3s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.58 1; 0.42 0 0.58 1" keyTimes="0;0.5;1" />
      </circle>

      {/* Reflection / highlight - shimmering */}
      <circle cx="42" cy="42" r="4" fill="#ffffff" opacity="0.9">
        <animate attributeName="opacity" values="0.55;1;0.55" dur="2s" repeatCount="indefinite" />
        <animate attributeName="r" values="4;5;4" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx="54" cy="54" r="2" fill="#ffffff" opacity="0.5">
        <animate attributeName="opacity" values="0.2;0.75;0.2" dur="2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}