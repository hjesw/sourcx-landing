# SourcX landing page

Next.js + React landing page for **SourcX** (Sourcx.ai): the one-stop, AI-powered platform for discovering and selecting
the best service providers across marketing, IT, software development, HR and more.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export to ./out
npm start        # serve ./out locally
```

## What's inside

| Area | Where |
| --- | --- |
| Intro: black screen, logo in the centre, dot-field reveal | `src/components/IntroReveal.tsx` |
| Hero (what SourcX is, rotating service categories, aurora background) | `src/components/Landing.tsx` |
| Opening: black screen, logo enlarges, splits into jigsaw blocks, the puzzle breaks toward the camera | `src/components/IntroReveal.tsx` |
| Why SourcX: comparison table (generic categories, no competitor names) | `src/components/WhyBetter.tsx` |
| Categories: matte rise cards | `src/components/MatteRise.tsx` |
| How it works: interactive 3D typography globe | `src/components/TypoGlobe.tsx` |
| Scroll story (reel 2): top-down road, camera follows the AI agent bubble across the bridge, bubble pops on the business, camera tilts into 3D as a glass tower rises with sales numbers | `src/components/GrowthStory.tsx` |
| Feature showcase: pinned section, five cards revolve on a circular 3D path, the AI agent points at the front card, click it for details | `src/components/FeatureShowcase.tsx` |
| 3D flip-in and pointer tilt on cards, hero depth on scroll | `src/components/Tilt3D.tsx` |
| Log in / create account (placed right after the story) | `AuthSection` in `src/components/Landing.tsx` |
| Line icons (no emoji) | `src/components/Icons.tsx` |
| Top bar: hamburger (top-left), notifications + profile (top-right) | `src/components/Chrome.tsx` |
| Left sidebar: Home, About, How it works, Who you reach, Features, Contact, Settings | `src/components/Chrome.tsx` |
| Settings: account, theme, language, notifications, text size, smooth scroll, reduce motion, privacy, reset | `src/components/SettingsPanel.tsx` |
| About: shuffle → spread 3D horizontal feature cards guided by an AI agent pointer, select a card for "what it does / how to use it" | `src/components/AboutPanel.tsx`, `src/components/FeatureDeck.tsx` |
| Feature copy (edit text here) | `src/lib/features.ts` |
| UI translations (English, Hindi, Spanish) | `src/lib/i18n.ts` |
| Smooth scroll (Lenis) + saved settings | `src/components/Providers.tsx` |
| Brand colours and all styles | `src/app/globals.css` |
| Official logo | `src/assets/sourcx-logo.png` (from `public/sourcx-logo-original.jpg`), `src/components/Logo.tsx` |

### React Bits

Animations and effects come from [React Bits](https://github.com/DavidHDev/react-bits) (TypeScript, plain-CSS variants),
copied into `src/components/reactbits/`: Aurora, RotatingText, BlurText, ShinyText, ScrollReveal,
SpotlightCard, Magnet, CountUp, AnimatedContent. Their licence is in
`src/components/reactbits/LICENSE-react-bits.md` (MIT + Commons Clause: fine to use inside a website, not to resell the components).

## Built for heavy traffic

- `output: 'export'`: the whole site is pre-rendered to static HTML/CSS/JS. There is no server to overload, so it
  can be served from a CDN edge (Vercel, Cloudflare Pages, Netlify, S3 + CloudFront) and scales with the CDN.
- Hashed assets under `/_next/static` are cached for a year (`vercel.json`, `public/_headers`).
- The WebGL aurora is code-split and loaded after first paint; it pauses when "Reduce motion" is on.
- Fonts are self-hosted by `next/font` (no third-party font request at runtime).
- Respects `prefers-reduced-motion`, keyboard navigation (arrow keys in the card deck, Esc closes panels).

### Deploy

- **Vercel:** import the repo, framework "Next.js", no settings needed.
- **Cloudflare Pages / Netlify:** build command `npm run build`, output directory `out`.

## To wire up later

- Log in / create account (`AuthSection` in `Landing.tsx`) is front-end only: connect it to the SourcX auth API. Passwords are never stored.
- Profile and notifications are stored in the browser until there is an account backend.
- Story figures (revenue growth, deals closed, etc.) are illustrative and labelled as such on the page.
