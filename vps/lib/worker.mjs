const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_RETRIES = 3;

export function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export async function pingHealthcheck(url) {
  if (!url) return;
  try {
    await fetch(url, { signal: AbortSignal.timeout(5_000) });
  } catch (error) {
    console.warn(JSON.stringify({
      event: 'healthcheck_ping_failed',
      message: error instanceof Error ? error.message : String(error),
    }));
  }
}

export async function postJson(url, token, body, options = {}) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const retries = options.retries ?? DEFAULT_RETRIES;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });

      const text = await response.text();
      let payload = null;
      if (text) {
        try {
          payload = JSON.parse(text);
        } catch {
          payload = { raw: text.slice(0, 500) };
        }
      }

      if (response.status === 409) {
        return { ok: false, status: response.status, body: payload };
      }

      if (!response.ok) {
        throw new Error(`Worker returned ${response.status}: ${text.slice(0, 500)}`);
      }

      return { ok: true, status: response.status, body: payload };
    } catch (error) {
      if (attempt === retries) throw error;
      const delayMs = 500 * 2 ** (attempt - 1);
      console.warn(JSON.stringify({
        event: 'worker_post_retry',
        attempt,
        retries,
        delayMs,
        message: error instanceof Error ? error.message : String(error),
      }));
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw new Error('postJson exhausted retries');
}
