(() => {
  "use strict";

  /* ============ Config ============ */
  const DEFAULT_REPO = "aplintell/chanmii.sg";
  const BRANCH = "main";
  const DATA_PATH = "data/products.json";
  const IMAGE_DIR = "images";
  const ALL_SIZES = ["70", "80", "90", "100", "110", "120", "130", "140", "150", "160"];
  const LOW_STOCK = 3; // same threshold as the storefront's "Sắp hết" badge
  const PATTERN_WORDS = ["stripe", "dot", "gingham", "argyle", "floral", "strawberry"];
  const TYPE_ICON = { tee: "👕", polo: "👕", shirt: "👔", jacket: "🧥", dress: "👗", pants: "👖", shorts: "🩳", overall: "🩳", set: "🎽" };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = n => Math.round(n || 0).toLocaleString("vi-VN");
  const params = new URLSearchParams(location.search);

  /* ============ State ============ */
  const S = {
    demo: params.has("demo"),
    token: "",
    repo: DEFAULT_REPO,
    data: null,          // { products, sizeChart }
    sha: null,           // sha of data/products.json we loaded
    original: "",        // JSON at load time (to detect unsaved changes)
    originalById: {},
    previews: {},        // image path -> local data URL (just-uploaded images)
    filter: { q: "", gender: "", status: "" }
  };

  /* ============ Utils ============ */
  function toast(msg, isError = false, ms = 2600) {
    const t = $("#toast"); t.textContent = msg; t.classList.toggle("error", isError); t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), ms);
  }
  function b64encodeUtf8(str) {
    const bytes = new TextEncoder().encode(str); let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64decodeUtf8(b64) {
    const bin = atob(b64.replace(/\s/g, ""));
    return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  }
  const blobToBase64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
  const blobToDataURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

  async function resizeImage(file, max = 1200) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(res, "image/jpeg", 0.85));
  }

  const totalStock = p => Object.values(p.stock || {}).reduce((a, b) => a + (+b || 0), 0);
  function statusOf(p) {
    if (p.hidden) return ["hidden", "Đang ẩn"];
    const t = totalStock(p);
    if (t <= 0) return ["out", "Hết hàng"];
    if (t <= LOW_STOCK) return ["low", "Sắp hết"];
    return ["in", "Còn hàng"];
  }
  const sortSizes = arr => [...new Set(arr)].sort((a, b) => (+a || 0) - (+b || 0) || String(a).localeCompare(b));
  const isDirty = () => S.data && JSON.stringify(S.data) !== S.original;
  const rawUrl = path => `https://raw.githubusercontent.com/${S.repo}/${BRANCH}/${path}`;
  const imgSrc = path => S.previews[path] || (/^(https?:|data:)/.test(path) ? path : path);

  /* ============ GitHub API ============ */
  async function gh(path, opts = {}) {
    const res = await fetch(`https://api.github.com/repos/${S.repo}${path}`, {
      ...opts,
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${S.token}`, "X-GitHub-Api-Version": "2022-11-28", ...(opts.headers || {}) }
    });
    if (!res.ok) {
      let msg = res.status + "";
      try { msg = (await res.json()).message || msg; } catch {}
      const err = new Error(msg); err.status = res.status; throw err;
    }
    return res.status === 204 ? null : res.json();
  }
  const getFile = path => gh(`/contents/${path}?ref=${BRANCH}&t=${Date.now()}`, { cache: "no-store" });
  const putFile = (path, base64, message, sha) =>
    gh(`/contents/${path}`, { method: "PUT", body: JSON.stringify({ message, content: base64, branch: BRANCH, ...(sha ? { sha } : {}) }) });

  /* ============ Load / save ============ */
  function setData(data, sha) {
    data.products = (data.products || []).map(p => ({ images: [], hidden: false, colors: ["#F4A6B8", "#FFF0F4"], type: "tee", ...p }));
    S.data = data; S.sha = sha;
    S.original = JSON.stringify(data);
    S.originalById = Object.fromEntries(data.products.map(p => [p.id, JSON.stringify(p)]));
    render();
  }

  async function loadData() {
    if (S.demo) {
      const res = await fetch(DATA_PATH, { cache: "no-cache" });
      return setData(await res.json(), null);
    }
    const f = await getFile(DATA_PATH);
    setData(JSON.parse(b64decodeUtf8(f.content)), f.sha);
  }

  function validate() {
    const ids = new Set();
    for (const p of S.data.products) {
      if (!p.id || ids.has(p.id)) return `Mã sản phẩm bị trùng hoặc trống: "${p.id}"`;
      ids.add(p.id);
      if (!p.name?.trim()) return `Sản phẩm ${p.id} chưa có tên`;
      if (!(p.price >= 0)) return `Giá của ${p.id} không hợp lệ`;
      if (!p.sizes?.length) return `Sản phẩm ${p.id} chưa có size nào`;
    }
    return "";
  }

  async function save() {
    const problem = validate();
    if (problem) return toast(problem, true, 4000);
    const btn = $("#saveBtn"); btn.disabled = true; btn.textContent = "Đang lưu…";
    try {
      const json = JSON.stringify(S.data, null, 2) + "\n";
      if (S.demo) {
        await new Promise(r => setTimeout(r, 400));
        S.original = JSON.stringify(S.data);
        S.originalById = Object.fromEntries(S.data.products.map(p => [p.id, JSON.stringify(p)]));
        render();
        return toast("Chế độ xem thử: thay đổi không được lưu lên cửa hàng.");
      }
      const remote = await getFile(DATA_PATH);
      if (remote.sha !== S.sha &&
        !confirm("Dữ liệu sản phẩm trên GitHub đã thay đổi kể từ lúc bạn mở trang (có thể từ máy khác).\n\nBấm OK để GHI ĐÈ bằng bản của bạn, hoặc Huỷ để giữ nguyên và bấm \"Tải lại\".")) return;
      const n = S.data.products.filter(p => S.originalById[p.id] !== JSON.stringify(p)).length;
      const res = await putFile(DATA_PATH, b64encodeUtf8(json), `Cập nhật sản phẩm qua trang quản trị (${n} thay đổi)`, remote.sha);
      S.sha = res.content.sha;
      S.original = JSON.stringify(S.data);
      S.originalById = Object.fromEntries(S.data.products.map(p => [p.id, JSON.stringify(p)]));
      render();
      toast("Đã lưu ✓ Cửa hàng sẽ cập nhật sau khoảng 1–2 phút.", false, 4500);
    } catch (e) {
      toast(e.status === 401 || e.status === 403 ? "Link quản trị không còn quyền ghi (token hết hạn hoặc bị xoá). Hãy tạo link mới." : "Lưu thất bại: " + e.message, true, 5000);
    } finally {
      btn.textContent = "Lưu thay đổi"; updateDirty();
    }
  }

  async function uploadImage(file, productId) {
    const blob = await resizeImage(file);
    const dataUrl = await blobToDataURL(blob);
    const safeId = String(productId || "sp").replace(/[^A-Za-z0-9_-]/g, "");
    const path = `${IMAGE_DIR}/${safeId}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.jpg`;
    if (!S.demo) await putFile(path, await blobToBase64(blob), `Thêm ảnh sản phẩm ${safeId}`);
    S.previews[path] = dataUrl;
    return path;
  }

  /* ============ List view ============ */
  function thumb(p) {
    if (p.images?.length) return `<img class="thumb" src="${esc(imgSrc(p.images[0]))}" data-path="${esc(p.images[0])}" alt="" loading="lazy"/>`;
    return `<span class="thumb" style="background:${esc(p.colors?.[1] || "#F3EEE8")}">${TYPE_ICON[p.type] || "👕"}</span>`;
  }
  function matches(p) {
    const f = S.filter, q = f.q.trim().toLowerCase();
    if (q && !(p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))) return false;
    if (f.gender && p.gender !== f.gender) return false;
    if (f.status && statusOf(p)[0] !== f.status) return false;
    return true;
  }
  function rowHTML(p) {
    const [cls, label] = statusOf(p);
    const changed = S.originalById[p.id] !== JSON.stringify(p);
    return `<tr data-id="${esc(p.id)}" class="${changed ? "changed" : ""} ${p.hidden ? "is-hidden" : ""}">
      <td>${thumb(p)}</td>
      <td><div class="pname">${esc(p.name)}</div><div class="pid">${esc(p.id)} · ${p.gender === "boy" ? "Bé trai" : "Bé gái"}</div></td>
      <td><input class="price-in" type="number" min="0" step="1000" value="${p.price}" data-f="price" aria-label="Giá"/></td>
      <td><div class="stock-cells">${p.sizes.map(s => {
        const v = +p.stock?.[s] || 0;
        return `<label class="stock-cell">${esc(s)}<input type="number" min="0" value="${v}" data-stock="${esc(s)}" class="${v ? "" : "zero"}" aria-label="Tồn kho size ${esc(s)}"/></label>`;
      }).join("")}</div></td>
      <td><span class="status ${cls}">${label}</span></td>
      <td><button class="chip ${p.isNew ? "on" : ""}" data-toggle="isNew">Mới</button><button class="chip ${p.best ? "on" : ""}" data-toggle="best">Bán chạy</button></td>
      <td><div class="row-btns">
        <button class="icon-btn" data-act="edit">Sửa</button>
        <button class="icon-btn" data-act="hide">${p.hidden ? "Hiện" : "Ẩn"}</button>
      </div></td>
    </tr>`;
  }
  function renderStats() {
    const ps = S.data.products, count = k => ps.filter(p => statusOf(p)[0] === k).length;
    const items = [["", "Tổng sản phẩm", ps.length], ["in", "Còn hàng", count("in")], ["low", "Sắp hết", count("low")], ["out", "Hết hàng", count("out")], ["hidden", "Đang ẩn", count("hidden")]];
    $("#stats").innerHTML = items.map(([k, l, n]) => `<button class="stat ${S.filter.status === k ? "on" : ""}" data-stat="${k}"><b>${n}</b><span>${l}</span></button>`).join("");
  }
  function render() {
    renderStats();
    const list = S.data.products.filter(matches);
    $("#rows").innerHTML = list.map(rowHTML).join("");
    $("#emptyRows").hidden = list.length > 0;
    $("#fStatus").value = S.filter.status;
    updateDirty();
  }
  function refreshRow(id) {
    const tr = $(`tr[data-id="${CSS.escape(id)}"]`); const p = byId(id);
    if (!tr || !p) return render();
    const [cls, label] = statusOf(p);
    $(".status", tr).className = `status ${cls}`; $(".status", tr).textContent = label;
    tr.classList.toggle("changed", S.originalById[p.id] !== JSON.stringify(p));
    tr.classList.toggle("is-hidden", !!p.hidden);
    renderStats(); updateDirty();
  }
  function updateDirty() {
    const d = isDirty(), btn = $("#saveBtn");
    if (btn.textContent !== "Đang lưu…") { btn.disabled = !d; btn.classList.toggle("dirty", d); }
    const n = d ? S.data.products.filter(p => S.originalById[p.id] !== JSON.stringify(p)).length + Object.keys(S.originalById).filter(id => !byId(id)).length : 0;
    if (btn.textContent !== "Đang lưu…") btn.textContent = d ? `Lưu thay đổi (${n})` : "Lưu thay đổi";
  }
  const byId = id => S.data.products.find(p => p.id === id);

  // Inline edits
  $("#rows").addEventListener("input", e => {
    const tr = e.target.closest("tr"); if (!tr) return; const p = byId(tr.dataset.id);
    if (e.target.dataset.f === "price") p.price = Math.max(0, Math.round(+e.target.value || 0));
    if (e.target.dataset.stock) {
      p.stock = p.stock || {};
      const v = Math.max(0, Math.round(+e.target.value || 0));
      if (v) p.stock[e.target.dataset.stock] = v; else delete p.stock[e.target.dataset.stock];
      e.target.classList.toggle("zero", !v);
    }
    refreshRow(p.id);
  });
  $("#rows").addEventListener("focusin", e => { if (e.target.matches("input[type=number]")) e.target.select(); });
  $("#rows").addEventListener("click", e => {
    const tr = e.target.closest("tr"); if (!tr) return; const p = byId(tr.dataset.id);
    const t = e.target.closest("[data-toggle]");
    if (t) { p[t.dataset.toggle] = !p[t.dataset.toggle]; t.classList.toggle("on", p[t.dataset.toggle]); return refreshRow(p.id); }
    const a = e.target.closest("[data-act]"); if (!a) return;
    if (a.dataset.act === "edit") openEdit(p.id);
    if (a.dataset.act === "hide") { p.hidden = !p.hidden; a.textContent = p.hidden ? "Hiện" : "Ẩn"; refreshRow(p.id); }
  });
  // Images that are not on the live site yet: fall back to the repo's raw file
  $("#rows").addEventListener("error", e => {
    const img = e.target; if (img.tagName !== "IMG" || S.demo || img.dataset.fallback) return;
    img.dataset.fallback = 1; img.src = rawUrl(img.dataset.path);
  }, true);

  $("#search").addEventListener("input", e => { S.filter.q = e.target.value; render(); });
  $("#fGender").addEventListener("change", e => { S.filter.gender = e.target.value; render(); });
  $("#fStatus").addEventListener("change", e => { S.filter.status = e.target.value; render(); });
  $("#stats").addEventListener("click", e => { const b = e.target.closest("[data-stat]"); if (b) { S.filter.status = b.dataset.stat; render(); } });
  $("#saveBtn").addEventListener("click", save);
  $("#reloadBtn").addEventListener("click", async () => {
    if (isDirty() && !confirm("Bỏ các thay đổi chưa lưu và tải lại dữ liệu?")) return;
    try { await loadData(); toast("Đã tải lại dữ liệu"); } catch (e) { toast("Không tải được: " + e.message, true); }
  });
  $("#addBtn").addEventListener("click", () => openEdit(null));
  window.addEventListener("beforeunload", e => { if (isDirty()) { e.preventDefault(); e.returnValue = ""; } });

  /* ============ Edit dialog ============ */
  const dlg = $("#editDlg"), form = $("#editForm"), F = form.elements;
  let draft = null, editingId = null;

  function nextId() {
    const nums = S.data.products.map(p => +(String(p.id).match(/\d+$/) || [0])[0]);
    return "CM" + String(Math.max(0, ...nums) + 1).padStart(4, "0");
  }
  function patternOf(style) { const s = (style || "").toLowerCase(); const w = PATTERN_WORDS.find(k => s.includes(k)); return w === "strawberry" ? "floral" : (w || ""); }

  function openEdit(id) {
    editingId = id;
    const src = id ? byId(id) : { id: nextId(), name: "", gender: S.filter.gender || "girl", price: 150000, sizes: ["90", "100", "110"], stock: {}, isNew: true, best: false, hidden: false, type: "tee", colors: ["#F4A6B8", "#FFF0F4"], images: [], style: "" };
    draft = JSON.parse(JSON.stringify(src));
    $("#editTitle").textContent = id ? "Sửa sản phẩm" : "Thêm sản phẩm";
    $("#deleteBtn").hidden = !id;
    F.id.value = draft.id; F.name.value = draft.name; F.gender.value = draft.gender;
    F.price.value = draft.price; F.isNew.checked = !!draft.isNew; F.best.checked = !!draft.best; F.hidden.checked = !!draft.hidden;
    F.type.value = draft.type || "tee"; F.color0.value = draft.colors?.[0] || "#F4A6B8"; F.color1.value = draft.colors?.[1] || "#FFF0F4";
    F.style.value = patternOf(draft.style);
    renderSizes(); renderImages();
    dlg.showModal();
    setTimeout(() => (id ? F.price : F.name).focus(), 30);
  }
  function renderSizes() {
    draft.sizes = sortSizes(draft.sizes);
    $("#sizeRows").innerHTML = draft.sizes.map(s => `<div class="size-row"><b>${esc(s)}</b>
      <input type="number" min="0" value="${+draft.stock?.[s] || 0}" data-ds="${esc(s)}" aria-label="Tồn kho size ${esc(s)}"/>
      <button type="button" data-rmsize="${esc(s)}" title="Bỏ size">×</button></div>`).join("") || `<span class="muted small">Chưa có size nào.</span>`;
    $("#addSizeSel").innerHTML = ALL_SIZES.filter(s => !draft.sizes.includes(s)).map(s => `<option>${s}</option>`).join("");
    $("#addSizeBtn").disabled = !$("#addSizeSel").options.length;
  }
  $("#sizeRows").addEventListener("input", e => {
    const s = e.target.dataset.ds; if (!s) return;
    const v = Math.max(0, Math.round(+e.target.value || 0));
    draft.stock = draft.stock || {}; if (v) draft.stock[s] = v; else delete draft.stock[s];
  });
  $("#sizeRows").addEventListener("click", e => {
    const s = e.target.dataset.rmsize; if (!s) return;
    draft.sizes = draft.sizes.filter(x => x !== s); delete draft.stock?.[s]; renderSizes();
  });
  $("#addSizeBtn").addEventListener("click", () => { const s = $("#addSizeSel").value; if (s) { draft.sizes.push(s); renderSizes(); } });
  $("#soldOutBtn").addEventListener("click", () => { draft.stock = {}; renderSizes(); });

  function renderImages() {
    $("#imgList").innerHTML = (draft.images || []).map((path, i) => `<div class="img-item">
      <img src="${esc(imgSrc(path))}" data-path="${esc(path)}" alt=""/>${i === 0 ? `<span class="first">Ảnh chính</span>` : ""}
      <div class="ops"><button type="button" data-imv="${i}:-1" title="Lên trước">◀</button><button type="button" data-imrm="${i}" title="Bỏ ảnh">🗑</button><button type="button" data-imv="${i}:1" title="Ra sau">▶</button></div>
    </div>`).join("");
  }
  $("#imgList").addEventListener("error", e => { const img = e.target; if (img.tagName === "IMG" && !S.demo && !img.dataset.fallback) { img.dataset.fallback = 1; img.src = rawUrl(img.dataset.path); } }, true);
  $("#imgList").addEventListener("click", e => {
    const rm = e.target.closest("[data-imrm]"), mv = e.target.closest("[data-imv]");
    if (rm) { draft.images.splice(+rm.dataset.imrm, 1); renderImages(); }
    if (mv) {
      const [i, d] = mv.dataset.imv.split(":").map(Number), j = i + d;
      if (j < 0 || j >= draft.images.length) return;
      [draft.images[i], draft.images[j]] = [draft.images[j], draft.images[i]]; renderImages();
    }
  });
  $("#imgFile").addEventListener("change", async e => {
    const files = [...e.target.files]; e.target.value = "";
    const submit = $("#editForm button[type=submit]");
    submit.disabled = true; submit.textContent = "Đang tải ảnh…";
    for (const f of files) {
      const ph = document.createElement("div"); ph.className = "img-item uploading"; ph.textContent = "Đang tải…"; $("#imgList").append(ph);
      try { const path = await uploadImage(f, F.id.value); draft.images.push(path); }
      catch (err) { toast(`Không tải được ảnh ${f.name}: ${err.message}`, true, 4500); }
      renderImages();
    }
    submit.disabled = false; submit.textContent = "Xong";
  });

  dlg.addEventListener("click", e => { if (e.target.closest("[data-cancel]")) dlg.close(); });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const id = F.id.value.trim();
    if (id !== editingId && byId(id)) return toast(`Mã "${id}" đã tồn tại`, true);
    if (!draft.sizes.length) return toast("Cần ít nhất một size", true);
    const pat = F.style.value;
    if (pat !== patternOf(draft.style)) {
      const rest = (draft.style || "").split(/\s+/).filter(w => w && !PATTERN_WORDS.some(k => w.toLowerCase().includes(k)));
      draft.style = [...rest, pat].filter(Boolean).join(" ");
    }
    Object.assign(draft, {
      id, name: F.name.value.trim(), gender: F.gender.value, price: Math.max(0, Math.round(+F.price.value || 0)),
      isNew: F.isNew.checked, best: F.best.checked, hidden: F.hidden.checked,
      type: F.type.value, colors: [F.color0.value, F.color1.value]
    });
    for (const k of Object.keys(draft.stock || {})) if (!draft.sizes.includes(k)) delete draft.stock[k];
    if (editingId) S.data.products[S.data.products.findIndex(p => p.id === editingId)] = draft;
    else S.data.products.unshift(draft);
    dlg.close(); render();
    toast(editingId ? "Đã cập nhật — nhớ bấm “Lưu thay đổi”" : "Đã thêm — nhớ bấm “Lưu thay đổi”");
  });
  $("#deleteBtn").addEventListener("click", () => {
    if (!confirm(`Xoá sản phẩm "${draft.name}" (${editingId})?\nBạn vẫn có thể bấm "Tải lại" để huỷ trước khi lưu.`)) return;
    S.data.products = S.data.products.filter(p => p.id !== editingId);
    dlg.close(); render(); toast("Đã xoá — nhớ bấm “Lưu thay đổi”");
  });

  /* ============ Secret link ============ */
  // The admin link carries the token after "#": admin.html#k=<token>
  // Browsers never send the "#..." part to any server, and nothing is stored on this device.
  const hashParams = () => new URLSearchParams(location.hash.slice(1));
  const secretLink = (token, repo) => {
    const h = new URLSearchParams({ k: token }); if (repo !== DEFAULT_REPO) h.set("r", repo);
    return `${location.origin}${location.pathname}#${h}`;
  };
  async function checkAccess() {
    const repo = await gh("");
    if (!repo.permissions?.push) { const e = new Error("Token này không có quyền ghi vào kho " + S.repo); e.status = 403; throw e; }
    await getFile(DATA_PATH);
  }
  const accessError = err => err.status === 401 ? "Token không đúng, đã hết hạn hoặc đã bị xoá." :
    err.status === 404 ? "Không tìm thấy kho hoặc token không được cấp quyền vào kho này." : err.message;

  function showLogin(msg) {
    $("#loginView").hidden = false; $("#mainView").hidden = true; $("#linkResult").hidden = true; $("#loginForm").hidden = false;
    $("#repoInput").value = S.repo; $$(".repoName").forEach(el => (el.textContent = S.repo));
    const err = $("#loginErr"); err.hidden = !msg; err.textContent = msg || "";
  }
  async function showMain() {
    $("#loginView").hidden = true; $("#mainView").hidden = false;
    $("#demoBanner").hidden = !S.demo;
    $("#rows").innerHTML = `<tr><td colspan="7" class="muted center" style="padding:30px">Đang tải sản phẩm…</td></tr>`;
    await loadData();
  }
  $("#loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = $("#loginForm .btn"); btn.disabled = true; btn.textContent = "Đang kiểm tra…";
    S.token = $("#tokenInput").value.trim(); S.repo = $("#repoInput").value.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
    try {
      await checkAccess();
      const link = secretLink(S.token, S.repo);
      $("#tokenInput").value = "";
      $("#loginForm").hidden = true; $("#linkResult").hidden = false;
      $("#secretLink").value = link; $("#openLink").href = link;
    } catch (err) {
      S.token = ""; showLogin(accessError(err));
    } finally { btn.disabled = false; btn.textContent = "Tạo link bí mật"; }
  });
  $("#copyLink").addEventListener("click", async () => {
    const v = $("#secretLink").value;
    try { await navigator.clipboard.writeText(v); } catch { $("#secretLink").select(); document.execCommand("copy"); }
    toast("Đã sao chép link — hãy lưu vào chỗ an toàn");
  });
  // Opening the link from the result box: load in place (same page, new hash)
  $("#openLink").addEventListener("click", e => { e.preventDefault(); location.hash = new URL($("#openLink").href).hash; location.reload(); });

  /* ============ Start ============ */
  // Tokens saved by the old login screen are no longer used
  sessionStorage.removeItem("chanmii_admin_token"); localStorage.removeItem("chanmii_admin_token");
  (async () => {
    if (S.demo) return showMain().catch(e => toast("Không tải được dữ liệu: " + e.message, true));
    const hp = hashParams();
    if (!hp.get("k")) return showLogin();
    S.token = hp.get("k"); S.repo = hp.get("r") || DEFAULT_REPO;
    try { await checkAccess(); await showMain(); }
    catch (e) { S.token = ""; showLogin("Link quản trị không dùng được: " + accessError(e) + " Hãy tạo link mới bên dưới."); }
  })();
})();
