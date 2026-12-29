# Deploy Watchtower 1.2.0

This project serves a static website on Cloudflare. Chrome continues to schedule and compare snapshots locally. Neither a database nor a server with access to monitored pages is required.

## Connect the original GitHub repository

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) in the intended account.
2. Select **Create application → GitHub**. Authorize the Cloudflare GitHub integration for **lknzmzd/LKNZMZD-WATCHTOWER**. Choose that existing repository.
3. Review the settings below, then select **Save and Deploy**. If the proposed Worker name already belongs to a different project, choose an unused name and update `wrangler.jsonc` before deployment.
4. Open the production HTTPS address shown by Cloudflare. Copy that address into your main LKNZMZD site as the Watchtower link. Future production deployments can follow pushes to `main`.

| Setting | Value |
| --- | --- |
| Worker name | `lknzmzd-watchtower` |
| Branch | `main` |
| Root | Repository root |
| Node | 22 or later. Set `NODE_VERSION` to `22` if necessary. |
| Build command | Leave blank. The Wrangler custom build runs `node tools/site.cjs`. |
| Deploy command | `npx wrangler@4.176.0 deploy` |
| Static assets | `./public` from `wrangler.jsonc` |
| Required app secrets and bindings | None |

No separate output directory is needed for Workers. The deploy command runs the build in `wrangler.jsonc`. For a local preview build, `npm run build:site` runs the same script. The full `npm run build` command also creates release packages and needs zip and unzip.

Use **Settings → Builds → Connect** for an existing Watchtower Worker. The Worker name must match the configuration. Select only the Watchtower repository when granting access. For the original repository, use the GitHub import route above. The generic [Deploy to Cloudflare template](https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-WATCHTOWER) can create a separate copy for other accounts.

## Alternative deployment methods

Choose one method for production. A direct upload alone does not establish a Git connection.

- **Cloudflare Pages with Git** — import this repository through Pages, select `main`, no framework, build command `node tools/site.cjs`, output folder `public`. The file `wrangler.jsonc` is for the Workers option.
- **Pages Direct Upload** — upload the generated Cloudflare ZIP, with `index.html` at its root, through Pages Direct Upload. Keep this option for a project that does not require automatic Git deployments.
- **Local CLI** — in the repository root, run the following. Choose the correct Cloudflare account on the login screen. Never commit a token or local Wrangler profile.

```sh
node --test tests/*.test.cjs
node tools/site.cjs
npx wrangler@4.176.0 deploy --dry-run
npx wrangler@4.176.0 login
npx wrangler@4.176.0 whoami
npx wrangler@4.176.0 deploy
```

The build only uses Node core modules. It creates the static files, a demo with synthetic changes, and a Chrome ZIP with the manifest at its root. Only publish `public/`. Build from a clean checkout so the output directory contains no stale files. A separate local build is useful for testing but the configured Workers deployment automatically invokes the site build.

## Verify the production release

1. Open the assigned address over HTTPS and check `/version.json` for `1.2.0`.
2. Verify `/guide/`, `/demo/`, `/privacy/`, `/cloudflare/` and the ZIP at `/downloads/Watchtower-Chrome.zip`. A missing path should show the custom 404.
3. Download and extract the ZIP. Existing users should copy the updated files into their original unpacked folder and use **Reload** in Chrome to preserve existing monitors. For a new installation open `chrome://extensions`, enable Developer mode and use **Load unpacked**.
4. In the same profile open the deployed home page. Click **Connect extension**, then the Watchtower toolbar icon. Verify the hostname, choose **Connect this website** and approve access. The site should switch to **Open dashboard**. Test **New monitor**, **View activity** and **Settings**. No monitor should be added until you complete its setup inside Chrome.
5. Reload the website. Test **Disconnect website** in the popup. A new click should show the pairing guide again. Use [the smoke test](TESTING.md) to verify actual monitoring and desktop notifications.

## Custom hostname and rollback

After verifying the assigned URL, choose an unused hostname under **Settings → Domains & Routes → Add → Custom Domain**. The recommended hostname is `watchtower.lknzmzd.xyz` if the zone is active in your account and the name is available. Check DNS first. Do not remove any existing service. Wait for the certificate and verify HTTPS. Pair again on the final hostname. Only one HTTPS origin on the standard port can be paired at once.

For a faulty release, open the Worker’s **Deployments** tab and roll back to the last working version. Revert the faulty Git change on `main` before the next build. Website rollback does not change installed extension files. Keep a clean copy of the previous release before upgrading and test the extension separately.

## References

[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Static assets](https://developers.cloudflare.com/workers/static-assets/get-started/) · [Headers](https://developers.cloudflare.com/workers/static-assets/headers/) · [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Chrome scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting)
