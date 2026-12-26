/** guardian says this only in words, in English; the reader gets our own translated line. */
export function isUsernameTaken(error: unknown): boolean {
  const message = (error as { data?: { message?: unknown } } | null)?.data?.message;
  return typeof message === "string" && message.toLowerCase().includes("already exists");
}
