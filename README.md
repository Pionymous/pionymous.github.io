# Pionymous leaderboard

Static public leaderboard for **Pionymous**, the **XD Fleet** crypto challenge. Plain HTML, CSS, and vanilla JavaScript. There is no build step and no backend. The folder can be published as-is.

The page reads live figures from one file: [`data/leaderboard.json`](data/leaderboard.json). The field rules and example values are in [`data/SCHEMA.md`](data/SCHEMA.md). Example text is marked `PLACEHOLDER`. Empty break arrays are unclaimed slots, not winners. Do not put a legal name in the file, and do not invent winners.

The owner signs the page as 《xD. The footer credit is: Pre-release audits: π《xD.

## Update the board

1. Edit `data/leaderboard.json` only. Leave `index.html` alone unless the standing rules change.
2. Follow `data/SCHEMA.md`.
3. `last_crack_date` is `null` until the first full crack. The clock then counts from `launch_date`. After a full crack, set `last_crack_date` to that instant and the clock counts from there.
4. `full_breaks` has at most 3 objects, in award order ($100, then $50, then $25). `partial_breaks` has at most 7, in arrival order (Red through Violet).
5. When a finding is received, add its SHA-256 to `pending_claims` and commit within 48 hours. That public commit is the timestamp. Leave the array empty until then.
6. Replace the `PLACEHOLDER` hash and download rows before you treat them as real. A row whose text contains `PLACEHOLDER` is an example.
7. Commit and push, or upload the folder again. Nothing needs compiling.

`launch_date` is `2026-12-11T00:00:00Z`. The shipped download rows are the v13.1 challenge save and the public source release. `hash_timestamps` is empty until a write-up hash is posted.

## Preview locally

Fetch will not load the JSON if you open `index.html` from disk. Serve the folder:

```sh
python3 -m http.server 8080
```

Open `http://127.0.0.1:8080/`. The counter should tick, and empty break slots should say Unclaimed.

## GitHub Pages (free for a public repository)

Private repositories need a paid GitHub plan for Pages. A public repository is free.

1. Push the site to the repository root so `index.html` is at the top level.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the branch you want to publish (usually `main`) and the folder **`/ (root)`**. Save.
5. The site is served at `https://<user>.github.io/<repo>/`.

Paths are relative, so a project site in a subpath still finds `data/leaderboard.json`.

A custom domain is optional. After Pages is serving the site, set it under **Settings → Pages → Custom domain**, then add the DNS records GitHub shows you. Add a `CNAME` file only once you have that domain. This folder does not include one.

## Cloudflare Pages (free)

The free plan covers a site with no build.

**Direct upload.** In the Cloudflare dashboard, create a Pages project and upload this folder as-is. Do not run a build.

**Git.** Connect the repository and use:

- Framework preset: **None**
- Build command: empty
- Build output directory: the repository root (`.` or `/`, whichever the form accepts)

A custom domain is optional. Add it on the Pages project under **Custom domains**. DNS can stay on Cloudflare or point at the Pages hostname Cloudflare gives you.

## Tests

`tests/validate.test.cjs` checks the JSON schema helper and the shipped data file. It does not start a browser.

```sh
node tests/validate.test.cjs
```
