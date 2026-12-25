import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { strokeWidth?: number | string };

function Line({ d, strokeWidth = 2, ...props }: IconProps & { d: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props} className={`lucide ${props.className ?? ""}`}><path d={d} /></svg>
  );
}

/** The Workouts and Progress tab icons from the approved dock (2026-12-02). */
export const BarbellIcon = (props: IconProps) => <Line d="M3 12h18M6 7v10M18 7v10M9 9v6M15 9v6" {...props} />;
export const BarsIcon = (props: IconProps) => <Line d="M4 20h16M7 16v-4M12 16V6M17 16v-7" {...props} />;
