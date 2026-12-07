# vylo-christmas

Published site: https://promoveraagency-ecom.github.io/vylo-christmas/

Public settings live in `site-config.js`. WhatsApp destination: 01270366874 (international 201270366874). Product 490 EGP, shipping 80 EGP, total 570 EGP, requested deposit 100 EGP and remaining after deposit 470 EGP.

`order-form.js` validates and normalizes customer details, provides a WhatsApp fallback, and can register orders after a Google Apps Script deployment URL is configured. Sheets registration is not active while `sheetsEndpoint` is empty. See `google-sheets/README.md`.

Pixel 2260775127800488 loads from `meta-pixel.js`: PageView on visit, Contact on WhatsApp interaction, Purchase once per page after a valid form request, and Lead only on a confirmed sheet receipt. Per the owner's chosen campaign setup, Purchase represents a WhatsApp order request pending deposit, not a verified paid sale. No customer name, phone or address is added to the explicit event payloads.

Run `node --test tests/order-flow.test.cjs` before publishing. This tests valid/invalid inputs, Arabic/international phone formats, prices, event deduplication, analytics failure, fallback navigation, confirmed sheet receipts and sheet timeout behavior without sending synthetic advertising conversions.
