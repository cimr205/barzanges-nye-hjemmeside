import "server-only";

/**
 * Sender en e-mail via Resend (https://resend.com), hvis RESEND_API_KEY, MAIL_FROM og NOTIFY_EMAIL er sat.
 * Uden nøgler logges beskeden blot – forespørgslen er gemt i databasen uanset hvad.
 */
export async function notifyNewRequest(subject: string, lines: string[]): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  const to = process.env.NOTIFY_EMAIL;
  if (!key || !from || !to) {
    console.log(`[notify] (e-mail ikke sat op) ${subject}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: to.split(",").map((s) => s.trim()), subject, text: lines.join("\n") }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[notify] Resend svarede ${res.status}: ${await res.text()}`);
  } catch (e) {
    console.error("[notify] kunne ikke sende e-mail", e);
  }
}
