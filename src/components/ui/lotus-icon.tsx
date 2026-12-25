import type { SVGProps } from "react";

/**
 * Lotus line icon for Yoga (2026-11-26). Lucide has no lotus; this matches its stroke and round joins.
 * The drawing is wide and low (16 × 12.5 of the 24 grid), so the view box is tightened (2026-12-01) to make it as big
 * as the other dock icons (they fill about 18–20); the stroke is thinned by the same factor so it looks equally heavy.
 */
const VIEW = 20.2; // box side, centred on the drawing (12, 13.75)
export function LotusIcon({ strokeWidth = 2 * (VIEW / 24), ...props }: SVGProps<SVGSVGElement> & { strokeWidth?: number | string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox={`${12 - VIEW / 2} ${13.75 - VIEW / 2} ${VIEW} ${VIEW}`} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props} className={`lotus-icon ${props.className ?? ""}`}>
      <path d="M12 20c-3.5 0-6.5-2-8-5 2.2-.6 4.6-.2 6.5 1.1" />
      <path d="M12 20c3.5 0 6.5-2 8-5-2.2-.6-4.6-.2-6.5 1.1" />
      <path d="M12 20c-2.2-2-3-4.8-2.4-7.6.8-2 1.6-3.6 2.4-4.9.8 1.3 1.6 2.9 2.4 4.9.6 2.8-.2 5.6-2.4 7.6Z" />
      <path d="M9.4 13.6C7.6 12 6.8 9.9 7 7.8c1.3.5 2.5 1.2 3.4 2.2" />
      <path d="M14.6 13.6c1.8-1.6 2.6-3.7 2.4-5.8-1.3.5-2.5 1.2-3.4 2.2" />
    </svg>
  );
}
