# Chart Data License (CC BY-SA 4.0)

While the source code of **ArcSF** is licensed under the [MIT License](./LICENSE), the bundled chart metadata file [`public/data/charts.json`](./public/data/charts.json) is derived from community-maintained data on **Arcaea Fan Wiki (Miraheze)** and is therefore licensed separately under the **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** license.

- **License**: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **Original Source**: [Arcaea Fan Wiki (Miraheze)](https://arcaea.miraheze.org/)
  - `Data:Songlist.json` — https://arcaea.miraheze.org/wiki/Data:Songlist.json
  - `Data:ChartConstant.json` — https://arcaea.miraheze.org/wiki/Data:ChartConstant.json
  - `Data:NoteCounts.json` — https://arcaea.miraheze.org/wiki/Data:NoteCounts.json
  - `Data:Packlist.json` — https://arcaea.miraheze.org/wiki/Data:Packlist.json

## Modifications Made

`public/data/charts.json` is generated from the above wiki JSON pages by [`scripts/sync-charts.mjs`](./scripts/sync-charts.mjs) with the following transformations:

1. Merged song metadata, chart constants, note counts, and pack names into a flat array of chart entries.
2. Filtered out `PST` (`ratingClass = 0`) and `PRS` (`ratingClass = 1`) charts to retain only Global Ranking (`#200`) difficulties (`FTR`, `BYD`, `ETR`, `INS`).
3. Mapped charts with `ratingClass = 3` and `ratingClassAlias = 1` to the `INS` difficulty code.
4. Added normalized lowercase alphanumeric `id` keys for `st3` matching.
5. Omitted non-essential fields (such as chart/jacket designer credits, unlock metadata, and artwork references).

Any redistribution or adaptation of `public/data/charts.json` must retain attribution, indicate changes made, and be shared under CC BY-SA 4.0 (or a compatible ShareAlike license).
