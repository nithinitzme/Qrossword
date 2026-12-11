# Qrossword by QEC Labs

**A little quantum. Every day.**

Daily quantum crosswords for newcomers, engineers and researchers. Three difficulty tracks, mobile play, hints, reveals, learning cards, archive, local progress and spoiler-free sharing. The original v2 application is preserved byte-for-byte. No backend, sign-in, ads or external JavaScript.

## Play
Open index.html locally (embedded original launch bank), or use a static server for the updated puzzles.json. Once Pages is enabled, the project URL is https://nithinitzme.github.io/Qrossword/ until the custom domain is connected.

## Deployment
1. In [Settings > Pages](https://github.com/nithinitzme/Qrossword/settings/pages), choose **GitHub Actions** as the source. In Settings > Actions > General, ensure Actions and repository-content writes are permitted.
2. Open [Actions](https://github.com/nithinitzme/Qrossword/actions), select Qrossword daily generation and Pages, and Run workflow on main. Check both jobs succeeded. A failed validation prevents deployment. GitHub scheduling is best effort; a second daily run is a retry and is idempotent.
3. Verify the domain in personal GitHub Pages settings using GitHub's TXT instructions. In the repository Pages settings, enter qrossword.qeclabs.com. At the DNS provider add CNAME **qrossword** pointing to **nithinitzme.github.io** (no URL or path). Do not modify the apex, MX or existing website records. Enable Enforce HTTPS when available. Test the final URL and add a link from qeclabs.com.
4. Enable Actions failure notifications in GitHub account settings and monitor the first few daily runs.

## Maintenance
- Node.js 22, no npm dependencies. Run `node scripts/generate.cjs --days 30` then `node --test tests/*.test.cjs`.
- UTC dates; daily runs at 00:17 and 12:37 UTC maintain a 30-date buffer, preserving published grids and rotating least-recently seen terms. Daily generation and Pages deployment share a workflow to avoid GITHUB_TOKEN recursive-trigger problems. Generation writes the updated JSON only after successful validation; commits only changed files.
- Vocabulary is in data/terms.json, grouped by easy/medium/hard. Add original scientifically accurate clues, optional hints, explanatory notes and reference links by PR. Avoid copying others' clues. PR checks are read-only. Structural validation does not establish scientific accuracy. New and legacy references need editorial review.
- social_post.json is a draft teaser only; no social account posting is enabled. No API keys required or stored.

## Limitations
Static site contains puzzle answers and future editions in JSON, though the UI hides future dates. No competitive prize leaderboard. Repetition is unavoidable with a finite vocabulary, and the advanced track has fewer words than the Mini. Local storage is device-specific. The crossword layout is criss-cross rather than a fully checked newspaper crossword. No live browser/DNS verification, analytics or social posting yet. Review and expand the vocabulary before broad promotion.

## Scientific review
See [the per-term audit](docs/scientific-audit-2026-12-10.md). All 166 terms have individually reviewed clues, explanations, hints and further-reading links. This model-assisted audit is not independent peer review. CI checks archive and fallback metadata against the vocabulary; individual source verification and human editorial approval remain outstanding.

## Editorial publication gate
See [the nine-check editorial process](docs/editorial-process.md). The pending review intentionally prevents production publication until a human explicitly approves the exact vocabulary and ledger digest. The approval is reusable for daily generation and invalidated by content changes.

The owner subsequently authorized delegated AI editorial review. This release records the actual reviewer type and retains the exact-content approval gate; it is not independently peer-reviewed. See [delegated review](docs/delegated-review-2026-12-10.md).

## Player experience
My progress records completions, unassisted best times, distinct encountered terms, longest daily streak and achievements using existing browser-local history. After completing an edition, a deterministic featured concept highlights one reviewed answer and its source, without spoilers before completion. Sharing supports the native share sheet where available, clipboard fallback, and a direct challenge link. The generator now tries a recent-word cooldown with a smaller oldest-first candidate pool, relaxing only when no valid grid can be found. Existing generated grids and editorial approval remain unchanged; cooldown applies when new dates are generated. No new analytics or account data is collected.

## Installable app and illustrated learning
See [mobile and learning release](docs/mobile-learning-release.md). Production Pages generates the PNG app icons during staging. Local testing: run `node scripts/app-icons.cjs icons` and serve the directory over localhost. The service worker uses a scope-specific cache and network-first fetches; an initial online load is needed. Offline reference links may not work. Diagrams are shown after solving. New vocabulary enters on future generation, not by changing existing puzzles.

## Beyond the Abstract — daily paper mode
The fourth track rotates seven themes Monday–Sunday (UTC). `data/papers.json` holds approved editions and separate unapproved candidates; `data/paper-approval.json` binds editorial review to exact bytes. `node scripts/papers.cjs paper-puzzles.json` generates deterministic 12–15 clue grids; CI validates paper metadata, calendar and grids. Candidates never enter playable editions. See [QEC arXiv](https://www.siddhant-singh.com/qecarxiv/) by Siddhant Singh for discovery; use original papers for evidence. Do not imply that QEC arXiv endorses Qrossword. The schedule starts December 14, 2026. Seven launch-week papers are reviewed; later candidates need full-text review. New approved editions must preserve prior entries and use the same layout implementation to avoid invalidating player progress. Public static data exposes future solutions; UI gates by UTC date, not secure competition. No accounts, tracking or external data requests are introduced. Maintain a 14-day buffer as an editorial target, not a guarantee.

## Diversity and gameplay update
Expanded general vocabulary with additional mathematical, neutral-atom, coding and decoding terminology. References distinguish concept-matched and background support. The daily generator targets a longer recent-use cooldown and runs more layout attempts, while the paper generator retains its original deterministic layout defaults. A one-time revision refreshes only unreleased regular daily grids starting no earlier than Dec 14 UTC and at least two days beyond execution date; published IDs and grids remain unchanged. Auto-advance can be disabled, Enter/Shift+Enter navigate clues, and clue fill indicators do not disclose correctness. Real-device testing remains necessary.

## Grid optimization v4
The daily generator adds a deterministic bounded beam search for the selected reviewed words. For unreleased daily puzzles, a one-time second-stage pass swaps words across editions of the same difficulty only when both grids retain or improve crossing density and the combined quality improves. It preserves per-level word frequencies, every puzzle ID, published grids, and paper layouts; new swaps cannot introduce a repeat within three days for the exchanged word outside the pair. CI emits a CROSSING_REPORT with pre/post density, crossings, grid area and weakly crossed words. This remains a crisscross format; 35% is a target rather than a guarantee. Existing player progress is protected by a two-day UTC guard. No new vocabulary or scientific claims are added.
