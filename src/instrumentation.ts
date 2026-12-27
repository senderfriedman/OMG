// Runs once when the server starts. Keeps children in step with SmartSuite every 30 minutes.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.SMARTSUITE_API_KEY || !process.env.SMARTSUITE_WORKSPACE_ID) return;
  const { syncChildren } = await import("@/lib/smartsuite-sync");
  const tick = () => syncChildren().catch((e) => console.error("SmartSuite sync failed:", e instanceof Error ? e.message : e));
  const minutes = Math.max(5, Number(process.env.SMARTSUITE_SYNC_MINUTES) || 30);
  setTimeout(tick, 60_000);
  setInterval(tick, minutes * 60_000);
}
