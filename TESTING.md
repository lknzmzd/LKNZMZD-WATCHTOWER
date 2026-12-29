# Testing Watchtower

## Verification scope for this build

The Node tests cover the comparison engine, URL and size checks, backoff, stored snapshots, read state, access handling, scheduled work, notification requests and stale checks. Worker tests supply fake Chrome APIs and synthetic responses.

The browser suite uses headless Chromium. It exercises the demo and its controls across eight widths, the real picker on a test document, the parser, dashboard draft handling, popup requests and the local fixture. Browser API calls are simulated. A native extension install, grant dialog, operating-system notification delivery and real alarm timing remain unverified.

## Repeat the automated checks

Run these commands from the source directory with Node.js 22 or later. Rebuilding requires the zip and unzip command-line tools. The prebuilt extension does not require these dependencies.

```sh
node --test tests/*.test.cjs
node tools/build.cjs
npm install
npx playwright install chromium
node tests/browser.cjs
```

To use an existing compatible Chromium executable, set the CHROMIUM environment variable to its full path before running the browser suite.

With those dependencies in place, run `npm run verify` to test the monitoring logic, build all packages, exercise the dashboard and website, and compare the downloadable ZIP against the extension files. This command runs locally and does not deploy.

## Checks for 1.2

1. Select the paused count in the demo. Select it again to restore the full list. Filter Activity to unread shopping updates in the last day and search for “delivery tomorrow”. Mark the displayed entry read and clear the filters. Other unread entries should remain.
2. With two active monitors, close just one required Open tab page. Run Check all, inspect the failed monitor and verify its last good text. Reopen the URL and choose Retry failed. Only the failed monitor should be checked. Pause it and verify that it is skipped.
3. Pair an HTTPS site, disconnect it in a second tab and return to the first tab. Check that the connection indicator clears and the pairing instructions become available.

## Five-minute Chrome smoke test

1. Load the extracted extension as explained in the README. Check that the dashboard starts empty. In **Settings**, click **Test notification** and confirm the system banner appears.
2. From the extracted source directory, run `node tools/test-site.cjs`. Open **http://127.0.0.1:4179/** in Chrome. This local server binds only to the loopback address. Its initial stock text is **Sold out**.
3. Click Watchtower, then **Select section**. Click **Sold out** and choose **Continue**. Name it **Local stock**, choose **Public page**, select **Every 5 min** and start monitoring. Grant local site access. Confirm the snapshot says **Sold out**. Close the bookstore tab.
4. Press Enter in the terminal running the test page. The terminal should say **In stock**. In the dashboard choose **Check all**. Verify one change, the unread badge and a desktop notification. Click the notification to see the before and after text. Check again and verify there is no duplicate. Mark it read.
5. For a scheduled test, press Enter in the terminal again. Leave Chrome running and the device awake. Wait for the next due check, allowing extra time for the scheduler. Verify one new change in Activity.
6. Reopen the bookstore URL and create a separate **Open tab** monitor on the same stock section. Click **Toggle stock in this tab** on the bookstore page. Run **Check now** on the Open tab monitor. Verify it captures the new text. Close the tab and check again. It should report a missing tab and retain the last successful text.
7. Test pause and resume. Delete both test monitors, review the site grant in Chrome and press Ctrl+C in the terminal to stop the server.

## Website and pairing tests for 1.2

Run these commands from the repository root using Node 22 or later after installing the browser test dependencies above.

```sh
node tools/site.cjs
node tests/site.cjs
npx wrangler@4.176.0 deploy --dry-run
```

The website suite checks Chrome ZIP contents against every extension source file, six routes at six viewport widths, internal links, example switches, the connection dialog, download, disconnection and all four website shortcuts. The browser uses a local copy with simulated HTTPS responses and the deployed content security policy. It tests the download using the generated local file. The worker tests also check origin restrictions, revoked access, frame rejection and refusal of data requests.

Real pairing, account authorization, cloud deployment, native notifications and alarms require separate checks. Follow the production checklist in [CLOUDFLARE.md](CLOUDFLARE.md).
