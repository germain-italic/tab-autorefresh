importScripts("common.js");

async function syncAlarms() {
  const sites = await getSites();
  const alarms = await chrome.alarms.getAll();
  await Promise.all(
    alarms
      .filter((a) => a.name.startsWith(ALARM_PREFIX))
      .map((a) => chrome.alarms.clear(a.name))
  );
  for (const site of sites) {
    if (site.enabled) {
      chrome.alarms.create(ALARM_PREFIX + site.id, {
        periodInMinutes: clampInterval(site.intervalMin),
      });
    }
  }
}

// Injected into the page: a visible password field means a login screen
function hasVisiblePasswordField() {
  return [...document.querySelectorAll('input[type="password"]')].some(
    (el) => el.offsetParent !== null
  );
}

async function isOnLoginScreen(tabId) {
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId },
      func: hasVisiblePasswordField,
    });
    return result;
  } catch {
    return true; // cannot inspect (missing permission, error page): do not reload
  }
}

async function refreshSite(site) {
  const tabs = await chrome.tabs.query({ url: toMatchPattern(site.url) });
  for (const tab of tabs) {
    if (site.skipOnLogin && (await isOnLoginScreen(tab.id))) continue;
    await chrome.tabs.reload(tab.id).catch(() => {});
  }
  const { lastRuns = {} } = await chrome.storage.local.get("lastRuns");
  lastRuns[site.id] = Date.now();
  await chrome.storage.local.set({ lastRuns });
}

chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (!name.startsWith(ALARM_PREFIX)) return;
  const id = name.slice(ALARM_PREFIX.length);
  const site = (await getSites()).find((s) => s.id === id);
  if (site?.enabled) await refreshSite(site);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.sites) syncAlarms();
});

chrome.runtime.onInstalled.addListener(syncAlarms);
chrome.runtime.onStartup.addListener(syncAlarms);
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
