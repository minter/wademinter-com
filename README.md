# wademinter.com

Personal website for H. Wade Minter. Built with [Astro](https://astro.build/) and [Tailwind CSS](https://tailwindcss.com/), deployed to GitHub Pages.

## Project Structure

```
/
├── public/
│   ├── images/              # Static images (site, blog, gallery)
│   ├── CNAME                # GitHub Pages custom domain
│   ├── favicon.svg          # SVG favicon (WM initials)
│   └── robots.txt           # Search engine directives
├── src/
│   ├── components/          # Reusable Astro components
│   │   ├── Header.astro     # Site header, nav, dark mode toggle
│   │   ├── Footer.astro     # Site footer + social links
│   │   ├── Hero.astro       # Hero banner with image overlay
│   │   ├── ProjectCard.astro # Image-overlay card for homepage
│   │   └── Socials.astro    # Social media icon links
│   ├── content/
│   │   ├── blog/            # Blog posts (Markdown)
│   │   └── projects/        # Project pages (Markdown)
│   ├── layouts/
│   │   ├── BaseLayout.astro # Root HTML layout (head, SEO, analytics, dark mode)
│   │   ├── PageLayout.astro # Static pages (hero + prose content)
│   │   └── ProjectLayout.astro # Project pages (hero + prose content)
│   ├── pages/               # Route pages (each file = a URL)
│   ├── styles/
│   │   └── global.css       # Tailwind imports, theme colors, prose styles, dark mode
│   └── content.config.ts    # Content collection schemas
├── scripts/                 # ATProto publishing scripts
│   ├── create-publication.ts # One-time: register blog on ATProto
│   └── sync-to-atproto.ts  # Sync blog posts to ATProto (runs in CI)
├── functions/               # DigitalOcean serverless functions
│   ├── packages/site/contact/ # Contact form handler (Mailgun)
│   ├── project.yml          # DO Functions config
│   └── README.md            # Function deployment instructions
├── astro.config.mjs         # Astro + Tailwind + sitemap config
├── .npmrc                   # npm config (legacy-peer-deps)
└── .github/workflows/
    ├── deploy.yml           # Build + deploy to GitHub Pages on push to main
    ├── verify.yml           # Build check on pull requests
    ├── lighthouse.yml       # Lighthouse audit on pull requests
    └── link-checker.yml     # Weekly broken link check
```

## Development

```sh
npm install        # Install dependencies
npm run dev        # Start dev server at localhost:4321
npm run build      # Build production site to ./dist/
npm run preview    # Preview production build locally
npm test           # Run the tests
npm run check      # Check types
```

## Adding Content

### Blog Posts

Create a Markdown file in `src/content/blog/`:

```markdown
---
title: 'Your Post Title'
date: 2026-04-05
description: A short summary for previews and SEO.
featured_image: '/images/blog/your-image.jpg'
bskyPostUri: 'at://did:plc:your-did/app.bsky.feed.post/abc123def'  # optional
atprotoRkey: '3abc123xyz789'                                        # optional
---

Your content here.
```

The post will automatically appear on the `/blog/` index page, sorted by date (newest first). The URL will be `/blog/<filename>/` (e.g., `src/content/blog/my-new-post.md` becomes `/blog/my-new-post/`).

**Full workflow for a new blog post:**

1. Create the markdown file with `title`, `date`, `description`, `featured_image`
2. Push to main — site builds, deploys, and syncs the post to ATProto automatically
3. Share the post on Bluesky
4. Get the `bskyPostUri`: copy the post URL from Bluesky (e.g., `https://bsky.app/profile/wademinter.com/post/abc123def`), then convert to AT-URI:
   ```sh
   # Replace abc123def with the post ID from the Bluesky URL
   echo "at://did:plc:c7vyv3rfip6mejhnzairvkd3/app.bsky.feed.post/abc123def"
   ```
5. Get the `atprotoRkey`: list your published documents on ATProto:
   ```sh
   curl -s "https://bsky.social/xrpc/com.atproto.repo.listRecords?repo=did:plc:c7vyv3rfip6mejhnzairvkd3&collection=site.standard.document&limit=100" | jq '.records[] | {path: .value.path, rkey: (.uri | split("/") | last)}'
   ```
   Or check the deploy workflow's "Sync posts to ATProto" step logs — the rkey is printed after each sync.
6. Add both values to the post's frontmatter and push again — comments and verification are now live

### Playlist Blog Posts

Monthly "For the Girls" playlist posts can be generated from Apple Music playlist exports.

Export the playlist from Music.app:

1. Select the playlist in Music.
2. Choose **File > Library > Export Playlist...**.
3. Save it as a text file named like `For The Girls - March 2026.txt`.

Then run:

```sh
bin/playlist-post "For The Girls - March 2026.txt"
```

The generator:

- parses the UTF-16 Apple Music text export
- dates the post on the 15th of the playlist month
- creates `src/content/blog/YYYY-MM-15-for-the-girls-month-yyyy.md`
- pulls the playlist cover image from Apple Music and saves a compressed JPEG under `public/images/blog/playlists/`
- enriches each track with Apple Music album-art thumbnails
- uses OpenAI to generate concise factual song notes
- renders the track list as stable HTML so artwork, numbers, and notes stay aligned

Useful options:

```sh
bin/playlist-post "For The Girls - March 2026.txt" --dry-run
bin/playlist-post "For The Girls - March 2026.txt" --force
bin/playlist-post "For The Girls - March 2026.txt" --no-ai
bin/playlist-post "For The Girls - March 2026.txt" --no-music-cover
bin/playlist-post "For The Girls - March 2026.txt" --no-song-artwork
bin/playlist-post "For The Girls - March 2026.txt" --cover-image ~/Desktop/manual-cover.jpg
```

To reprocess a folder of Apple Music exports and overwrite the generated posts:

```sh
for file in ~/Desktop/FTG/*.txt; do
  echo "Processing $file"
  bin/playlist-post "$file" --force
done
```

Required local environment:

```sh
OPENAI_API_KEY="..."
APPLE_TEAM_ID="..."
APPLE_MUSIC_KEY_ID="..."
APPLE_MUSIC_PRIVATE_KEY_PATH="$HOME/.keys/apple/AuthKey_XXXXXXXXXX.p8"
APPLE_MUSIC_STOREFRONT="us"
APPLE_MUSIC_USER_TOKEN="..."
```

Apple Music helper commands:

```sh
npm run apple-music:test        # verify developer token, catalog search, and library access
npm run apple-music:user-token  # local MusicKit page to obtain APPLE_MUSIC_USER_TOKEN
```

The source export files are temporary inputs and do not need to be committed.

### Project Pages

Project pages require two files:

**1. Content file** -- create a Markdown file in `src/content/projects/`:

```markdown
---
title: 'Project Name'
subtitle: 'A short tagline'
date: 2026-04-05
description: Description shown on the homepage card.
featured_image: '/images/site/your-image.jpg'
image_position: center  # optional: top, center, bottom, or any CSS object-position
permalink: '/my-project'
sort_order: 5
---

Your content here.
```

- `sort_order` controls the display order on the homepage (lower numbers appear first).
- `permalink` defines the URL path for the project page.
- `featured_image` is used for both the homepage card and the hero banner.
- `image_position` adjusts how the hero image is cropped (default: `center`).

**2. Route page** -- create a matching `.astro` file in `src/pages/`:

```astro
---
import ProjectLayout from '../layouts/ProjectLayout.astro'
import { getCollection, render } from 'astro:content'

const projects = await getCollection('projects')
const project = projects.find(p => p.data.permalink === '/my-project')!
const { Content } = await render(project)
---

<ProjectLayout {...project.data}>
  <Content />
</ProjectLayout>
```

The filename determines the URL (e.g., `src/pages/my-project.astro` serves at `/my-project`).

### Static Pages

For simple pages (like About or Contact), create an `.astro` file in `src/pages/` using `PageLayout`:

```astro
---
import PageLayout from '../layouts/PageLayout.astro'
---

<PageLayout
  title="Page Title"
  subtitle="Optional subtitle"
  description="SEO description."
  featured_image="/images/site/hero-image.jpg"
>
  <h2>Your content here</h2>
  <p>HTML content goes in the slot.</p>
</PageLayout>
```

### Radio DX Logs

- `src/data/dx-log.json`: Philco 46-1226 receptions, displayed at `/radio#station-log`.
- `src/data/tecsun-dx-log.json`: Tecsun PL-330 broadcast receptions, displayed at `/radio/tecsun#station-log`.
- `src/data/tecsun-amateur-log.json`: identified amateur-radio receptions, displayed at `/radio/tecsun#amateur-log`.
- `src/data/tecsun-utility-log.json`: identified utility receptions, displayed at `/radio/tecsun#utility-log`.

Both broadcast files use the same entry shape and the shared `DxLog.astro` component. Store frequencies in kHz, using `AM` for mediumwave, `SW` for shortwave, `LW` for longwave, and `FM` for FM. Use the actual first-heard date for each receiver (YYYY-MM-DD) and record how the reception was identified in `identified_by`. Keep that to one short phrase a casual visitor would enjoy, such as "Matched to the live stream" or "Station ID during Cleveland baseball"; signal readings, antennas and approximate times belong in the listening workbook. Record distances in miles from Wake Forest to the station or transmitter location. The `wikipedia` link is optional.

A station can appear in both files when it was actually heard on both radios. Do not duplicate entries just because a receiver could theoretically receive them. Distance records are calculated separately for each receiver and each band (LW and FM cards appear when there are entries for those bands).

The Tecsun public log includes high-confidence identifications from the listening workbook, dated in UTC; tentative/unidentified observations remain in the workbook. Amateur and utility logs share `OtherReceptionLog.astro` and record `frequency_khz`, `mode`, `call_sign`, `city`, `miles`, `first_heard`, and `identified_by`, with optional name, UTC time, signal/SNR and antenna. They do not contribute to the broadcast record cards.

Give each frequency its own entry, even when the station is already logged elsewhere on the dial. The page counts distinct stations and distinct frequencies separately, and adds an "Also heard on" line to each entry whose station has other frequencies in the same log. Entries are matched by `call_sign`, ignoring a transmitter number such as the `-2` in `WWCR-2`, so spell a station's call sign the same way every time.

Run `npm test` to check the contact functions and the shared count, cross-reference, record and frequency calculations.

### Images

Place image files in `public/images/` and reference them with absolute paths starting with `/images/`. Subdirectories are fine (e.g., `/images/blog/`, `/images/site/canes-gallery/`).

Resize photos to about 1600px on the longest side before adding them; files in `public/` are served exactly as they are. Images load lazily by default (`src/middleware.ts`) unless the markup sets `loading`.

**Hero images**: The hero banner displays as a full-width strip roughly **1600x400px** (4:1 aspect ratio). Landscape-oriented images work best. To avoid important content being cropped, either:
- Crop source images to approximately 1600x400 (or any 4:1 ratio) with the subject centered.
- Use the `image_position` frontmatter field (for projects) or `imagePosition` prop (for pages) to adjust alignment. Values: `top`, `center` (default), `bottom`, or any CSS `object-position` value like `center 30%`.

### Photo Galleries

Use a `<div class="gallery">` in Markdown content to create a responsive grid with lightbox:

```markdown
<div class="gallery">

![Alt text](/images/site/gallery/photo1.jpg)

![Alt text](/images/site/gallery/photo2.jpg)

![Alt text](/images/site/gallery/photo3.jpg)

</div>
```

The gallery displays as 3 columns on desktop, 2 on tablet, and 1 on mobile. Clicking an image opens a full-screen lightbox.

### Bluesky Comments

Blog posts can display Bluesky replies as comments. To enable:

1. Publish your blog post and share it on Bluesky
2. Get the AT-URI of your Bluesky post (click `...` > "Copy post link", then convert to AT-URI format: `at://did:plc:YOUR_DID/app.bsky.feed.post/POST_ID`)
3. Add it to your post's frontmatter:

```yaml
---
title: 'My Post'
date: 2026-04-05
description: ...
featured_image: ...
bskyPostUri: 'at://did:plc:your-did/app.bsky.feed.post/abc123def'
---
```

4. Rebuild the site -- replies to that Bluesky post will appear as comments

Find your DID at [bsky.app/settings](https://bsky.app/settings).

## Configuration

### Site Settings

- **Site URL**: Set in `astro.config.mjs` (`site` property)
- **Navigation menu**: Edit the `menuItems` array in `src/components/Header.astro`
- **Social links**: Edit the `socials` array in `src/components/Socials.astro`
- **Footer tagline**: Edit directly in `src/components/Footer.astro`
- **Analytics**: Google Analytics (GA4) is configured in `src/layouts/BaseLayout.astro`

### Contact Form

The contact form submits to a DigitalOcean serverless function that sends email via Mailgun. See `functions/README.md` for deployment and configuration details.

### Dark Mode

Dark mode is toggled via the sun/moon icon in the header. It respects the visitor's system preference on first visit and persists their choice in `localStorage`. The theme is applied before render to prevent flash of wrong theme, and re-applied on view transitions.

Dark mode colors are defined alongside light mode in `src/styles/global.css` and component-level Tailwind `dark:` variants.

### Theming

Colors, fonts, and prose typography are defined in `src/styles/global.css`. The site uses the Muli font from Google Fonts and Tailwind CSS for utility classes. Theme colors are registered as CSS custom properties under `@theme` so they can be referenced in Tailwind classes (e.g., `text-[var(--color-accent)]`).

### SEO

Meta tags are managed by the `astro-seo` package via a single `<SEO />` component in `BaseLayout.astro`. Open Graph, Twitter Cards, canonical URLs, and a default social sharing image (`/images/social.jpg`) are handled automatically based on page props.

### ATProto / standard.site Publishing

Blog posts are automatically synced to the ATProto network after deployment, making them readable on [Leaflet](https://leaflet.pub/), [WhiteWind](https://whitewind.pages.dev/), and other ATProto readers. A verification endpoint at `/.well-known/site.standard.publication` proves content ownership.

**Manual sync** (if needed):
```sh
ATPROTO_APP_PASSWORD="your-password" npx tsx scripts/sync-to-atproto.ts
```

The sync script is idempotent — it updates existing posts and only creates new records for new posts.

**One-time setup** (already done):
- `scripts/create-publication.ts` — registers the blog as an ATProto publication
- `src/pages/.well-known/site.standard.publication.ts` — verification endpoint

## Deployment

The site deploys automatically to GitHub Pages when changes are pushed to `main`. The workflow is defined in `.github/workflows/deploy.yml` and includes three jobs:
1. **Build** — builds the Astro site
2. **Deploy** — deploys to GitHub Pages
3. **Sync ATProto** — syncs blog posts to the ATProto network (requires `ATPROTO_APP_PASSWORD` secret)

Pull requests run:
- **Tests, type check and build** (`verify.yml`)
- **Lighthouse audit** (`lighthouse.yml`) — errors if accessibility or SEO scores drop below 0.9

A weekly **link checker** (`link-checker.yml`) scans for broken links every Monday and fails when it finds one.

**Dependabot** checks for npm dependency updates weekly.

### Required Secrets

| Secret | Where | Purpose |
|--------|-------|---------|
| `ATPROTO_APP_PASSWORD` | GitHub Actions | ATProto post sync after deploy |
| `MAILGUN_API_KEY` | DO Functions `.env` | Contact form email delivery |
| `TURNSTILE_SECRET_KEY` | DO Functions `.env` | Spam check for the wademinter.com form |
| `TURNSTILE_SECRET_KEY_WATCHPARTY` | DO Functions `.env` | Spam check for the watchparty.app form |
