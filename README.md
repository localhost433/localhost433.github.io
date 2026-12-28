# Robin's Personal Site

I share my thoughts and projects (and other stuff I find interesting) on my personal website. Here's the source code for it.

## Features

- **Blog**: I post about school and life and whatever random ideas I have, plus stuff like that.
- **Projects**: Personal projects and experiments I've made.
- **Comments**: People can leave comments on blog posts, with author names and timestamps.
- **Dark Mode**: Toggle light and dark themes.
- **Math Support**: Render mathematical expressions using MathJax.
- **Markdown Parsing**: The site dynamically renders blog posts (written in Markdown).
- **Notes**: Course notes rendered from Markdown (with front-matter), with MathJax support and an auto-generated table of contents.
- **Pagination & Filtering**: Browse posts by tag or search, with pagination.

## Tech Stack

- **Frontend**: HTML, CSS, JavaScript (Vanilla)
- **Client-side Libraries**:
  - [js-yaml](https://github.com/nodeca/js-yaml) — parse front-matter in notes  
  - [DOMPurify](https://github.com/cure53/DOMPurify) — sanitize rendered HTML  
  - [MathJax](https://www.mathjax.org/) — render LaTeX/math expressions  
  - [Marked.js](https://github.com/markedjs/marked) — Markdown -> HTML parsing  

- **Server-side Libraries** (As Vercel Serverless Functions):
  - [node-fetch](https://github.com/node-fetch/node-fetch) — HTTP client  
  - [sanitize-html](https://github.com/apostrophecms/sanitize-html) — clean user input  
  - [@upstash/redis](https://github.com/upstash/upstash-redis) — KV caching  
  - [pg](https://github.com/brianc/node-postgres) — Neon Serverless Postgres driver
- **Backend**: Node.js (serverless via Vercel)
  - Comments: Neon Postgres stores them and Upstash Redis caches them

## Deployment

I use [Vercel](https://vercel.com/) for deployment, and the site builds automatically whenever GitHub is updated.

### Comment abuse controls

The comments endpoint sanitizes the input and limits how big requests and fields can be, and it rate-limits
posts per IP and post slug through Upstash Redis, rejects duplicate comments during a
short cooldown window, and uses a hidden honeypot field. Turnstile is optional, and
only requested for suspicious submissions or bursts of activity.

To enable the optional challenge in production:

1. Set `TURNSTILE_SECRET_KEY` and `TURNSTILE_SITE_KEY` as Vercel environment variables.
2. The public site key goes in the `data-site-key` attribute of `#comment-turnstile` in `post.html`.

The GitHub language proxy only works for repositories that are featured on the Projects
page and caches successful responses.

## Terms / AI Usage

Using this content to train machine learning or AI models is expressly prohibited without prior written consent. See `TERMS.md` for full details.

## Contact

Feel free to reach out via:

- **Email**: robinchen@nyu.edu
- **Github**: [localhost433](https://github.com/localhost433)
