(async () => {
  "use strict";

  /* ================= Config ================= */
  const SHOP = {
    name: "chanmii.sg",
    currency: "₫",
    shippingFee: 30000,
    freeShippingFrom: 500000,
    // Put a WhatsApp number (country code, digits only, e.g. "6591234567") to
    // send each order to WhatsApp after checkout. Leave empty to only save locally.
    whatsapp: ""
  };

  // Catalogue is edited from admin.html and stored in data/products.json
  let DATA = { products: [], sizeChart: [] };
  try {
    const res = await fetch("data/products.json", { cache: "no-cache" });
    if (res.ok) DATA = await res.json();
  } catch (e) { console.error("Could not load products", e); }
  const PRODUCTS = (DATA.products || []).filter(p => !p.hidden);
  window.SIZE_CHART = DATA.sizeChart || [];
  const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const $ = (s, el = document) => el.querySelector(s);
  const app = $("#app");
  const money = n => Math.round(n).toLocaleString("vi-VN") + SHOP.currency;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const totalStock = p => Object.values(p.stock || {}).reduce((a, b) => a + b, 0);
  const isLow = p => totalStock(p) > 0 && totalStock(p) <= 3;
  const inStock = (p, s) => (p.stock?.[s] || 0) > 0;

  /* ================= Storage ================= */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  };
  let cart = store.get("chanmii_cart", []);
  const saveCart = () => { store.set("chanmii_cart", cart); updateCartCount(); };
  function updateCartCount() {
    const n = cart.reduce((a, i) => a + i.qty, 0);
    const el = $("#cartCount");
    el.textContent = n; el.hidden = n === 0;
    $(".cart-btn").setAttribute("aria-label", `Giỏ hàng (${n} sản phẩm)`);
  }
  function addToCart(id, size, qty = 1) {
    const p = byId[id]; const max = p.stock?.[size] || 0;
    const line = cart.find(i => i.id === id && i.size === size);
    const cur = line ? line.qty : 0;
    if (cur + qty > max) { toast(`Size ${size} chỉ còn ${max} sản phẩm`); return false; }
    if (line) line.qty += qty; else cart.push({ id, size, qty });
    saveCart(); toast("Đã thêm vào giỏ hàng 🛍️"); return true;
  }

  /* ================= Placeholder images ================= */
  const SHAPES = {
    tee: `<path d="M140 92 L176 76 Q200 98 224 76 L260 92 L312 132 L286 172 L262 157 L262 312 L138 312 L138 157 L114 172 L88 132 Z"/>`,
    polo: `<path d="M140 92 L176 76 Q200 98 224 76 L260 92 L312 132 L286 172 L262 157 L262 312 L138 312 L138 157 L114 172 L88 132 Z"/>`,
    shirt: `<path d="M140 92 L176 76 Q200 98 224 76 L260 92 L312 132 L286 172 L262 157 L262 312 L138 312 L138 157 L114 172 L88 132 Z"/>`,
    jacket: `<path d="M140 90 L176 76 Q200 98 224 76 L260 90 L300 140 L322 284 L292 290 L266 178 L264 314 L136 314 L134 178 L108 290 L78 284 L100 140 Z"/>`,
    dress: `<path d="M162 82 L182 72 Q200 92 218 72 L238 82 L268 102 L254 130 L246 120 L248 162 L312 322 L88 322 L152 162 L154 120 L146 130 L132 102 Z"/>`,
    pants: `<path d="M140 82 L260 82 L278 322 L216 322 L200 172 L184 322 L122 322 Z"/>`,
    shorts: `<path d="M128 118 L272 118 L294 262 L216 272 L200 192 L184 272 L106 262 Z"/>`,
    overall: `<path d="M162 96 L238 96 L238 172 L268 172 L290 302 L216 312 L200 232 L184 312 L110 302 L132 172 L162 172 Z"/>`
  };
  const DETAILS = {
    polo: c => `<path d="M176 76 L200 112 L224 76" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/><path d="M176 76 L168 104 L196 112 M224 76 L232 104 L204 112" fill="${c}" opacity=".9"/><circle cx="200" cy="126" r="4" fill="${c}"/><circle cx="200" cy="142" r="4" fill="${c}"/>`,
    shirt: c => `<path d="M176 76 L170 106 L200 100 L230 106 L224 76" fill="${c}" opacity=".85"/><line x1="200" y1="100" x2="200" y2="312" stroke="${c}" stroke-width="3" opacity=".6"/><circle cx="200" cy="140" r="3.5" fill="${c}"/><circle cx="200" cy="180" r="3.5" fill="${c}"/><circle cx="200" cy="220" r="3.5" fill="${c}"/>`,
    jacket: c => `<line x1="200" y1="92" x2="200" y2="314" stroke="${c}" stroke-width="4"/><circle cx="212" cy="130" r="4" fill="${c}"/><circle cx="212" cy="170" r="4" fill="${c}"/><circle cx="212" cy="210" r="4" fill="${c}"/><circle cx="212" cy="250" r="4" fill="${c}"/>`,
    dress: c => `<path d="M152 162 Q200 176 248 162" fill="none" stroke="${c}" stroke-width="5"/><path d="M88 322 Q100 312 112 322 Q124 312 136 322 Q148 312 160 322 Q172 312 184 322 Q196 312 208 322 Q220 312 232 322 Q244 312 256 322 Q268 312 280 322 Q292 312 304 322 Q308 318 312 322" fill="none" stroke="${c}" stroke-width="4"/>`,
    pants: c => `<line x1="140" y1="98" x2="260" y2="98" stroke="${c}" stroke-width="4" opacity=".6"/><path d="M168 110 Q176 130 196 128" fill="none" stroke="${c}" stroke-width="3" opacity=".6"/>`,
    shorts: c => `<line x1="128" y1="134" x2="272" y2="134" stroke="${c}" stroke-width="4" opacity=".6"/>`,
    overall: c => `<line x1="168" y1="96" x2="150" y2="60" stroke="${c}" stroke-width="7"/><line x1="232" y1="96" x2="250" y2="60" stroke="${c}" stroke-width="7"/><rect x="180" y="116" width="40" height="30" rx="5" fill="none" stroke="${c}" stroke-width="3"/><circle cx="170" cy="104" r="5" fill="${c}"/><circle cx="230" cy="104" r="5" fill="${c}"/>`,
    tee: c => `<path d="M178 80 Q200 102 222 80" fill="none" stroke="${c}" stroke-width="5"/><circle cx="200" cy="200" r="30" fill="${c}" opacity=".85"/><circle cx="188" cy="194" r="4" fill="#fff"/><circle cx="212" cy="194" r="4" fill="#fff"/><path d="M190 210 Q200 218 210 210" stroke="#fff" stroke-width="3" fill="none"/><circle cx="176" cy="174" r="9" fill="${c}" opacity=".85"/><circle cx="224" cy="174" r="9" fill="${c}" opacity=".85"/>`
  };

  function lum(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  function pattern(name, ink) {
    const n = name.toLowerCase();
    if (n.includes("stripe")) return `<pattern id="pt" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="9" fill="${ink}" opacity=".55"/></pattern>`;
    if (n.includes("dot")) return `<pattern id="pt" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="4.5" fill="${ink}" opacity=".75"/><circle cx="20" cy="20" r="4.5" fill="${ink}" opacity=".75"/></pattern>`;
    if (n.includes("gingham")) return `<pattern id="pt" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="12" height="24" fill="${ink}" opacity=".25"/><rect width="24" height="12" fill="${ink}" opacity=".25"/></pattern>`;
    if (n.includes("argyle")) return `<pattern id="pt" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 0 L60 30 L30 60 L0 30 Z" fill="${ink}" opacity=".45"/><path d="M0 0 L60 60 M60 0 L0 60" stroke="${ink}" stroke-width="1.5" opacity=".5"/></pattern>`;
    if (n.includes("floral") || n.includes("strawberry")) return `<pattern id="pt" width="34" height="34" patternUnits="userSpaceOnUse"><g fill="${ink}" opacity=".7"><circle cx="9" cy="9" r="3"/><circle cx="13" cy="9" r="2.6"/><circle cx="11" cy="5.5" r="2.6"/><circle cx="11" cy="12.5" r="2.6"/><circle cx="7" cy="9" r="2.6"/><circle cx="26" cy="26" r="2.5"/><circle cx="29" cy="26" r="2"/><circle cx="23" cy="26" r="2"/></g></pattern>`;
    return "";
  }
  function garment(type, color, bg, name, variant) {
    const ink = lum(color) > 0.6 ? "#3A4566" : "#FFFFFF";
    const pat = pattern(name, ink);
    const fill = pat ? `url(#pt)` : color;
    const shape = SHAPES[type] || SHAPES.tee;
    const detail = (DETAILS[type] || (() => ""))(lum(color) > 0.6 ? "#3A4566" : "rgba(255,255,255,.85)");
    return `<g fill="${color}" stroke="rgba(0,0,0,.08)" stroke-width="2">${shape}</g>` +
      (pat ? `<g fill="${fill}">${shape}</g>` : "") + detail;
  }
  const imgCache = {};
  function productImage(p, i = 0) {
    if (p.images && p.images[i]) return p.images[i];
    const key = p.id + ":" + i;
    if (imgCache[key]) return imgCache[key];
    const [c1, c2] = p.colors;
    const bgs = [c2, "#F3EEE8", "#EFE7DD"];
    let bg = bgs[i % bgs.length];
    if (lum(bg) < 0.5) bg = "#EFE9E2";
    const n = p.style || p.name;
    const pat = pattern(n, lum(c1) > 0.6 ? "#3A4566" : "#FFFFFF");
    let body;
    if (p.type === "set") {
      const top = /polo/i.test(n) ? "polo" : /shirt/i.test(n) ? "shirt" : "tee";
      const bottom = /skirt|pinafore/i.test(n) ? "dress" : "shorts";
      const bc = p.colors[2] || (lum(c1) > 0.6 ? "#2F3A57" : "#E8E2D6");
      body = `<g transform="translate(18,40) scale(.62)">${garment(top, c1, bg, n, i)}</g>` +
        `<g transform="translate(150,150) scale(.58)">${garment(bottom, bc, bg, "", i)}</g>`;
      if (/tie/i.test(n)) body += `<g transform="translate(18,40) scale(.62)"><path d="M192 104 L208 104 L214 200 L200 220 L186 200 Z" fill="#2F3A57"/><path d="M200 150 l5 10 11 1 -8 7 3 11 -11-6 -11 6 3-11 -8-7 11-1z" fill="#F2C14E"/></g>`;
    } else {
      body = garment(p.type, c1, bg, n, i);
    }
    const rot = [0, -6, 5][i % 3];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs>${pat}</defs>
      <rect width="400" height="400" fill="${bg}"/>
      <circle cx="${[330, 70, 320][i % 3]}" cy="${[70, 330, 320][i % 3]}" r="${[90, 70, 60][i % 3]}" fill="#fff" opacity=".35"/>
      <ellipse cx="200" cy="350" rx="130" ry="14" fill="#000" opacity=".06"/>
      <g transform="rotate(${rot} 200 200)">${body}</g></svg>`;
    return (imgCache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  }

  /* ================= Banner ================= */
  const kid = (shirt, pants, hat, extra = "") => `
    <svg viewBox="0 0 160 300" xmlns="http://www.w3.org/2000/svg">
      <rect x="52" y="210" width="24" height="80" rx="9" fill="#F2D2BD"/><rect x="84" y="210" width="24" height="80" rx="9" fill="#F2D2BD"/>
      <rect x="48" y="282" width="30" height="14" rx="7" fill="#5B3A2A"/><rect x="82" y="282" width="30" height="14" rx="7" fill="#5B3A2A"/>
      <path d="M44 190 L116 190 L122 246 L84 250 L80 222 L76 250 L38 246 Z" fill="${pants}"/>
      <path d="M40 112 Q80 100 120 112 L132 168 L116 172 L116 196 L44 196 L44 172 L28 168 Z" fill="${shirt}"/>
      <rect x="22" y="160" width="16" height="44" rx="8" fill="#F2D2BD"/><rect x="122" y="160" width="16" height="44" rx="8" fill="#F2D2BD"/>
      ${extra}
      <circle cx="80" cy="68" r="40" fill="#F6DCCB"/>
      <path d="M42 62 Q46 30 80 30 Q114 30 118 62 Q104 48 80 50 Q56 48 42 62Z" fill="#231A17"/>
      <ellipse cx="80" cy="34" rx="58" ry="10" fill="${hat}"/><path d="M48 34 Q50 4 80 4 Q110 4 112 34 Z" fill="${hat}"/>
      <rect x="49" y="26" width="62" height="6" fill="#3A2A20" opacity=".6"/>
      <circle cx="66" cy="72" r="4.5" fill="#231A17"/><circle cx="94" cy="72" r="4.5" fill="#231A17"/>
      <circle cx="58" cy="84" r="6" fill="#F2A7A0" opacity=".5"/><circle cx="102" cy="84" r="6" fill="#F2A7A0" opacity=".5"/>
      <path d="M72 88 Q80 98 88 88 Z" fill="#B5473D"/>
    </svg>`;
  const bannerHTML = (rounded = false) => `
    <section class="banner${rounded ? " rounded" : ""}" aria-label="Banner">
      <svg class="rainbow" viewBox="0 0 100 60"><g fill="none" stroke-width="9" stroke-linecap="round">
        <path d="M10 55 A40 40 0 0 1 90 55" stroke="#E8574A"/><path d="M19 55 A31 31 0 0 1 81 55" stroke="#F5B731"/>
        <path d="M28 55 A22 22 0 0 1 72 55" stroke="#4FB0D8"/></g></svg>
      <svg class="cloud" viewBox="0 0 120 70"><path d="M25 60 Q5 60 8 44 Q10 30 26 32 Q28 12 50 12 Q66 12 72 26 Q82 16 96 24 Q110 30 106 44 Q118 48 112 60 Z" fill="#5BA9E0"/></svg>
      <div class="banner-copy">
        <h2 class="banner-title">${SHOP.name}</h2>
        <p class="banner-tag">Chuyên quần áo<br/>trẻ em xinh xắn</p>
      </div>
      <div class="banner-kids" aria-hidden="true">
        ${kid("#F4F4F2", "#2F3A57", "#C9A46A", `<path d="M76 112 L84 112 L88 168 L80 178 L72 168Z" fill="#2F3A57"/><path d="M60 140 h40" stroke="#B8BCC8" stroke-width="2"/><path d="M60 128 h40 M60 152 h40" stroke="#B8BCC8" stroke-width="2"/>`)}
        ${kid("#3E5A86", "#4A6A9A", "#C9A46A", `<g transform="rotate(-20 100 180)"><ellipse cx="78" cy="182" rx="18" ry="14" fill="#B5703A"/><rect x="92" y="177" width="56" height="7" fill="#7A4A26"/><circle cx="78" cy="182" r="4" fill="#3A2414"/></g>`)}
      </div>
    </section>`;

  /* ================= Components ================= */
  function card(p) {
    const sizes = p.sizes.filter(s => inStock(p, s));
    return `
      <article class="card">
        <a class="card-img" href="#/products/${p.id}">
          <img src="${productImage(p)}" alt="${esc(p.name)}" loading="lazy"/>
          <span class="badges">${p.isNew ? `<span class="badge new">Mới</span>` : ""}${isLow(p) ? `<span class="badge low">Sắp hết</span>` : ""}</span>
        </a>
        <div class="card-body">
          <a href="#/products/${p.id}"><h3 class="card-name">${esc(p.name)}</h3></a>
          <p class="price">${money(p.price)}</p>
          <div class="size-chips">${sizes.map(s => `<span class="size-chip">${s}</span>`).join("")}</div>
          <button class="btn-outline" data-quick="${p.id}">${sizes.length ? "Chọn size" : "Hết hàng"}</button>
        </div>
      </article>`;
  }

  /* ================= Pages ================= */
  let bestTab = "boy";
  function home() {
    const best = PRODUCTS.filter(p => p.best && p.gender === bestTab);
    const fresh = PRODUCTS.filter(p => p.isNew).slice(-10).reverse();
    app.innerHTML = `
      ${bannerHTML()}
      <div class="container">
        <section class="section">
          <div class="section-head"><h2 class="section-title">Bán chạy</h2><a class="see-all" href="#/${bestTab}">Xem tất cả</a></div>
          <div class="pill-tabs" role="tablist">
            <button class="${bestTab === "boy" ? "active" : ""}" data-best="boy">Bé trai</button>
            <button class="${bestTab === "girl" ? "active" : ""}" data-best="girl">Bé gái</button>
          </div>
          <div class="grid grid-4">${best.map(card).join("")}</div>
        </section>
        ${bannerHTML(true)}
        <section class="rail-wrap">
          <div class="section-head"><h2 class="section-title">Hàng mới về</h2><a class="see-all" href="#/new">Xem tất cả</a></div>
          <div class="rail">${fresh.map(card).join("")}</div>
        </section>
      </div>`;
  }

  function listing(kind) {
    const titles = { boy: ["Bé trai", "Áo, set đồ và quần cho bé trai"], girl: ["Bé gái", "Đầm, set đồ và áo cho bé gái"], new: ["Hàng mới về", "Mẫu mới nhất mùa này"] };
    const base = kind === "new" ? PRODUCTS.filter(p => p.isNew) : PRODUCTS.filter(p => p.gender === kind);
    const allSizes = [...new Set(base.flatMap(p => p.sizes))].sort((a, b) => a - b);
    const st = listing.state[kind] || (listing.state[kind] = { size: "", sort: "" });
    let list = base.filter(p => !st.size || inStock(p, st.size));
    if (st.sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    if (st.sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    app.innerHTML = `
      <div class="container">
        <div class="page-head"><h1>${titles[kind][0]}</h1><p>${titles[kind][1]}</p></div>
        <div class="filter-row">
          <select data-filter="size" aria-label="Lọc theo size"><option value="">Tất cả size</option>${allSizes.map(s => `<option ${st.size === s ? "selected" : ""}>${s}</option>`).join("")}</select>
          <select data-filter="sort" aria-label="Sắp xếp"><option value="">Nổi bật</option><option value="low" ${st.sort === "low" ? "selected" : ""}>Giá: thấp → cao</option><option value="high" ${st.sort === "high" ? "selected" : ""}>Giá: cao → thấp</option></select>
          <span style="font-size:13px;color:var(--muted)">${list.length} sản phẩm</span>
        </div>
        ${list.length ? `<div class="grid grid-4">${list.map(card).join("")}</div>` : `<div class="empty"><div class="big">🧸</div>Hiện chưa có sản phẩm ở size này.</div>`}
      </div>`;
    app.querySelectorAll("[data-filter]").forEach(sel => sel.addEventListener("change", e => { st[e.target.dataset.filter] = e.target.value; listing(kind); }));
  }
  listing.state = {};

  function product(id) {
    const p = byId[id];
    if (!p) return notFound();
    const imgs = (p.images && p.images.length) ? p.images : [0, 1, 2].map(i => productImage(p, i));
    let idx = 0, size = "", qty = 1;
    const related = PRODUCTS.filter(x => x.gender === p.gender && x.id !== p.id).slice(0, 4);
    const gName = p.gender === "boy" ? "Bé trai" : "Bé gái";
    document.title = `${p.name} — ${SHOP.name}`;
    app.innerHTML = `
      <div class="pd">
        <nav class="crumbs"><a href="#/">Trang chủ</a>/<a href="#/${p.gender}">${gName}</a>/<span class="cur">${esc(p.name)}</span></nav>
        <div class="gallery" aria-label="${esc(p.name)}">
          <img id="galImg" src="${imgs[0]}" alt="${esc(p.name)} — ảnh 1"/>
          <button class="gal-btn prev" aria-label="Ảnh trước">‹</button>
          <button class="gal-btn next" aria-label="Ảnh tiếp">›</button>
          <div class="dots">${imgs.map((_, i) => `<span class="${i ? "" : "on"}"></span>`).join("")}</div>
        </div>
        <div class="thumbs">${imgs.map((src, i) => `<button class="${i ? "" : "on"}" data-i="${i}" aria-label="Ảnh ${i + 1}"><img src="${src}" alt=""/></button>`).join("")}</div>
        <h1 class="pd-name">${esc(p.name)}</h1>
        <div class="pd-row">${p.isNew ? `<span class="badge new">Mới</span>` : ""}${isLow(p) ? `<span class="badge low">Sắp hết</span>` : ""}</div>
        <p class="pd-price">${money(p.price)}</p>
        <div class="pd-label"><span>Chọn size</span><button class="link-btn" data-chart>Xem bảng size</button></div>
        <div class="size-pick">${p.sizes.map(s => `<button data-size="${s}" ${inStock(p, s) ? "" : "disabled"}>${s}<small>${inStock(p, s) ? `Còn ${p.stock[s]}` : "Hết hàng"}</small></button>`).join("")}</div>
        <div class="pd-label"><span>Số lượng</span></div>
        <div class="qty"><button data-q="-1" aria-label="Giảm">−</button><span id="qty">1</span><button data-q="1" aria-label="Tăng">+</button></div>
        <div class="pd-actions">
          <button class="btn-ghost" id="addBtn" disabled>Thêm vào giỏ</button>
          <button class="btn" id="buyBtn" disabled>Chọn size trước</button>
        </div>
        <div class="pd-desc">
          <h3>Thông tin sản phẩm</h3>
          <ul>
            <li>Chất vải mềm, thoáng mát — hợp với thời tiết Singapore</li>
            <li>Size theo chiều cao (cm). Vui lòng xem bảng size trước khi đặt</li>
            <li>Giao hàng toàn Singapore trong 2–4 ngày làm việc · miễn phí từ ${money(SHOP.freeShippingFrom)}</li>
            <li>Mã sản phẩm: ${p.id}</li>
          </ul>
        </div>
      </div>
      <div class="container related">
        <section class="section" style="padding-top:28px">
          <div class="section-head"><h2 class="section-title">Có thể bạn thích</h2><a class="see-all" href="#/${p.gender}">Xem tất cả</a></div>
          <div class="grid grid-4">${related.map(card).join("")}</div>
        </section>
      </div>`;

    const setImg = i => {
      idx = (i + imgs.length) % imgs.length;
      $("#galImg").src = imgs[idx]; $("#galImg").alt = `${p.name} — ảnh ${idx + 1}`;
      app.querySelectorAll(".dots span").forEach((d, j) => d.classList.toggle("on", j === idx));
      app.querySelectorAll(".thumbs button").forEach((d, j) => d.classList.toggle("on", j === idx));
    };
    $(".gal-btn.prev").onclick = () => setImg(idx - 1);
    $(".gal-btn.next").onclick = () => setImg(idx + 1);
    app.querySelectorAll(".thumbs button").forEach(b => b.onclick = () => setImg(+b.dataset.i));
    let touchX = null;
    $(".gallery").addEventListener("touchstart", e => touchX = e.touches[0].clientX, { passive: true });
    $(".gallery").addEventListener("touchend", e => { if (touchX == null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 40) setImg(idx + (dx < 0 ? 1 : -1)); touchX = null; });

    const refresh = () => {
      app.querySelectorAll("[data-size]").forEach(b => b.classList.toggle("on", b.dataset.size === size));
      $("#qty").textContent = qty;
      $("#addBtn").disabled = $("#buyBtn").disabled = !size;
      $("#buyBtn").textContent = size ? "Mua ngay" : "Chọn size trước";
    };
    app.querySelectorAll("[data-size]").forEach(b => b.onclick = () => { size = b.dataset.size; qty = Math.min(qty, p.stock[size]); refresh(); });
    app.querySelectorAll("[data-q]").forEach(b => b.onclick = () => {
      const max = size ? p.stock[size] : 9; qty = Math.max(1, Math.min(max, qty + +b.dataset.q)); refresh();
    });
    $("#addBtn").onclick = () => addToCart(p.id, size, qty);
    $("#buyBtn").onclick = () => { if (addToCart(p.id, size, qty)) location.hash = "#/cart"; };
  }

  function cartPage() {
    document.title = `Giỏ hàng — ${SHOP.name}`;
    cart = cart.filter(i => byId[i.id]);
    if (!cart.length) {
      app.innerHTML = `<div class="cart-page"><div class="page-head"><h1>Giỏ hàng</h1></div>
        <div class="empty"><div class="big">🛒</div>Giỏ hàng của bạn đang trống.<br/><a class="btn" href="#/">Tiếp tục mua sắm</a></div></div>`;
      return;
    }
    const sub = cart.reduce((a, i) => a + byId[i.id].price * i.qty, 0);
    const ship = sub >= SHOP.freeShippingFrom ? 0 : SHOP.shippingFee;
    app.innerHTML = `
      <div class="cart-page">
        <div class="page-head"><h1>Giỏ hàng</h1><p>${cart.reduce((a, i) => a + i.qty, 0)} sản phẩm</p></div>
        ${cart.map((i, n) => { const p = byId[i.id]; return `
          <div class="cart-item">
            <a href="#/products/${p.id}"><img src="${productImage(p)}" alt="${esc(p.name)}"/></a>
            <div class="info"><p class="name">${esc(p.name)}</p><div class="meta">Size ${i.size} · ${money(p.price)}</div>
              <div class="qty" style="margin-top:6px"><button data-cq="${n}:-1" aria-label="Giảm">−</button><span>${i.qty}</span><button data-cq="${n}:1" aria-label="Tăng">+</button></div></div>
            <div class="right"><strong style="color:var(--red)">${money(p.price * i.qty)}</strong><button class="remove" data-rm="${n}">Xoá</button></div>
          </div>`; }).join("")}
        <div class="panel">
          <h3>Tóm tắt đơn hàng</h3>
          <div class="sum-row"><span>Tạm tính</span><span>${money(sub)}</span></div>
          <div class="sum-row"><span>Phí giao hàng</span><span>${ship ? money(ship) : "Miễn phí"}</span></div>
          ${ship ? `<div style="font-size:12px;color:var(--muted)">Mua thêm ${money(SHOP.freeShippingFrom - sub)} để được miễn phí giao hàng</div>` : ""}
          <div class="sum-row total"><span>Tổng cộng</span><span>${money(sub + ship)}</span></div>
        </div>
        <form class="panel" id="checkout">
          <h3>Thông tin giao hàng</h3>
          <div class="field"><label for="f-name">Họ và tên</label><input id="f-name" name="name" required autocomplete="name"/></div>
          <div class="field"><label for="f-phone">Số điện thoại</label><input id="f-phone" name="phone" required inputmode="tel" pattern="[0-9+ ]{8,15}" autocomplete="tel" placeholder="VD: 9123 4567"/></div>
          <div class="field"><label for="f-addr">Địa chỉ</label><textarea id="f-addr" name="address" rows="2" required autocomplete="street-address"></textarea></div>
          <div class="field"><label for="f-note">Ghi chú (không bắt buộc)</label><input id="f-note" name="note"/></div>
          <div class="field"><label for="f-pay">Thanh toán</label><select id="f-pay" name="pay"><option>Chuyển khoản ngân hàng</option><option>Thanh toán khi nhận hàng</option></select></div>
          <button class="btn block" type="submit">Đặt hàng · ${money(sub + ship)}</button>
        </form>
      </div>`;
    app.querySelectorAll("[data-cq]").forEach(b => b.onclick = () => {
      const [n, d] = b.dataset.cq.split(":").map(Number); const it = cart[n]; const max = byId[it.id].stock[it.size] || 0;
      it.qty = Math.max(1, Math.min(max, it.qty + d)); if (it.qty === max && d > 0) toast(`Chỉ còn ${max} sản phẩm`); saveCart(); cartPage();
    });
    app.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { cart.splice(+b.dataset.rm, 1); saveCart(); cartPage(); });
    $("#checkout").onsubmit = e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const order = { no: "CM" + Date.now().toString().slice(-7), date: new Date().toISOString(), items: cart.map(i => ({ ...i, name: byId[i.id].name, price: byId[i.id].price })), total: sub + ship, pay: f.pay, name: f.name };
      const orders = store.get("chanmii_orders", []); orders.unshift(order); store.set("chanmii_orders", orders);
      if (SHOP.whatsapp) {
        const msg = `Đơn hàng mới ${order.no}\n` + order.items.map(i => `• ${i.name} (size ${i.size}) x${i.qty}`).join("\n") + `\nTổng: ${money(order.total)}\nThanh toán: ${f.pay}\n${f.name} · ${f.phone}\n${f.address}${f.note ? "\nGhi chú: " + f.note : ""}`;
        window.open(`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
      }
      cart = []; saveCart();
      app.innerHTML = `<div class="cart-page"><div class="empty"><div class="big">🎉</div>
        <h2 class="h-font" style="color:var(--ink);margin:6px 0">Cảm ơn ${esc(f.name)}!</h2>
        Đơn hàng <strong>${order.no}</strong> đã được đặt. Shop sẽ liên hệ xác nhận với bạn sớm nhé.<br/>
        <a class="btn" href="#/">Tiếp tục mua sắm</a></div></div>`;
      window.scrollTo(0, 0);
    };
  }

  function notFound() {
    app.innerHTML = `<div class="empty"><div class="big">🧦</div>Không tìm thấy trang.<br/><a class="btn" href="#/">Về trang chủ</a></div>`;
  }

  /* ================= Modals ================= */
  function openModal(html) { $("#modalBody").innerHTML = html; $("#modal").hidden = false; document.body.style.overflow = "hidden"; }
  function closeModal() { $("#modal").hidden = true; document.body.style.overflow = ""; }
  $("#modal").addEventListener("click", e => { if (e.target.closest("[data-close]")) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  function sizeChart() {
    openModal(`<h2>Bảng size</h2><table class="chart"><thead><tr><th>Size</th><th>Chiều cao (cm)</th><th>Cân nặng (kg)</th><th>Tuổi</th></tr></thead>
      <tbody>${(window.SIZE_CHART || []).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <p style="font-size:12px;color:var(--muted);margin:10px 0 0">Nếu bé ở giữa hai size, nên chọn size lớn hơn.</p>`);
  }
  function history() {
    const orders = store.get("chanmii_orders", []);
    openModal(`<h2>Lịch sử mua hàng</h2>${orders.length ? orders.map(o => `
      <div class="order"><div class="top"><span>#${o.no}</span><span style="color:var(--red)">${money(o.total)}</span></div>
        <div style="color:var(--muted);font-size:12px;margin-bottom:6px">${new Date(o.date).toLocaleString("vi-VN")} · ${esc(o.pay)} · <span class="status">Đã nhận</span></div>
        ${o.items.map(i => `<div>• ${esc(i.name)} — size ${i.size} × ${i.qty}</div>`).join("")}</div>`).join("")
      : `<div class="empty" style="padding:30px 0"><div class="big">📦</div>Chưa có đơn hàng nào trên thiết bị này.</div>`}`);
  }
  function quickPick(id) {
    const p = byId[id];
    const sizes = p.sizes.filter(s => inStock(p, s));
    if (!sizes.length) return toast("Rất tiếc, sản phẩm đã hết hàng");
    openModal(`<div style="display:flex;gap:12px;align-items:center;margin-bottom:6px">
        <img src="${productImage(p)}" alt="" style="width:72px;height:72px;border-radius:12px;object-fit:cover"/>
        <div><div style="font-weight:700;color:var(--ink);font-size:14px">${esc(p.name)}</div><div class="price" style="margin-top:2px">${money(p.price)}</div></div></div>
      <div class="pd-label"><span>Chọn size</span><button class="link-btn" data-chart>Bảng size</button></div>
      <div class="size-pick">${p.sizes.map(s => `<button data-qs="${s}" ${inStock(p, s) ? "" : "disabled"}>${s}<small>${inStock(p, s) ? `Còn ${p.stock[s]}` : "Hết hàng"}</small></button>`).join("")}</div>
      <button class="btn block" id="qsAdd" style="margin-top:16px" disabled>Chọn size</button>`);
    let pick = "";
    document.querySelectorAll("[data-qs]").forEach(b => b.onclick = () => {
      pick = b.dataset.qs;
      document.querySelectorAll("[data-qs]").forEach(x => x.classList.toggle("on", x === b));
      $("#qsAdd").disabled = false; $("#qsAdd").textContent = `Thêm size ${pick} vào giỏ`;
    });
    $("#qsAdd").onclick = () => { if (addToCart(id, pick)) closeModal(); };
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2000);
  }

  /* ================= Events & router ================= */
  document.addEventListener("click", e => {
    const q = e.target.closest("[data-quick]"); if (q) { e.preventDefault(); return quickPick(q.dataset.quick); }
    const b = e.target.closest("[data-best]"); if (b) { bestTab = b.dataset.best; return home(); }
    if (e.target.closest("[data-chart]")) return sizeChart();
  });
  $("#historyBtn").onclick = history;

  function route() {
    closeModal();
    const h = location.hash.replace(/^#\/?/, "");
    const [seg, arg] = h.split("/");
    document.title = `${SHOP.name} — Quần áo trẻ em`;
    document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("active",
      (a.dataset.nav === "home" && !seg) || a.dataset.nav === seg || (seg === "products" && byId[arg]?.gender === a.dataset.nav)));
    if (!seg) home();
    else if (seg === "boy" || seg === "girl" || seg === "new") listing(seg);
    else if (seg === "products") product(arg);
    else if (seg === "cart") cartPage();
    else notFound();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  $("#year").textContent = new Date().getFullYear();
  updateCartCount();
  route();
})();
