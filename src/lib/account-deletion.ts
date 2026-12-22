/** Asks the server to delete the signed-in account (app/api/account/delete). Returns what went wrong, or null when it's gone. */
export async function requestAccountDeletion(token: string | undefined): Promise<string | null> {
  if (!token) return "Sign in again, then try once more.";
  const response = await fetch("/api/account/delete", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ confirm: "DELETE" }) }).catch(() => null);
  if (!response) return "You seem to be offline. Nothing was deleted.";
  return response.ok ? null : ((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Your account couldn't be deleted. Try again.";
}
