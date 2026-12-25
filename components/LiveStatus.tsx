"use client";

import { useEffect, useState } from "react";
import { CLOSED_DATES, KITCHEN_NOTE } from "@/lib/site";
import { computeStatus, type StatusState as State } from "@/lib/status";

/**
 * Live open / kitchen indicator.
 *
 * Fixes the real problem the current site has: the page says one thing, the
 * Toast ordering page says another, and guests find out the kitchen closed by
 * showing up. Hours here mirror lib/site.ts: bar till midnight, kitchen till
 * ten, Sunday opens at nine.
 *
 * Renders nothing on the server so the markup can't ship a stale "Open now",
 * then fills in on mount and re-checks every minute.
 */

export default function LiveStatus({ className = "" }: { className?: string }) {
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    const tick = () => setState(computeStatus(new Date(), CLOSED_DATES, KITCHEN_NOTE));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (!state) {
    // Reserve the space so nothing shifts when it appears.
    return <span className={`status-chip status-chip-idle ${className}`} aria-hidden="true" />;
  }

  return (
    <span className={`status-chip status-${state.tone} ${className}`} role="status">
      <span className="status-dot" aria-hidden="true" />
      <b>{state.label}</b>
      <span className="status-sep">·</span>
      <span className="status-detail">{state.detail}</span>
    </span>
  );
}
