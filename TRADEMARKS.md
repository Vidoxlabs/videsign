# Trademarks and Character Canon Policy (Draft)

> Status: **Draft pending CEO approval.** This policy outlines the planned boundary between
> future open-source code/tokens and Vidoxlabs brand and character assets. It does not amend
> the current [LICENSE](LICENSE).

## 1. Carve-Out from Code License

If and when `@vidoxlabs/videsign` transitions its design system code, tokens, CSS, CLI, and
HTML/Astro/React component templates to the MIT License, the following directories and
identities remain **excluded from the MIT grant** and reserved by Vidoxlabs LLC:

- **`brand/`**: Mark C vector masters, lockups, wordmarks, favicons, and `brand/MANIFEST.json`.
- **`brand/repo-banners/`**: Repository banner and social card exports (ADR-026).
- **`canon/vwxyz/`**: VWXYZ character canon palette, vocabulary, reviewer checklist, and chibi
  reference candidates (ADR-028).
- **Product and brand names**: `Vidoxlabs`, `Nocturne Museum`, `Violet`, `Wisteria`, `Xylia`,
  `Yarrow`, and `Zinnia` when used as brand identifiers or persona identities.

## 2. Permitted Referential Use

- Downstream repositories consuming `@vidoxlabs/videsign` may use semantic token names and
  neutral component markup (`data-palette="violet|wisteria|xylia|yarrow|zinnia"`).
- Forks or third-party design systems must replace Vidoxlabs logos, wordmarks, and VWXYZ
  character art with their own brand assets and avoid implying official endorsement.

## 3. Requests

For permission to display Vidoxlabs brand assets outside authorized Vidoxlabs repositories,
contact Vidoxlabs LLC prior to publication.
