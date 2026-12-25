// Regression test for holiday closures, run with `node lib/__tests__/closed-dates.mjs`.
//
// Imports the REAL list from lib/site.ts and the REAL computeStatus from lib/status.ts (Node
// strips the types itself), and asks what the chip says at fixed instants around Christmas and
// New Year 2026 (Kevin, 25 Dec 2026: closed Christmas Day, regular hours the 26th, NYE and the 1st).
import { CLOSED_DATES, KITCHEN_NOTE } from "../site.ts";
import { computeStatus } from "../status.ts";

let failed = 0;
const check = (name, ok, extra = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : "  " + extra}`); };
for (const c of CLOSED_DATES) {
  const d = new Date(`${c.date}T12:00:00Z`);
  check(`${c.date} is a real date with a reason`, /^\d{4}-\d{2}-\d{2}$/.test(c.date) && d.toISOString().slice(0, 10) === c.date && c.reason.trim().length > 0, JSON.stringify(c));
}
check("no date is listed twice", new Set(CLOSED_DATES.map((c) => c.date)).size === CLOSED_DATES.length);
check("Christmas Day 2026 is closed", CLOSED_DATES.some((c) => c.date === "2026-12-25"));
for (const open of ["2026-12-26", "2026-12-31", "2027-01-01"]) check(`${open} is a regular day`, !CLOSED_DATES.some((c) => c.date === open));
// Instants are UTC; Detroit is UTC-5 in winter.
const says = (iso) => { const s = computeStatus(new Date(iso), CLOSED_DATES, KITCHEN_NOTE); return `${s.label} | ${s.detail}`; };
const eq = (name, got, want) => check(name, got === want, `got "${got}", want "${want}"`);
eq("Christmas 12:05 AM", says("2026-12-25T05:05:00Z"), "Closed today | Christmas. Back tomorrow at 11:00 AM");
eq("Christmas 3:00 PM", says("2026-12-25T20:00:00Z"), "Closed today | Christmas. Back tomorrow at 11:00 AM");
eq("Christmas 11:55 PM", says("2026-12-26T04:55:00Z"), "Closed today | Christmas. Back tomorrow at 11:00 AM");
eq("Christmas Eve 11:30 PM is the regular clock", says("2026-12-25T04:30:00Z"), "Bar open | Kitchen closed for the night");
eq("Dec 26 9:00 AM", says("2026-12-26T14:00:00Z"), "Closed | Opens at 11:00 AM");
check("Dec 26 noon is open", says("2026-12-26T17:00:00Z").startsWith("Open now"), says("2026-12-26T17:00:00Z"));
check("New Year's Eve 8:00 PM is open", says("2027-01-01T01:00:00Z").startsWith("Open now"), says("2027-01-01T01:00:00Z"));
check("New Year's Day 1:00 PM is open", says("2027-01-01T18:00:00Z").startsWith("Open now"), says("2027-01-01T18:00:00Z"));
eq("a closure before a Sunday names 9:00 AM", (() => { const s = computeStatus(new Date("2027-01-02T18:00:00Z"), [{ date: "2027-01-02", reason: "Inventory" }], ""); return s.detail; })(), "Inventory. Back tomorrow at 9:00 AM");
eq("two closed days in a row promise nothing about tomorrow", (() => { const s = computeStatus(new Date("2027-01-02T18:00:00Z"), [{ date: "2027-01-02", reason: "Repairs" }, { date: "2027-01-03", reason: "Repairs" }], ""); return s.detail; })(), "Closed for Repairs");
if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log("\nall passed");
