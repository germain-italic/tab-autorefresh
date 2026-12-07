// Shared by background.js (importScripts) and options.js
const ALARM_PREFIX = "site:";
const MIN_INTERVAL = 1;
const MAX_INTERVAL = 1440;

function normalizeUrl(input) {
  let url;
  try {
    url = new URL(String(input).trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  url.hash = "";
  return url.href;
}

function clampInterval(value) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return MIN_INTERVAL;
  return Math.min(MAX_INTERVAL, Math.max(MIN_INTERVAL, n));
}

// "https://example.com:8443/app/" -> "https://example.com/app/*" (no port: matches any port)
function toMatchPattern(url) {
  const { protocol, hostname, pathname, search } = new URL(url);
  return `${protocol}//${hostname}${pathname}${search}*`;
}

// Host permission covering the whole site
function toOriginPattern(url) {
  const { protocol, hostname } = new URL(url);
  return `${protocol}//${hostname}/*`;
}

async function getSites() {
  const { sites = [] } = await chrome.storage.local.get("sites");
  return sites;
}
