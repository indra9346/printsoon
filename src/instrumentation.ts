/** Runs once when the server starts, before the first page is served. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  await (await import("./lib/first-run")).prepareDatabase();
  (await import("./lib/sync")).startTimer();
}
