# Nourish

A local-first nutrition and fitness diary. Every feature is available without a login, subscription, or API key.

## Run

Use Node 22.18+ and npm. Run `npm install`, then `npm start` to build and serve the installable app at the printed localhost URL. For source development use `npm run dev` (no offline service worker). Vite preview is for local testing.

## Install on a phone

1. Run `npm run build` and upload the contents of `dist/` to the **root** of a static HTTPS site such as Netlify, Vercel, or Cloudflare Pages. For Git integrations set the build command to `npm run build` and the publish directory to `dist`. No server functions or secrets required.
2. On iOS Safari use Share → Add to Home Screen → Open as Web App → Add. On Android Chrome use ⋮ → Add to Home screen → Install. Launch from the icon once with internet access to populate the offline cache.
3. Open Goals → Calculate TDEE to customize the example defaults. Log food from Overview. Search locally as you type, or press Enter for branded food and barcode requests.

For a LAN layout check run `npm run preview -- --host` after building. Open the printed network URL on the same Wi-Fi. Service workers and camera scanning require HTTPS outside localhost. Close all app windows and reopen to activate a newly cached release.

## Data

IndexedDB stores the diary, recipes, goals, measurements, and photos in this browser profile and origin. No accounts, cloud synchronization, or telemetry. A home-screen installation may have separate storage. Export backups in Settings before clearing data or changing device, browser, origin or installation. Backups contain personal data and photos in plaintext. CSV includes readable columns and a lossless JSON data column used for restore. Use JSON for large photos. Import replaces the entire diary after validation and confirmation.

The bundled 7,793-food dataset is derived from [USDA FoodData Central SR Legacy](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip), April 2018, public domain. To regenerate, download that archive as usda.zip here and run `python3 seed.py`. Includes common staples, restaurant foods, portions and 15 nutritional values. Missing nutrient values are treated as zero. Quantities use the selected portion and are normalized to 100 g for database entries.

Online queries and UPC/EAN codes go directly to [Open Food Facts](https://world.openfoodfacts.org/data), © Open Food Facts contributors, [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Submit searches deliberately, up to ten per minute. Only products with calorie information are shown. The last 50 successful queries are cached locally for outages and offline reuse. Check packaging, especially for liquid serving units and incomplete labels. No proprietary MyFitnessPal data or API is used.

Calculations are estimates, not medical advice. The calculator uses [Mifflin–St Jeor](https://pubmed.ncbi.nlm.nih.gov/2305711/), activity multipliers and an approximate 7,700 kcal/kg adjustment. Workout estimates use fixed MET assumptions unless manually overridden. Review the exercise credit setting when goals already include activity. Fasting is a manual stopwatch, with history on completion. Steps are manually entered.

## Verification

- `npm run lint && npm test && npm run build`
- Start `npm run preview -- --port 4193`, then run `node tests/browser.js` with desktop Chrome installed. Set `LIVE=1` for optional live food lookups. Uses an isolated browser context.
