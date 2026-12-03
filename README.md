# Remote on GitHub Pages

[Remote downloads, setup, and browser access](https://cydpixl.github.io/remote/)

GitHub Pages publishes the public site from the `docs/` directory on `main`. Browser sign-in opens Remote's existing account site. The Windows installer is also available directly from GitHub Pages and is verified against Remote's public release manifest when the mirror is refreshed.

After publishing a new release to Cloudflare Pages, run `node sync.mjs` and commit the updated `docs/` files. Pushing to `main` publishes the refreshed copy.
