import type { SVGProps } from "react";

/** Monochrome inline Roundtable mark for 16px timeline/activity slots and headers. */
export function ConveneMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M 57.20,40.19 A 26.50,26.50 0 0 1 40.19,57.20 L 37.41,48.64 A 17.50,17.50 0 0 0 48.64,37.41 Z"
        fill="currentColor"
      />
      <path
        d="M 23.81,57.20 A 26.50,26.50 0 0 1 6.80,40.19 L 15.36,37.41 A 17.50,17.50 0 0 0 26.59,48.64 Z"
        fill="currentColor"
      />
      <path
        d="M 6.80,23.81 A 26.50,26.50 0 0 1 23.81,6.80 L 26.59,15.36 A 17.50,17.50 0 0 0 15.36,26.59 Z"
        fill="currentColor"
      />
      <path
        d="M 40.19,6.80 A 26.50,26.50 0 0 1 57.20,23.81 L 48.64,26.59 A 17.50,17.50 0 0 0 37.41,15.36 Z"
        fill="currentColor"
      />
      <circle cx="32" cy="32" r="9.5" fill="currentColor" />
    </svg>
  );
}

/** Full-color Roundtable app tile using semantic brand tokens from index.css. */
export function ConveneAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect
        x="0"
        y="0"
        width="128"
        height="128"
        rx="28"
        style={{ fill: "var(--convene-brand-tile)" }}
      />
      <g transform="translate(16 16) scale(1.5)">
        <path
          d="M 57.20,40.19 A 26.50,26.50 0 0 1 40.19,57.20 L 37.41,48.64 A 17.50,17.50 0 0 0 48.64,37.41 Z"
          style={{ fill: "var(--convene-brand-ring)" }}
        />
        <path
          d="M 23.81,57.20 A 26.50,26.50 0 0 1 6.80,40.19 L 15.36,37.41 A 17.50,17.50 0 0 0 26.59,48.64 Z"
          style={{ fill: "var(--convene-brand-ring)" }}
        />
        <path
          d="M 6.80,23.81 A 26.50,26.50 0 0 1 23.81,6.80 L 26.59,15.36 A 17.50,17.50 0 0 0 15.36,26.59 Z"
          style={{ fill: "var(--convene-brand-ring)" }}
        />
        <path
          d="M 40.19,6.80 A 26.50,26.50 0 0 1 57.20,23.81 L 48.64,26.59 A 17.50,17.50 0 0 0 37.41,15.36 Z"
          style={{ fill: "var(--convene-brand-ring)" }}
        />
        <circle cx="32" cy="32" r="9.5" style={{ fill: "var(--convene-brand-hub)" }} />
      </g>
    </svg>
  );
}
