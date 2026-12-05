# Security, privacy and AI scraping

> The site is public on purpose: no password for visitors. This page says what protects it, what it keeps about people, and what it asks AI companies. Checked 5 Dec 2026.

## 1. What's public and what isn't

| Part                                               | Who can use it                     | Protected by                                                                                                                 |
| -------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| The site (`/`, `/synth.html`, `/portfolio/`)       | Everyone                           | Static files; the headers in §2                                                                                              |
| `/api/content` GET, `/media/*`                     | Everyone (it's the site's content) | Read only                                                                                                                    |
| `/api/contact`, `/api/track`                       | This site's pages                  | Origin check, size caps, field rules, honeypot and minimum fill time (contact), Netlify rate limit (`netlify/lib/guard.mts`) |
| `/api/login`                                       | Vick                               | scrypt-hashed password in Blobs (or `ADMIN_PASSWORD` on Netlify), Netlify rate limit 10 a minute, a delay on wrong passwords |
| Everything else under `/api/` and `/admin` changes | Vick, signed in                    | A signed token that lasts 12 hours (`netlify/lib/cms.mts`)                                                                   |

Secrets never go in git. CI fails on secret-looking files and runs `npm audit`.

## 2. Headers on every page (`netlify.toml`)

| Header                                             | What it does                                                                                                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Content-Security-Policy`                          | Scripts only from this site and jsDelivr (three.js), plus the synth's three inline scripts by hash. No plugins, no other site can frame a page, forms post only here, `http:` loads are upgraded |
| `Strict-Transport-Security`                        | Browsers use HTTPS only, for a year                                                                                                                                                              |
| `X-Frame-Options: DENY`                            | Older browsers: no framing (stops click-jacking)                                                                                                                                                 |
| `X-Content-Type-Options`, `Referrer-Policy`        | No type guessing; other sites see only the domain a visitor came from                                                                                                                            |
| `Cross-Origin-Opener-Policy`, `Permissions-Policy` | Other windows can't reach this one; no camera, microphone, location, payment or USB                                                                                                              |
| `tdm-reservation: 1`                               | Reserves text and data mining rights ([W3C TDMRep](https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/))                                                                       |

Netlify doesn't add these headers to function responses ([Netlify docs](https://docs.netlify.com/manage/routing/headers/)), so the functions send `no-store` themselves.

**When you change an inline `<script>`** (only `synth.html` has them): run `npm run csp` and commit `netlify.toml`. CI fails until you do. Better still, put new code in a `.js` file.

**If the site is ever embedded** (Framer, Behance, a slide tool): add that site to `frame-ancestors` and drop `X-Frame-Options`, or the embed shows blank.

## 3. What the site keeps about people

- **Contact messages:** name, email, topic, message and time, in Blobs store `inbox`. No IP address. Read, reply to and delete them in /admin → ⋯ → Messages.
- **Visits:** anonymous counts only. These are pages shown, tapes opened, how many tapes were looked at, where clicks land (a 10 × 10 grid of the window), seconds per page, the referring site's domain and phone or not. No cookies, IP addresses or IDs that outlive the tab. Each finished day is rolled into one summary and the raw beacons are deleted. Anything older than 180 days is deleted. Browsers that send Global Privacy Control or Do Not Track aren't counted.
- **On the visitor's own device:** the last tape they looked at (resume, 30 days), and the Pause and B&W switches.

## 4. AI tools

robots.txt (written by `scripts/generate.mjs`) tells AI-training crawlers to stay out of the whole site. Search crawlers and assistants fetching a page for a person stay welcome, so the portfolio can still be found and recommended. `llms.txt` stays for those assistants.

| Name in robots.txt   | Company      | What blocking it does                                                                    | Source                                                                                         |
| -------------------- | ------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GPTBot`             | OpenAI       | Content isn't used to train its foundation models                                        | [OpenAI](https://developers.openai.com/api/docs/bots)                                          |
| `ClaudeBot`          | Anthropic    | Future content is left out of training data                                              | [Anthropic](https://support.claude.com/en/articles/8896518)                                    |
| `Google-Extended`    | Google       | A control token, not a crawler: Googlebot still indexes for Search                       | [Google](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) |
| `Applebot-Extended`  | Apple        | Content isn't used to train Apple's foundation models; Applebot still indexes for search | [Apple](https://support.apple.com/en-us/119829)                                                |
| `CCBot`              | Common Crawl | Leaves the open web dataset many AI models are trained on                                | [Common Crawl](https://commoncrawl.org/faq)                                                    |
| `meta-externalagent` | Meta         | Meta's crawler for AI training                                                           | [Meta](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers)                   |
| `Bytespider`         | ByteDance    | No official page; listed because it's widely reported as a training crawler              | none                                                                                           |

**What this can't do:** robots.txt is a request. The companies above say they honour it; others may not, and anyone can still copy a public page by hand. Assistants fetching a page because a person asked (ChatGPT-User, Claude-User) are allowed, and OpenAI says robots.txt may not apply to them anyway. A harder block (refusing those crawlers at Netlify's edge) is possible but uses Netlify credits on every request, so it isn't on.

All content is © Vickhal Roopram. No open-source licence covers it.
