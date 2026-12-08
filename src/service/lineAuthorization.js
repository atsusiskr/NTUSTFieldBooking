const AUTHORIZATION_URL = "https://access.line.me/oauth2/v2.1/authorize";
const TRANSACTION_KEY = "line-login-transaction";
const TRANSACTION_PREFIX = `${TRANSACTION_KEY}:`;
const TRANSACTION_LIFETIME_MS = 10 * 60 * 1000;
const EXPIRED_MESSAGE = "LINE 登入驗證已失效，請重新嘗試。";

const base64Url = (bytes) => btoa(String.fromCharCode(...bytes))
  .replace(/\+/g, "-")
  .replace(/\//g, "_")
  .replace(/=+$/, "");

const randomValue = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));

const isRecent = (createdAt) => Number.isFinite(createdAt)
  && createdAt <= Date.now()
  && Date.now() - createdAt <= TRANSACTION_LIFETIME_MS;

function clearExpiredTransactions() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (!key?.startsWith(TRANSACTION_PREFIX)) continue;
      try {
        if (isRecent(JSON.parse(localStorage.getItem(key)).createdAt)) continue;
      } catch {
        // Discard malformed saved transactions too.
      }
      localStorage.removeItem(key);
    }
  } catch {
    // Session storage remains available if local storage is blocked.
  }
}

export const getLineRedirectUri = () =>
  process.env.REACT_APP_LINE_REDIRECT_URI || `${window.location.origin}/line/callback`;

export async function startLineAuthorization({ disableAutoLogin = false } = {}) {
  const channelId = process.env.REACT_APP_LINE_CHANNEL_ID;
  if (!channelId) throw new Error("尚未設定 LINE Login Channel ID（REACT_APP_LINE_CHANNEL_ID）。");

  const redirectUri = getLineRedirectUri();
  const state = randomValue();
  const nonce = randomValue();
  const codeVerifier = randomValue();
  const challengeBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier));
  const codeChallenge = base64Url(new Uint8Array(challengeBytes));

  const transaction = JSON.stringify({
    state, nonce, codeVerifier, redirectUri, createdAt: Date.now(),
  });
  // LINE may return to another Safari tab after opening its app. Keep this
  // short-lived transaction available across tabs on the same origin.
  clearExpiredTransactions();
  let saved = false;
  try {
    localStorage.setItem(`${TRANSACTION_PREFIX}${state}`, transaction);
    saved = true;
  } catch { /* Some browsers block local storage. */ }
  try {
    sessionStorage.setItem(TRANSACTION_KEY, transaction);
    saved = true;
  } catch { /* The local copy is enough if session storage is blocked. */ }
  if (!saved) throw new Error("瀏覽器無法儲存 LINE 登入驗證資料，請確認網站儲存空間設定。");

  const url = new URL(AUTHORIZATION_URL);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: channelId,
    redirect_uri: redirectUri,
    state,
    scope: process.env.REACT_APP_LINE_EMAIL_SCOPE === "true" ? "openid profile email" : "openid profile",
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    ...(disableAutoLogin ? { disable_auto_login: "true" } : {}),
  }).toString();
  window.location.assign(url.toString());
}

export function consumeLineTransaction(returnedState) {
  if (!returnedState) throw new Error(EXPIRED_MESSAGE);

  const localKey = `${TRANSACTION_PREFIX}${returnedState}`;
  let saved;
  try {
    saved = localStorage.getItem(localKey);
    localStorage.removeItem(localKey);
  } catch { /* Try the original tab's session storage. */ }
  try {
    saved ||= sessionStorage.getItem(TRANSACTION_KEY);
    sessionStorage.removeItem(TRANSACTION_KEY);
  } catch { /* A local copy may already have been read. */ }
  if (!saved) throw new Error(EXPIRED_MESSAGE);

  let transaction;
  try {
    transaction = JSON.parse(saved);
  } catch {
    throw new Error(EXPIRED_MESSAGE);
  }

  if (!transaction
    || transaction.state !== returnedState
    || !transaction.nonce
    || !transaction.codeVerifier
    || transaction.redirectUri !== getLineRedirectUri()
    || !isRecent(transaction.createdAt)) {
    throw new Error(EXPIRED_MESSAGE);
  }
  return transaction;
}
