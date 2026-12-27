# trading-card-sheet-pdf-ts

Pure TypeScript, browser-side 1:1 physical-millimeter custom trading card, K-Pop/anime photocard, and RPG hero card Print-and-Play PDF and 300 DPI +3 mm full-bleed PNG ZIP engine. Zero server uploads and zero external PDF dependencies (`fflate` only for ZIP packaging).

Live web app (free in the browser, no upload):
- English: https://almighty.you/image-to-trading-card (and https://almighty.you/trading-card-maker)
- Japanese: https://almighty.you/ja/image-to-trading-card
- Korean: https://almighty.you/ko/image-to-trading-card
- Traditional Chinese: https://almighty.you/zh-tw/image-to-trading-card
- Portuguese: https://almighty.you/pt/image-to-trading-card
- German: https://almighty.you/de/image-to-trading-card
- Spanish: https://almighty.you/es/image-to-trading-card
- French: https://almighty.you/fr/image-to-trading-card

## Supported physical card formats (exact mm specs)

| Format | Trim size | Bleed | Sheet packing (A4 / US Letter) |
| --- | --- | --- | --- |
| `poker` | 63.5 x 88.9 mm (2.5 x 3.5") | +3 mm | 9-up (3x3) |
| `photocard` | 55.0 x 85.0 mm | +3 mm | 9-up (3x3) |
| `mini` | 59.0 x 86.0 mm | +3 mm | 9-up (3x3) |
| `tarot` | 70.0 x 120.0 mm | +3 mm | 4-up (2x2) |

## What it generates

- **Exact 1:1 A4 or US Letter Print-and-Play PDF (`generateCardPdf`)**: Packs cards 9-up or 4-up at exact physical millimeters (`72 / 25.4` pt/mm) with hairline corner crop marks and a 50 mm print-scale verification ruler.
- **300 DPI trim & print-shop bleed ZIP (`buildCardZip`)**: Exports both trimmed PNGs and 300 DPI +3 mm full-bleed PNGs for MakePlayingCards, DriveThruCards, PixivFACTORY, and Snaps.
- **5 card frame themes (`renderCardCanvas`)**: `fantasy`, `arcane`, `photocard`, `cyber`, and `clean`.

## Quick start

```ts
import {
  CARD_SIZES,
  DEFAULT_CARD_CONFIG,
  computeCardSheetLayout,
  renderCardCanvas,
  generateCardPdf,
  buildCardZip,
} from "./src";

const layout = computeCardSheetLayout("poker", "a4");
const pdfBytes = await generateCardPdf(items, {
  ...DEFAULT_CARD_CONFIG,
  size: "poker",
  paper: "a4",
});
```

## License

MIT. Maintained by [Almighty](https://almighty.you).
