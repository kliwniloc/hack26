# Attention is all They need — web

The Svelte landing page and giving configurator run in Vite during development. Serve the production build with PocketBase or publish it as a static site.

```sh
npm ci
npm run dev
npm test
npm run build
# From web/, serve the build with Go 1.25+:
go run . serve --http=127.0.0.1:8090
```

## Deploy to the TUM homepage

From `web/`, with Bash, Node/npm, `rsync`, and SSH access to `wilk@lxhalle.in.tum.de`:

```sh
npm ci
npm run deploy -- --dry-run  # Preview changes over SSH without uploading
npm run deploy               # Build and publish
```

The command builds for `/~wilk/hack26/` and syncs only the build output to `wilk@lxhalle.in.tum.de:/u/halle/wilk/home_page/html-data/hack26/`. It leaves local `dist/` and unrelated remote files alone. The parent `html-data/` must already be set up; see [TUM’s homepage guide](https://wiki.ito.cit.tum.de/bin/view/CIT/ITO/Docs/Guides/Helpdesk/EigeneHomepage/).

The public site is `https://home.cit.tum.de/~wilk/hack26/`. The build includes an `index.html` for each donation route, so direct URLs such as `/~wilk/hack26/donate/nabu/?amount=12.50` work without PocketBase or server rewrites.

## Direct donation links

Each link opens a page for one charity and one transfer. To donate to another charity, open its link and make a separate transfer; there is no combined checkout.

```text
https://<your-web-host>/donate/<charity-id>?amount=<euros>
```

For example, `http://localhost:5173/donate/nabu?amount=12.50` opens NABU’s bank-transfer page with **€12.50** prefilled. The URL is also what the configurator’s **Bank transfer** links use for each positive allocation. To create a link from a whole-cent amount in JavaScript, use `donationHref` from `src/donation.js` (`donationHref('nabu', 1250)` returns `/donate/nabu?amount=12.50`).

- `amount` is in **euros**, not cents. Use a positive amount from `0.01` through `100000.00`, with up to two decimal places and a dot as the separator. Do not include a currency symbol, grouping separators, exponent notation, or a second `amount` parameter.
- Omit `amount` to let the donor enter it. The configurator’s **Learn more → Donate once** link does this, independently of the giving mix. A missing or invalid amount shows the bank details and amount form, but no QR code. Unknown charity IDs show a not-found page.
- The URL only controls the amount; it cannot override the charity’s recipient, IBAN, BIC, or reference. Don’t include donor information in the URL.

| Charity | ID |
| --- | --- |
| Ärzte ohne Grenzen | `msf` |
| Welthungerhilfe | `welthungerhilfe` |
| UNICEF Deutschland | `unicef` |
| Save the Children Deutschland | `save-the-children` |
| Aktion Deutschland Hilft | `aktion-deutschland-hilft` |
| Deutsche Krebshilfe | `krebshilfe` |
| DKMS | `dkms` |
| Stiftung Deutsche Depressionshilfe und Suizidprävention | `depressionshilfe` |
| Tafel Deutschland | `tafel` |
| Berliner Stadtmission | `stadtmission` |
| WWF Deutschland | `wwf` |
| NABU | `nabu` |
| Deutscher Tierschutzbund | `tierschutzbund` |
| Amnesty International Deutschland | `amnesty` |
| Sea-Watch | `sea-watch` |

### How the transfer works

Open the QR scanner **inside a compatible banking app** to prefill a SEPA credit transfer. If the app can’t scan the code, copy the fields into the bank’s transfer form. Before approving, compare the details with the charity’s official source linked on the page. If your bank reports a recipient mismatch, stop and verify with the charity. The site does not initiate, collect, track, or confirm payments. Contact the charity directly for any donation receipt requirements.

The QR is generated locally in the visitor’s browser, using [EPC069-12 v3.1](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation), payload version `002`, UTF-8 and error correction level M. No external QR service is used. Support for scanning this format varies by bank and app.

### Maintaining the pages

One template, `src/DonationPage.svelte`, renders the charity selected by the route. Charity IDs live in `src/charities.js`; the published donation accounts and their official sources are in `src/donation-accounts.js`. Recheck the exact recipient name, IBAN, BIC, and any requested payment reference against official sources before publishing changes and periodically after deployment. Use the general donation account, not a campaign-specific account. An IBAN checksum confirms format only, not ownership.

PocketBase serves the app shell for `/donate` and `/donate/*`. On static hosting, supported charity routes use the generated directory indexes; use a trailing slash for direct links. For another subdirectory, build with `npm run build -- --base=/your-subdirectory/`. Serve over HTTPS in production so the copy buttons can use the browser’s clipboard API.
