# Qrossword by QEC Labs

**A little quantum. Every day.**

[Play Qrossword](https://qrossword.qeclabs.com/) · [Give feedback](https://github.com/nithinitzme/Qrossword/issues/new?template=player_feedback.yml) · [Contribute](CONTRIBUTING.md)

Qrossword is a free, community-oriented daily crossword for quantum computing and quantum error correction. No account is required to play. The project is publicly developed here; licensing status is stated below.

## Four daily editions

| Edition | Focus |
| --- | --- |
| Quantum Mini | Introductory concepts |
| Quantum Explorer | Quantum science and engineering |
| Research Challenge | Advanced quantum and QEC terminology |
| Beyond the Abstract | A crossword based on an original research publication |

Beyond the Abstract begins December 14, 2026 (UTC). Each weekday has a recurring theme: architectures, codes, decoding, fault-tolerant computing, distributed computing, hardware and noise, and AI. We select both foundational papers and recent advances.

Play on mobile or desktop, track local progress, use hints when needed, and explore explanations and references after solving. The app supports installation and offline access after an initial online visit on supported browsers.

## Community and maintenance

We welcome scientifically accurate clue suggestions, corrections, paper nominations and reproducible bug reports. Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting. Please keep discussion respectful and avoid revealing answers publicly without a spoiler warning.

The project is in maintenance mode: the focus is reliable daily publication, scientific accuracy, vocabulary diversity, accessibility and bug fixes. Major game features are deferred pending player feedback.

## Run locally

Node.js 22; no npm dependencies. From a clone:

```sh
node scripts/app-icons.cjs icons
node scripts/papers.cjs paper-puzzles.json
python3 -m http.server 8000
```

Open http://localhost:8000. Run `node --test tests/*.test.cjs` for regression tests and `node scripts/editorial.cjs --check` for the vocabulary approval gate. Do not change historical or published puzzle grids or IDs. Daily publishing uses UTC and a 30-day regular puzzle buffer; paper editions target a 14-day reviewed buffer.

## Scientific editorial policy

All content must be original wording with appropriate scientific sources. See [editorial process](docs/editorial-process.md) and [delegated review](docs/delegated-review-2026-12-10.md). Vocabulary and paper approvals are tied to exact content digests. AI-assisted editorial review is explicitly recorded; it is not independent scientific peer review. Source coverage and difficulty calibration remain imperfect.

Thanks to [QEC arXiv](https://www.siddhant-singh.com/qecarxiv/) by Siddhant Singh as a literature-discovery resource. Scientific claims should be checked against original publications; no endorsement or affiliation is implied.

## Privacy and limitations

Progress stays in browser-local storage. No account, ad tracking or analytics backend is required by Qrossword. GitHub is a separate service and requires its own account for public issue submissions. Feedback issues are public: avoid private information, confidential research, or full puzzle solutions. The static puzzle files include future answers, so this is not a secure competitive platform. Offline reference links may require internet access. Grid format is crisscross; usability and scientific review continue to benefit from community input.

## Licensing

The software code is available under the [MIT License](LICENSE). See [license scope](LICENSE-SCOPE.md) for exclusions covering branding, third-party material and puzzle/editorial datasets. Qrossword is separate from proprietary QEC Labs research and technology.

## Maintainer references

- [Scientific audit](docs/scientific-audit-2026-12-10.md)
- [Mobile and learning release](docs/mobile-learning-release.md)
- [Daily publishing workflows](.github/workflows/qrossword.yml)
- [Technical development history](docs/development-history.md)

Built as a scientific community initiative by [QEC Labs](https://qeclabs.com/).

## Release quality checks
Pull requests run structural checks plus real Chromium smoke tests (test-only pinned Playwright driver). Browser tests cover the four modes, state restoration, navigation, pause/reset, solve/reveal flow, deep-link fallback, mobile overflow and offline reload. The deployed app still has no runtime dependencies. Screenshots are CI artifacts, not published to the website.
