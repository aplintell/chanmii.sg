# chanmii.sg

Kids' clothing storefront — a static single-page web app (HTML/CSS/JS, no build step), hosted on GitHub Pages.

- `data/products.json` — product catalogue & size chart (edited from the admin page).
- `admin.html` — admin page: prices, stock per size, labels, hide/show, add/delete products, photo upload.
  It saves by committing to this repo through the GitHub API; the live site updates ~1–2 minutes later.
  No login: open it from a secret link `admin.html#k=<token>` (created once on the admin page from a
  fine-grained GitHub token limited to this repo with **Contents: Read and write**). The token never
  leaves the link — it is not stored in the repo or on the device. Delete the token on GitHub to revoke the link.
  `admin.html?demo=1` opens a read-only preview.
- `images/` — product photos uploaded from the admin page.
- `app.js` — `SHOP` config at the top (currency, delivery fee, optional WhatsApp number to receive orders).
- Cart and order history are stored in the visitor's browser (localStorage).

Run locally: `python -m http.server` then open http://localhost:8000
