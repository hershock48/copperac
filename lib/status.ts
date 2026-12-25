/**
 * What the live status chip says at a given instant. Pure, no React, so
 * lib/__tests__/closed-dates.mjs can call it with any date: it lived inside
 * components/LiveStatus.tsx until the Christmas 2026 closure needed a test.
 * No imports on purpose (Node runs the test straight off this file), so the
 * closed dates and the kitchen note are handed in by the caller.
 */

export type ClosedDate = { date: string; reason: string };

export type StatusState = {
  label: string;
  detail: string;
  tone: "open" | "kitchen-closed" | "closed";
};

/** The Detroit calendar date of an instant, as YYYY-MM-DD. */
function detroitDate(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Detroit", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

export function computeStatus(now: Date, CLOSED_DATES: readonly ClosedDate[], KITCHEN_NOTE: string): StatusState {
  // A whole-day closure (lib/site.ts CLOSED_DATES) beats the clock. The next
  // opening is named only when tomorrow is not closed too.
  const closure = CLOSED_DATES.find((c) => c.date === detroitDate(now));
  if (closure) {
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowClosed = CLOSED_DATES.some((c) => c.date === detroitDate(tomorrow));
    const tomorrowIsSunday =
      new Intl.DateTimeFormat("en-US", { timeZone: "America/Detroit", weekday: "short" }).format(tomorrow) === "Sun";
    return {
      label: "Closed today",
      detail: tomorrowClosed ? `Closed for ${closure.reason}` : `${closure.reason}. Back tomorrow at ${tomorrowIsSunday ? "9:00 AM" : "11:00 AM"}`,
      tone: "closed",
    };
  }

  // Evaluate in Detroit time regardless of the visitor's timezone.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Detroit",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = get("weekday");
  const hour = parseInt(get("hour"), 10) % 24;
  const minute = parseInt(get("minute"), 10);
  const mins = hour * 60 + minute;

  const isSunday = weekday === "Sun";
  const open = isSunday ? 9 * 60 : 11 * 60; // 9:00 AM Sunday, 11:00 AM otherwise
  const close = 24 * 60; // midnight
  const kitchenClose = 22 * 60; // 10:00 PM

  if (mins < open) {
    const h = isSunday ? "9:00 AM" : "11:00 AM";
    return { label: "Closed", detail: `Opens at ${h}`, tone: "closed" };
  }
  if (mins >= close) {
    return { label: "Closed", detail: "Opens tomorrow", tone: "closed" };
  }
  if (mins >= kitchenClose) {
    return { label: "Bar open", detail: "Kitchen closed for the night", tone: "kitchen-closed" };
  }
  return { label: "Open now", detail: KITCHEN_NOTE.replace(/\.$/, ""), tone: "open" };
}
