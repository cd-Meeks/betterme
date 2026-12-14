const RETRY_DELAY_MS = 1500;
const SAFE_TO_RETRY = ["GET", "PUT", "DELETE"];
const OFFLINE_MESSAGE = "Couldn't reach the server. Check your connection and try again.";

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function send(url, options, method) {
  try {
    return await fetch(url, options);
  } catch {
    if (!SAFE_TO_RETRY.includes(method)) {
      throw new Error(OFFLINE_MESSAGE);
    }
    await wait(RETRY_DELAY_MS);
    try {
      return await fetch(url, options);
    } catch {
      throw new Error(OFFLINE_MESSAGE);
    }
  }
}

export async function api(url, { method = "GET", body } = {}) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const res = await send(url, options, method);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Something went wrong.");
  }
  return data;
}
