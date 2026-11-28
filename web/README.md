# Attention is all They need — web

Attention is a static Svelte site. Use Vite for development and local preview, and serve the production `dist/` directory on a static host. No backend is required.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## Deploy to the TUM homepage

From `web/`, with Bash, Node/npm, `rsync`, and SSH access to `wilk@lxhalle.in.tum.de`:

```sh
npm ci
npm run deploy -- --dry-run  # Preview changes over SSH without uploading
npm run deploy               # Build and publish
```

The command builds for `/~wilk/hack26/` and syncs only the build output to `wilk@lxhalle.in.tum.de:/u/halle/wilk/home_page/html-data/hack26/`. It leaves local `dist/` and unrelated remote files alone. The parent `html-data/` must already be set up; see [TUM’s homepage guide](https://wiki.ito.cit.tum.de/bin/view/CIT/ITO/Docs/Guides/Helpdesk/EigeneHomepage/).

The public site is `https://home.cit.tum.de/~wilk/hack26/`. The build includes directory indexes for the docs, install page, and each donation route, so direct URLs such as `/~wilk/hack26/docs/`, `/~wilk/hack26/install/`, and `/~wilk/hack26/donate/nabu/?amount=12.50` work on a static host without server rewrites.

## Homepage link preview

The production build adds Open Graph metadata to the homepage only. It publishes [the project thumbnail](../docs/devpost-thumbnail.png) as `share-preview.png` and uses the public `homepage` from [the plugin manifest](../plugins/attention/.claude-plugin/plugin.json) for absolute preview URLs. If the public site moves, update that URL and the deployment settings together.

## Claude Code installation

**Install** (`/install/`) offers a copyable setup prompt and exact terminal commands for `attention@attention-is-all-they-need`. Both use the marketplace on the default branch of `kliwniloc/hack26`. **Docs** (`/docs/`) covers `/attention:setup`, token counting, donations, all plugin commands, and removal.

If the marketplace source changes, update the prompt and terminal instructions in `src/InstallPage.svelte` together.

## Charity catalog API

**`GET /data/charities.json`** returns the full public catalog as `application/json`. It requires no authentication and accepts no query parameters. Filter the returned data client-side. When deployed, the endpoint is **`https://home.cit.tum.de/~wilk/hack26/data/charities.json`**. With `npm run dev`, use `http://localhost:5173/data/charities.json`.

For example, Claude Code can use its shell tool to look up a charity by its stable ID:

```sh
curl -fsS -H 'Cache-Control: no-cache' \
  'https://home.cit.tum.de/~wilk/hack26/data/charities.json' |
  jq --arg id nabu '.charities[] | select(.id == $id)'
```

The response has three top-level fields:

| Field | Meaning |
| --- | --- |
| `schemaVersion` | Currently `1`. Consumers should reject unfamiliar versions. |
| `causes` | Object mapping cause IDs (e.g. `nature`) to display labels. |
| `charities` | Array of records with `id`, `name`, `cause`, `description`, `about`, `website`, and `donation`. |

Each `donation` contains `recipient`, `iban` (a German IBAN without spaces), `bic`, `bank`, `reference` (unstructured transfer reference), and `source` (the charity’s official bank-details page). API consumers should fetch the latest catalog before using transfer details. Handle a missing ID or failed response without suggesting a transfer. Attention v0.3.0 ships its own bundled catalog and doesn’t fetch this endpoint. To send users to review a transfer instead of showing the account in the terminal, open `donate/<id>/` relative to the site root (see below).

### Updating the catalog

Edit [`public/data/charities.json`](public/data/charities.json), the single source of truth for the website’s giving mix and donation pages. Verify the official website and the recipient, IBAN, BIC, and reference against the charity’s official general donation account, not a campaign account. An IBAN checksum confirms format only, not ownership. Recheck published details periodically; the catalog is maintained by hand, not by scraping.

Keep existing IDs stable so saved giving mixes and links keep working. Run `npm test` and `npm run deploy` from `web/` to publish an update to TUM. The build validates the catalog, copies it unchanged to `dist/data/charities.json`, and generates a static donation page for each ID. Deploy the full build so that newly added charity pages are published alongside the data.

## Direct donation links

Each link opens a page for one charity and one transfer. To donate to another charity, open its link and make a separate transfer; there is no combined checkout.

```text
https://<your-web-host>/donate/<charity-id>/?amount=<euros>
```

For example, `http://localhost:5173/donate/nabu/?amount=12.50` opens NABU’s bank-transfer page with **€12.50** prefilled. The URL is also what the configurator’s **Bank transfer** links use for each positive allocation. To create a link from a whole-cent amount in JavaScript, use `donationHref` from `src/donation.js` (`donationHref('nabu', 1250)` returns `/donate/nabu/?amount=12.50`).

- `amount` is in **euros**, not cents. Use a positive amount from `0.01` through `100000.00`, with up to two decimal places and a dot as the separator. Do not include a currency symbol, grouping separators, exponent notation, or a second `amount` parameter.
- Omit `amount` to let the donor enter it. The configurator’s **Learn more → Donate once** link does this, independently of the giving mix. A missing or invalid amount shows the bank details and amount form, but no QR code. Unknown charity IDs have no generated page.
- The URL only controls the amount; it cannot override the charity’s recipient, IBAN, BIC, or reference. Don’t include donor information in the URL.

Get the current charity IDs from the [catalog API](#charity-catalog-api), or list them locally with `jq -r '.charities[] | [.id, .name] | @tsv' public/data/charities.json`.

### How the transfer works

Open the QR scanner **inside a compatible banking app** to prefill a SEPA credit transfer. If the app can’t scan the code, copy the fields into the bank’s transfer form. Before approving, compare the details with the charity’s official source linked on the page. If your bank reports a recipient mismatch, stop and verify with the charity. The site does not initiate, collect, track, or confirm payments. Contact the charity directly for any donation receipt requirements.

The QR is generated locally in the visitor’s browser, using [EPC069-12 v3.1](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation), payload version `002`, UTF-8 and error correction level M. No external QR service is used. Support for scanning this format varies by bank and app.

### Maintaining the pages

One template, `src/DonationPage.svelte`, renders the charity selected by the route using the public JSON catalog. The configurator reads the same endpoint.

Supported charity routes use generated directory indexes; use a trailing slash for direct links. For subdirectory hosting, build with `npm run build -- --base=/your-subdirectory/`. Serve over HTTPS in production so the copy buttons can use the browser’s clipboard API.
