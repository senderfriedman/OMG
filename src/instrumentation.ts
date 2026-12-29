// Runs once when the server starts: background jobs on a timer.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const log = (what: string) => (e: unknown) => console.error(`${what} failed:`, e instanceof Error ? e.message : e);

  // Keep children in step with SmartSuite (every 30 minutes) and send parents' ratings there.
  if (process.env.SMARTSUITE_API_KEY && process.env.SMARTSUITE_WORKSPACE_ID) {
    const { syncChildren } = await import("@/lib/smartsuite-sync");
    const { pushRatingsToSmartSuite } = await import("@/lib/feedback-send");
    const tick = () => syncChildren().catch(log("SmartSuite sync")).then(() => pushRatingsToSmartSuite().then((m) => m && console.warn(m)).catch(log("SmartSuite ratings")));
    const minutes = Math.max(5, Number(process.env.SMARTSUITE_SYNC_MINUTES) || 30);
    setTimeout(tick, 60_000);
    setInterval(tick, minutes * 60_000);
  }

  // Send termly and yearly parent feedback surveys when they're due (checked hourly).
  const { runFeedbackSchedules } = await import("@/lib/feedback-send");
  const surveys = () => runFeedbackSchedules().catch(log("Feedback surveys"));
  setTimeout(surveys, 90_000);
  setInterval(surveys, 60 * 60_000);
}
