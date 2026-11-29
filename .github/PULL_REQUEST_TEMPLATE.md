## What and why

<!-- One or two lines: what changed and why. Link the issue if there is one. -->

## Checks

CI runs all of these on every pull request. Tick the ones you ran locally.

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test` (and `TZ=America/New_York npm test` if you touched dates)
- [ ] `npm run build`, then looked at the output in `out/`

## Static-site rules

- [ ] No API routes, server actions or `"use server"`
- [ ] Colours use the semantic tokens, spacing stays on the scale, icons are inline SVG
- [ ] New interactive elements are at least 44×44px and keep a visible focus state

## Preview

<!-- Cloudflare posts a preview link on this pull request. Note the pages you checked, in light and dark, at phone and desktop width. Add screenshots for visual changes. -->

| Page | Light | Dark | Phone | Desktop |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |

## Notes

<!-- Anything that affects deploys, headers, caching or content: new env vars, `public/_headers` changes, new Substack or MDX content. -->
