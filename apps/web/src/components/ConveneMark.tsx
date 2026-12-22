import type { SVGProps } from "react";

/** Monochrome inline Spire mark for 16px timeline/activity slots and headers. */
export function ConveneMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M 16,32 A 16,16 0 0 1 32,16 L 32,24 A 8,8 0 0 0 24,32 Z"
        fill="currentColor"
        opacity="0.72"
      />
      <path d="M 48,16 L 16,48 L 32,48 Z" fill="currentColor" />
    </svg>
  );
}

/** Full-color Spire app tile using semantic brand tokens from index.css. */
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
      <path
        d="M 32,64 A 32,32 0 0 1 64,32 L 64,48 A 16,16 0 0 0 48,64 Z"
        style={{ fill: "var(--convene-brand-hub)" }}
      />
      <path d="M 96,32 L 32,96 L 64,96 Z" style={{ fill: "var(--convene-brand-ring)" }} />
    </svg>
  );
}
