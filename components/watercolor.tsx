import type { CSSProperties } from "react";

export type WashTone = {
  color: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity?: number;
  rotate?: number;
};

type WashProps = {
  /** Must be unique on the page: it names the SVG filter. */
  id: string;
  tones: WashTone[];
  className?: string;
  style?: CSSProperties;
  /** Changes the shape of the bleeding edges. */
  seed?: number;
};

/**
 * A soft watercolour wash. Each tone is an ellipse of pigment whose edge is warped by
 * turbulence (so it bleeds unevenly), slightly blurred, and broken up by paper grain.
 * Decorative only: it is hidden from assistive technology.
 */
export function Wash({ id, tones, className, style, seed = 2 }: WashProps) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 400 400" className={className} style={{ mixBlendMode: "multiply", ...style }}>
      <defs>
        <filter id={`${id}-wash`} x="-35%" y="-35%" width="170%" height="170%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed={seed} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="95" xChannelSelector="R" yChannelSelector="G" result="bleed" />
          <feGaussianBlur in="bleed" stdDeviation="3.5" result="soft" />
          {/* Pigment pooling: large, gentle variations in density. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="4" seed={seed + 5} result="pool" />
          <feColorMatrix in="pool" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.75 0.42" result="poolMask" />
          <feComposite in="soft" in2="poolMask" operator="in" result="pooled" />
          {/* Cold-press paper tooth: very fine and faint. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed + 11} result="tooth" />
          <feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0.82" result="toothMask" />
          <feComposite in="pooled" in2="toothMask" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}-wash)`}>
        {tones.map((tone, index) => (
          <ellipse
            key={index}
            cx={tone.cx}
            cy={tone.cy}
            rx={tone.rx}
            ry={tone.ry}
            transform={tone.rotate ? `rotate(${tone.rotate} ${tone.cx} ${tone.cy})` : undefined}
            fill={tone.color}
            fillOpacity={(tone.opacity ?? 0.6) * 0.85}
            stroke={tone.color}
            strokeOpacity={Math.min(1, (tone.opacity ?? 0.6) * 1.25)}
            strokeWidth={7}
          />
        ))}
      </g>
    </svg>
  );
}

const dabColours = ["#2f55a8", "#9daee6", "#ee9db5", "#7cc8c0"];

/** A row of round dabs of wet paint. */
export function PaintDabs({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 176 40" className={className}>
      <defs>
        <filter id="dab-edge" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter="url(#dab-edge)">
        {dabColours.map((colour, index) => (
          <g key={colour}>
            <circle cx={20 + index * 46} cy={20} r={16} fill={colour} />
            <circle cx={20 + index * 46} cy={20} r={16} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.5} />
            <ellipse cx={14 + index * 46} cy={13} rx={5} ry={3} fill="#ffffff" fillOpacity={0.28} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The Studio Palette mark: an artist's palette with three dabs of paint. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 40 40" className={className}>
      <path
        d="M20 4C10.5 4 3.5 11 3.5 20c0 8.4 6.1 15.5 14.2 15.5 3.1 0 4.3-1.9 4.3-3.8 0-3 2-4.2 4.4-4.2H31c4.2 0 6.5-3 6.5-7.4C37.5 10 30 4 20 4Z"
        fill="#ffffff"
        stroke="#2f55a8"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <circle cx={12.5} cy={17.5} r={3.4} fill="#2f55a8" />
      <circle cx={20} cy={11.5} r={3.2} fill="#ee9db5" />
      <circle cx={28.2} cy={15.5} r={3.2} fill="#7cc8c0" />
      <circle cx={13.5} cy={26} r={2.7} fill="#9daee6" />
    </svg>
  );
}
