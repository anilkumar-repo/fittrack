/** What went wrong with an email sign-in, in plain words: the server's own text is never shown. `inSetup`: the setup answers are kept. */
export function signInProblem(error: { message?: string; status?: number; code?: string }, inSetup = false): string {
  const text = `${error.code ?? ""} ${error.message ?? ""}`;
  if (/failed to fetch|load failed|network|fetch failed/i.test(text) || error.status === 0) return inSetup ? "You seem to be offline. Your answers are safe. Try again." : "You seem to be offline. Check your connection and try again.";
  if (/error sending/i.test(text)) return "We can’t send emails right now. It’s a problem on our side, so please try again later.";
  if (error.status === 429 || /rate.?limit|security purposes/i.test(text)) return "Too many codes were asked for. Wait a few minutes, then try again.";
  if (/otp|expired|token/i.test(text)) return "That code didn’t work or has expired. Check it, or send a new one.";
  if (/email/i.test(text) && /invalid|valid/i.test(text)) return "That email address doesn’t look right. Check it and try again.";
  return "That didn’t work. Please try again in a moment.";
}
