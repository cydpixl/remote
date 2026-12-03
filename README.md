# Remote on GitHub Pages

[Remote downloads, setup, and browser access](https://cydpixl.github.io/remote/)

GitHub Pages publishes the public site from `docs/` on `main`. The Windows installer is available directly from GitHub Pages and is verified against Remote's public release manifest when the mirror is refreshed.

[Remote browser play](https://remote-play-pixl.pages.dev/) runs on Cloudflare Pages. It uses the existing Remote accounts and connects to the host through its published tunnel route. The original Workers address also serves the same host.

To deploy the browser gateway, run `npx wrangler pages deploy --branch main` from `gateway/pages`. Check `/remote/health` and verify an authenticated browser stream on the Pages address.

After publishing a new release to Cloudflare Pages, run `node sync.mjs` and commit the updated `docs/` files. Pushing to `main` publishes the refreshed copy.
