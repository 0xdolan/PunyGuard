# Changelog

All notable changes to PunyGuard are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). See [docs/RELEASING.md](docs/RELEASING.md) for the release process.

## [Unreleased]

## [0.3.1] - 2026-12-16

### Changed

- The **Highlight finds on the page** switch is now in the popup too, so you can turn highlighting on or off without opening the settings. It is on by default

## [0.3.0] - 2026-12-16

### Added

- PunyGuard now highlights the internationalized domain names it finds on the page you are viewing, both links and names written in text. Turn it on or off with **Highlight finds on the page** in the settings
- A color picker for the highlight, with presets, a hex field, and a sample page in light and dark that shows the color before you apply it

### Changed

- A name in page text must end in a real top-level domain (from IANA's list, bundled with the extension) and be a hostname the browser accepts before it is reported
- Names inside a page's scripts are reported only when they are part of a URL; text that a script adds to the page is still checked
- A real internationalized ending such as `.ایران` or `.рф` no longer raises a domain's score by itself

### Fixed

- Sentences without a space after the full stop, in any script and direction, were counted as domains, and so were phonetic spellings such as `ˈoʊ.pən`, file names, and code
- Domain names in the text of long pages were missed after the first 250,000 characters of HTML

## [0.2.1] - 2026-10-24

### Added

- Privacy policy ([PRIVACY.md](PRIVACY.md)), store listing texts, and store screenshots for the Chrome Web Store, Edge Add-ons, addons.mozilla.org, and the Mac App Store

### Fixed

- A lookalike domain found both as a link and in page text was listed and counted twice
- `xn--` in domain names was drawn with a dash instead of two hyphens, because of a font ligature
- The inspector's non-ASCII and homoglyph counts for an `xn--` domain now describe its Unicode form, matching the verdict

### Removed

- The unused `scripting` and `activeTab` permissions; the extension now asks only for `storage`, `tabs`, and access to the sites you visit

## [0.2.0] - 2026-10-24

### Added

- Docs link in the popup footer and a Documentation button on the settings page, opening the PunyGuard guide

## [0.1.1] - 2026-10-24

### Added

- A tutorial guide in `docs/` covering ASCII, Unicode, encoding and decoding, escapes, invisible characters, normalization, confusables, bidirectional text, IDN and Punycode, homograph attacks, invisible code in source and config, and how PunyGuard's engine works, with a Unicode scanner, an invisible-text codec, and a pre-commit hook in `docs/examples/`

### Changed

- The logo on the site, favicon, and README is the transparent mark; no black-background logo is used anywhere

## [0.1.0] - 2026-10-24

### Added

- Theme button next to settings in the popup that cycles System, Light, and Dark

### Changed

- Site header, hero, and inspector use the black-background PNG logo

### Fixed

- Microsoft Edge download card shows the Edge logo instead of a generic globe
- Popup showed "No active page" and zero counts while the badge reported a risk, because per-tab results were lost when the MV3 background was unloaded; results now persist in session storage
- Iframe scans no longer overwrite the top page's result, and the load-complete scan no longer replaces the content script's fuller scan

### Security

- Updated build and test tooling (WXT 0.21, Vitest 4) to resolve dependency security alerts; the shipped extension code is unchanged by these updates

## [0.0.2] - 2026-10-24

First public release.

### Added

- MV3 extension for Chrome, Edge, Brave, Firefox (140+), and Safari (15.4+) from one WXT + React 19 codebase
- Local UTS #39-inspired homoglyph, mixed-script, invisible-character, and Punycode detection engine
- Popup (31rem × max 34rem), options page, analyzer tab, and toolbar badge (green / amber / red)
- Content-script page recon for links, scripts, iframes, and IDN mentions in page HTML
- Unicode inspector with per-character `U+`, name, block, script, and escapes
- Character table with a sort toggle and a multi-select filter on every column, plus a search box across all columns
- Character details in a side drawer (keyboard navigable, every value copyable) that leaves the table its full width
- Prominent IDN · Punycode card showing the Unicode and ASCII forms side by side, with non-ASCII characters and `xn--` labels highlighted
- "Get the extension" section on the site with a button for each browser
- Release packages for every browser: Chrome/Brave/Opera/Vivaldi and Edge zips, a Firefox `.xpi` (signed when Mozilla API keys are configured), AMO upload and sources zips, a Safari bundle and ready-to-open Xcode project, and `SHA256SUMS.txt`
- GitHub Pages site with the inspector (`apps/site/`)
- `pnpm safari:xcode` to wrap the Safari build in an Xcode project
- CI (format, version, lint, typecheck, tests, per-browser builds, AMO lint), tag-driven release drafts, and Pages deploys
- `pnpm version:bump` / `pnpm version:check` to keep the version identical across packages, manifest, UI, and changelog
- `pnpm verify` runs the full CI locally, and a `pre-push` hook blocks pushes when it fails
- Keypad brand mark

### Fixed

- Minified script text such as `t.substr(0,e)+"…"}function` is no longer reported as a hostname
- Lookalike domains inside JavaScript strings are extracted without surrounding quotes

[Unreleased]: https://github.com/0xdolan/PunyGuard/compare/v0.3.1...HEAD
[0.3.1]: https://github.com/0xdolan/PunyGuard/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/0xdolan/PunyGuard/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/0xdolan/PunyGuard/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/0xdolan/PunyGuard/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/0xdolan/PunyGuard/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/0xdolan/PunyGuard/compare/v0.0.2...v0.1.0
[0.0.2]: https://github.com/0xdolan/PunyGuard/releases/tag/v0.0.2
