// Performs one outbound availability check and records the result separately from API request handling.
type PingResult = {
  ok: boolean;
  statusCode: number | null;
  responseMs: number;
  error: string | null;
};

export async function pingUrl(url: string, timeoutMs = 5000): Promise<PingResult> {
  // remebering startTime
  const started = Date.now();
  try {
    // strict 5-second stopwatch that kills the fetch() request if the server takes too long to answer. Then runs catch code
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return {
      ok: response.ok,
      statusCode: response.status,
      responseMs: Date.now() - started,
      error: null,
    };
  } catch (error) {
    const timeOut = error instanceof Error && error.name === "TimeoutError";
    return {
      ok: false,
      statusCode: null,
      responseMs: Date.now() - started,
      error: timeOut ? "Timed out after 5 seconds" : "Could not connect",
    };
  }
}
