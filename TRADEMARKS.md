# Trademarks and Character Canon Policy

The Vidoxlabs name and mark are trademarks of Vidoxlabs LLC. They are not covered by this repository's MIT license.

## 1. Carve-Out from Code License

While `@vidoxlabs/videsign` licenses its design system code, tokens, CSS, CLI, and
HTML/Astro/React component templates under the [MIT License](LICENSE), the following directories
and identities remain **excluded from the MIT grant** and reserved by Vidoxlabs LLC:

- **`brand/`**: Mark C vector masters, lockups, wordmarks, favicons, and `brand/MANIFEST.json`.
- **`brand/repo-banners/`**: Repository banner and social card exports (ADR-026).
- **`canon/vwxyz/`**: VWXYZ character canon palette, vocabulary, reviewer checklist, and chibi
  reference candidates (ADR-028).
- **3D persona figures**: every 3D model or render of a persona, and the character design described in
  `canon/avatar/README.md` (ADR-030). The format contract and its checker stay under the MIT License.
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
