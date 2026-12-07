const $form = document.getElementById("add-form");
const $url = document.getElementById("url");
const $interval = document.getElementById("interval");
const $skipLogin = document.getElementById("skip-login");
const $error = document.getElementById("error");
const $tbody = document.getElementById("sites");
const $empty = document.getElementById("empty");
const $rowTpl = document.getElementById("row");

function showError(message) {
  $error.textContent = message;
  $error.hidden = !message;
}

async function saveSites(sites) {
  await chrome.storage.local.set({ sites });
  await render();
}

async function updateSite(id, patch) {
  const sites = await getSites();
  await saveSites(sites.map((s) => (s.id === id ? { ...s, ...patch } : s)));
}

async function removeSite(id) {
  const sites = await getSites();
  const site = sites.find((s) => s.id === id);
  const rest = sites.filter((s) => s.id !== id);
  await saveSites(rest);
  if (!site) return;
  const origin = toOriginPattern(site.url);
  const stillUsed = rest.some((s) => toOriginPattern(s.url) === origin);
  if (!stillUsed) await chrome.permissions.remove({ origins: [origin] });
}

function buildRow(site, lastRun) {
  const row = $rowTpl.content.firstElementChild.cloneNode(true);
  row.querySelector(".url").textContent = site.url;
  row.querySelector(".last-run").textContent = lastRun
    ? new Date(lastRun).toLocaleTimeString()
    : "—";

  const interval = row.querySelector(".interval");
  interval.value = site.intervalMin;
  interval.addEventListener("change", () =>
    updateSite(site.id, { intervalMin: clampInterval(interval.value) })
  );

  const skip = row.querySelector(".skip-login");
  skip.checked = site.skipOnLogin;
  skip.addEventListener("change", () => updateSite(site.id, { skipOnLogin: skip.checked }));

  const enabled = row.querySelector(".enabled");
  enabled.checked = site.enabled;
  enabled.addEventListener("change", () => updateSite(site.id, { enabled: enabled.checked }));

  row.querySelector(".remove").addEventListener("click", () => removeSite(site.id));
  return row;
}

async function render() {
  const sites = await getSites();
  const { lastRuns = {} } = await chrome.storage.local.get("lastRuns");
  $tbody.replaceChildren(...sites.map((s) => buildRow(s, lastRuns[s.id])));
  $empty.hidden = sites.length > 0;
}

$form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");

  const url = normalizeUrl($url.value);
  if (!url) return showError("Enter a valid http(s) URL.");

  // First await of the handler: the user gesture is still active
  const granted = await chrome.permissions.request({ origins: [toOriginPattern(url)] });
  if (!granted) return showError("Permission denied for this site.");

  const sites = await getSites();
  if (sites.some((s) => s.url === url)) return showError("This URL is already in the list.");

  sites.push({
    id: crypto.randomUUID(),
    url,
    intervalMin: clampInterval($interval.value),
    skipOnLogin: $skipLogin.checked,
    enabled: true,
  });
  await saveSites(sites);
  $form.reset();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.lastRuns) render();
});

render();
