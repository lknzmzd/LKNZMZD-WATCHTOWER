# Watchtower privacy and permissions

The single purpose of Watchtower is to monitor a section you choose and tell you when its text changes.

## What stays in Chrome

A monitor includes a name, page URL, CSS selector, method, schedule, category, notification choice, dates, status, last good text and a bounded change history. Settings and unread state are stored in the same Chrome profile using local extension storage. The selection preview is temporarily placed in session storage for the setup tab. It is removed when retrieved and cannot be reopened after ten minutes. An unclaimed draft can remain in session memory until the browser session ends.

The extension does not send snapshots to an LKNZMZD server, sync them between profiles, include analytics, embed remote fonts or sell monitoring data. Local storage does not add a separate encryption layer. Avoid private information in selected text, page URLs and monitor names. A notification can display the monitor name on a lock screen. It does not display the snapshot.

## Network behavior

Public mode makes scheduled and manual GET requests to the URL you chose. Your network address and requested URL are visible to the destination site. Use HTTPS when possible and avoid links with tokens. The extension omits credentials, sends no referrer and rejects redirects. Downloaded HTML is parsed in a detached document. Scripts are not run. Only selected text and check metadata are kept.

Open tab mode reads text in a matching loaded tab at the time of a check. It does not refresh the page, enter credentials or bypass access controls. The site in that tab can still make its own requests. The offline demo simulates changes entirely in the browser.

## Permission use

| Permission | Purpose |
| --- | --- |
| activeTab | Use the current page when you explicitly open the extension to pick text. |
| scripting | Run the picker and read the selected DOM section on an authorized tab. |
| alarms | Wake the worker periodically to check due monitors. |
| storage | Keep monitors, snapshots, preferences and selection drafts on the device. |
| notifications | Show change alerts and user-requested test notifications. |
| offscreen | Parse downloaded HTML outside the service worker using DOMParser. |
| Optional HTTP and HTTPS host access | Request the specific scheme and hostname at setup or when restoring access. Chrome access can cover other paths and ports on that host. Checks target the saved URL. |

## Managing your data

Pause a monitor to stop scheduled checks. Delete it to remove the saved text, URLs and history. Watchtower requests removal of an unused site grant after the last monitor for that host and scheme is deleted or setup fails. Review site access in Chrome's extension details. **Settings → Clear history** removes comparisons while retaining current snapshots. Exported JSON files remain under your control. Removing the extension does not delete exported files or offline demo storage.

## Optional website connection in 1.1

The companion site is a static website with a download, help, and an independent demo. The host processes normal web requests, including IP addresses and file paths. The site does not use external analytics. The browser demo remembers its own sample data in local storage when available. External links to GitHub, Cloudflare and LKNZMZD open those services under their own privacy policies.

Pairing is optional. Opening **Connect extension** displays instructions. The user must confirm the displayed site in the extension popup and allow site access. Watchtower stores one HTTPS origin locally and registers a packaged top-level script on that hostname. Only pages with the companion marker activate the shortcut buttons. They can detect connection status and request navigation after a user click to one of four fixed local screens. No history, page text, settings values or monitored URLs are returned. The website cannot request monitoring actions, change preferences or delete data through these shortcuts.

Choose **Disconnect website** from the extension popup on that site. The companion registration is removed. Website permission is released unless still needed by a monitor. To disconnect an unavailable site, revoke access using Chrome extension settings or pair another origin.
