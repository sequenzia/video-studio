# Video Studio documentation

[Read the documentation](https://sequenzia.github.io/video-studio/) or jump to [installation](https://sequenzia.github.io/video-studio/installation/) and [your first video](https://sequenzia.github.io/video-studio/first-video/).

## Run the site

The [Astro Starlight](https://starlight.astro.build/) site uses Node.js 22.23.4 or newer and npm. Run these commands from the repository root. The docs use the plugin’s metadata, preset definitions, and example artwork directly from this checkout. You can build them without installing the video runtime.

```sh
cd docs
npm ci
npm run dev
```

Open the local URL printed by Astro. For a production preview with [Pagefind search](https://starlight.astro.build/guides/site-search/), run the following in `docs/`.

```sh
npm run check
npm run build
npm run preview
```

## Publish to GitHub Pages

The [Pages workflow](../.github/workflows/docs.yml) checks and publishes `docs/dist/` when the documentation or its inputs change on `main`. You can also run it manually from GitHub Actions on `main`.

Local development uses `/`. To test the production path and sitemap locally, set `DOCS_SITE` to `https://sequenzia.github.io/video-studio/` for both the build and preview commands. Use relative links between pages so they work in both locations.

## Edit a page

Edit Markdown or MDX in `src/content/docs/`. For a new page, add its slug to a sidebar group in `astro.config.mjs` and choose an icon in `src/components/Sidebar.astro`. The overview uses `Hero.astro` and `Overview.astro`. Shared styles live in `src/styles/studio.css`.

The cover uses the PULSE render from the [promo cover generator](../examples/video-studio-promo-kokoro/cover.py). The first-video contact sheet comes from the [editorial smoke test](../plugins/video-studio/tests/smoke.mjs). Both are stored in `src/assets/` so the site builds from a clean checkout.

The build refreshes Astro’s content cache to keep the stylesheet references in Markdown and MDX in sync. The npm override for SVGO 4.1.0 pins its CSS parser to the patched `css-what` 8.1.0 release. Recheck the override when updating Astro.
