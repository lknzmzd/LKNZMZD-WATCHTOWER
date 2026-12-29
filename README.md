# LKNZMZD Watchtower 1.2.0

Watchtower monitors the text of one selected section per monitor. The extension runs in Chrome and stores snapshots locally. It needs no account or external monitoring server.


**[Connect the existing repository to Cloudflare](CLOUDFLARE.md)** · **[Privacy](PRIVACY.md)** · **[Test guide](TESTING.md)**

## New in 1.2.0

- Select an overview count to filter the monitor list. Select it again to clear that filter.
- Search Activity by monitor, category, website or saved text. Combine the read status, category and time range. **Mark shown read** leaves other changes unread.
- Choose **Review** when checks fail. Monitor details show the number of consecutive failures, recovery advice and the last successful text. **Retry failed** checks all unpaused monitors with errors. After a successful retry, the regular schedule resumes.
- The paired website displays a green indicator when its shortcuts are available. It rechecks the connection when you return to the tab.

## Website and dashboard shortcuts

The static Cloudflare website includes an interactive demo, a Chrome download and setup guides. Click **Connect extension** on the deployed website. Open the Watchtower toolbar popup in the same Chrome profile and approve **Connect this website** after checking the hostname. The site can now open the local dashboard, activity, settings and a new monitor form. No saved monitor data is sent to the website.

To update an existing unpacked copy, keep the same folder and Chrome profile, replace the files and click **Reload** at `chrome://extensions`. Uninstalling clears your monitors.

### Build the site

From the repository root with Node.js 22 or later, run `node tools/site.cjs`. It creates `public/` including a working ZIP and demo using only Node built-ins. The site source is in `website/`. Pairing requires HTTPS on the standard port. The production config in `wrangler.jsonc` invokes the build automatically. Follow [the Cloudflare guide](CLOUDFLARE.md) to connect this GitHub repository to Workers Builds.

## Install

1. Extract the **Chrome ZIP** to a folder you will keep. If using the source ZIP, use the `extension` folder inside it.
2. Open `chrome://extensions` in desktop Chrome 116 or later.
3. Enable **Developer mode**, click **Load unpacked** and choose the folder containing `manifest.json`.
4. Pin **LKNZMZD Watchtower** from the Extensions menu. This is a local development release. It has not been submitted to the Chrome Web Store.

## Start a monitor

1. Visit a regular HTTP or HTTPS page. Open Watchtower and choose **Select section**.
2. Click the text you want to monitor. Choose **Widen** to include its parent, **Reselect** to try again, or press Escape to exit. Choose **Continue** to open the setup form.
3. Name the monitor, choose its method, category and interval, and click **Start monitoring**. Allow access to that site. The first successful sample becomes the baseline. A mismatch between your selection and the initial check stops setup.
4. In the dashboard, select the monitor to view the current text and compare changes. **Check now** runs one check. **Check all** skips paused monitors. The bell opens unread activity. Use **Mark read** to reduce the unread count.

**New monitor** also accepts a URL and a CSS selector that matches exactly one element, such as `#stock` or `[data-testid="results"]`. With manual entry, inspect the first snapshot to confirm the selector is correct. To change the target or method, create a new monitor and remove the previous one.

| Method | Works well for | Requirements |
| --- | --- | --- |
| Public page | Server-rendered text such as vacancy lists or announcements | A direct HTML URL without redirects. Requests omit credentials. The original tab may be closed. |
| Open tab | Signed-in pages or pages updated by JavaScript | Keep the exact URL open and loaded. The extension reads the current document at each interval. It does not reload the tab. A static tab will only change when updated or refreshed. |

Chrome must be running for local checks. While your device sleeps, Watchtower cannot observe intermediate changes. Checks resume when Chrome is available. The once-per-minute scheduler checks due monitors in groups of up to three. Frequencies range from 5 minutes to 24 hours. Repeated failures increase the delay, up to 16 times the normal interval with a one-day ceiling. A successful check restores the normal schedule.

## Alerts and history

- Desktop alerts are enabled by default. Change the per-monitor switch in **Edit monitor** or use **Settings** for the global switch. **Test notification** lets you check Chrome and operating system settings.
- Watchtower stores up to 30 monitors and the last 3, 6 or 12 changes per monitor. The unread count covers retained entries. The row number counts retained changes. Its chart summarizes retained entries from the last seven calendar days.
- Failed, empty, ambiguous or oversized reads preserve the previous baseline. Check the monitor for an explanation. Access can be restored in the monitor details. Changes to a page layout can require a new selection.
- **Export JSON** includes URLs, selectors and saved text. **Clear history** keeps the current baseline. Deleting a monitor removes its current and historical text. There is no import feature.

## Selection limits

Only the top document is supported. Image changes, layout, CSS-only visibility changes, shadow DOM, embedded frames and form values are outside the comparison. The extractor reads DOM text, collapses whitespace and skips common hidden attributes, scripts, style and editable controls. CSS-hidden text may still appear. Empty text is treated as a failed check to avoid false alerts. Select a stable wrapper with a heading if you want to detect removals. A position-based selector can follow a different item after a page reorders. Prefer a stable ID or the full results container.

Public downloads are limited to 3 MiB and 18 seconds. The selected text must fit in 6,000 bytes after normalization and JSON encoding. Cookie banners, access controls and server personalization can affect what is visible. A visible text change that reverts between checks can be missed. Use the site normally and monitor only content you have permission to access.

## Try the offline preview

Open the standalone **Demo HTML** in a browser. Example data is fictional. **Check all** simulates one change and **Check now** simulates a change on the selected monitor. Demo entries never contact websites. The demo saves its own state in browser storage when available. Choose **Settings → Reset demo** to restore the initial examples.

## Development

The runtime is plain JavaScript with no production dependencies and no remote code. Load `extension/` directly. The shared comparison logic lives in `core.js`. The service worker controls permissions, scheduling, snapshots and notifications. The picker runs only on request. The detached HTML parser runs in a packaged offscreen document.

From the project directory, with Node.js 22+ and the command-line zip and unzip tools:

```sh
node tools/build.cjs
node --test tests/*.test.cjs
```

The build produces Chrome, Cloudflare and source ZIPs plus the offline demo in `dist/`. With the test dependencies and Chromium installed, run `npm run verify` for the full release checks. Prebuilt artwork is included. The optional icon and art regeneration script uses Lucide and Sharp. See [TESTING.md](TESTING.md) for browser checks and a local test page. See [PRIVACY.md](PRIVACY.md) for data and permission details.

Inter is bundled under the SIL Open Font License. Lucide icons are bundled under the licenses in `extension/icons/Lucide-LICENSE.txt`. The vector lighthouse and coast are generated by `tools/art.cjs`.

### Chrome reference links

[Alarms](https://developer.chrome.com/docs/extensions/reference/api/alarms) · [Optional access](https://developer.chrome.com/docs/extensions/reference/api/permissions) · [Cross-origin requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests) · [Offscreen documents](https://developer.chrome.com/docs/extensions/reference/api/offscreen) · [Notifications](https://developer.chrome.com/docs/extensions/reference/api/notifications)
