# Remote on GitHub Pages

[Remote downloads, setup, and browser access](https://cydpixl.github.io/remote/)

GitHub Pages publishes the public site from `docs/` on `main`. The Windows installer is available directly from GitHub Pages and is verified against Remote's public release manifest when the mirror is refreshed.

[Remote browser play](https://remote-play-pixl.onrender.com/) runs the Node service in `gateway/` on Render. It uses Remote's existing accounts and streaming gateway. The live Render service starts with `node gateway/server.mjs` and exposes local readiness at `/healthz` and upstream gateway health at `/remote/health`. Render builds from this public repository. Deploy gateway changes with **Manual Deploy → Deploy latest commit** in Render.

After publishing a new release to Cloudflare Pages, run `node sync.mjs` and commit the updated `docs/` files. Pushing to `main` publishes the refreshed copy.
