/**
 * The loading screen (option L2, approved 2026-12-02): the soft shape of Home, replaced by the real cards when they're
 * ready. On the first open the opening (rozi-opening.tsx) plays on top of it. Still with reduced motion.
 */
export function GhostHome() {
  return (
    <main className="ghost-home" role="status">
      <span className="sr-only">Loading RozFit</span>
      <i className="ghost-date" /><i className="ghost-hello" />
      <div className="ghost-hero"><i /><i /><i /><i /></div>
      <i className="ghost-card" /><i className="ghost-card tall" />
      <div className="ghost-dock"><i /><i /></div>
    </main>
  );
}
