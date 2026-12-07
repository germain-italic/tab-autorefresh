# Tab Auto-Refresh

Chrome extension (Manifest V3) that periodically reloads open tabs matching a list of sites, each with its own interval. Handy to keep web sessions alive.

## Features

- List of URL prefixes, each with its own interval (1–1440 min)
- Every open tab whose URL starts with a prefix gets reloaded
- Optional "skip on login screen": no reload while a password field is visible
- Enable/disable per site, last run time shown
- Host permission requested per site, removed when the site is deleted

## Install (unpacked)

1. Clone or download this repository
2. Open `chrome://extensions` and enable **Developer mode**
3. Click **Load unpacked** and select the repository folder
4. Click the extension icon to open the settings page and add sites

## Notes

- Ports are ignored when matching (`https://host:8443/app/` matches `https://host/app/` on any port).
- Reloading a page discards unsaved form input in that tab.
- Some sites enforce session timeouts on purpose; check that keeping a session alive is allowed where you use it.
