import { AppShell } from "@/components/app/app-shell";
import { FitTrackProvider } from "@/components/app/fit-track-provider";
import { LeavingMotion } from "@/components/app/leaving-motion";
import { RoziOpening } from "@/components/app/rozi-opening";
import { TapHaptics } from "@/components/app/tap-haptics";

/** Keeps the signed-in state and navigation mounted while moving between pages. */
export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <FitTrackProvider><div className="top-edge" aria-hidden="true" /><AppShell>{children}</AppShell><RoziOpening /><TapHaptics /><LeavingMotion /></FitTrackProvider>;
}
