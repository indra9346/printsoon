/** Runs once when the server starts, before the first page is served. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { prepareDatabase, upgradeDatabase } = await import("./lib/first-run");
  await prepareDatabase();
  await upgradeDatabase();
  (await import("./lib/sync")).startTimer();
}
