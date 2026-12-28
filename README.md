# chanmii.sg

Kids' clothing storefront — a static single-page web app (HTML/CSS/JS, no build step), hosted on GitHub Pages.

- `products.js` — product catalogue & size chart. Add `images: ["images/xxx.jpg"]` to a product to use real photos (otherwise an illustrated placeholder is drawn).
- `app.js` — `SHOP` config at the top (currency, delivery fee, optional WhatsApp number to receive orders).
- Cart and order history are stored in the visitor's browser (localStorage).

Run locally: `python -m http.server` then open http://localhost:8000
