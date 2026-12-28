/*
 * Product catalogue for chanmii.sg.
 * Tên sản phẩm (name) hiển thị cho khách; `style` chỉ dùng để vẽ ảnh minh hoạ.
 * price: giá bằng đồng (₫), số nguyên, vd 155000.
 * To use real photos, set `images: ["images/xxx.jpg", ...]` on a product —
 * otherwise an illustrated placeholder is drawn from `type` + `colors`.
 * type: tee | shirt | polo | dress | pants | shorts | overall | jacket | set
 */
window.PRODUCTS = [
  { id: "CM0121", name: "Áo polo len ngắn tay caro", style: "argyle knit short-sleeve polo", gender: "boy", price: 159000, sizes: ["90","100","110","120","130"], stock: { "100": 3, "110": 2, "130": 1 }, isNew: true, best: true, type: "polo", colors: ["#2F3A57", "#E9E4DA"] },
  { id: "CM0029", name: "Bộ áo sơ mi sọc quần đùi cà vạt ngôi sao", style: "striped shirt, shorts & star tie set", gender: "boy", price: 215000, sizes: ["90","100","110"], stock: { "90": 2, "100": 2 }, isNew: true, best: true, type: "set", colors: ["#F4F4F2", "#2F3A57"] },
  { id: "CM0033", name: "Áo khoác len Polo sọc", style: "striped knit polo cardigan", gender: "boy", price: 180000, sizes: ["90","100","120","140"], stock: { "90": 4, "100": 2, "140": 1 }, isNew: true, best: true, type: "jacket", colors: ["#1E1E24", "#F5F1E8"] },
  { id: "CM0042", name: "Set áo polo len phối quần bé trai 2 món hè", style: "knit polo & shorts 2-piece summer set", gender: "boy", price: 231000, sizes: ["80","90","100"], stock: { "80": 2, "90": 1, "100": 3 }, isNew: true, best: true, type: "set", colors: ["#3A6FD8", "#FAFAF7"] },
  { id: "CM0051", name: "Quần jeans ống đứng phong cách Hàn Quốc", style: "korean-style straight-leg jeans", gender: "boy", price: 156000, sizes: ["120","130","140"], stock: { "140": 2 }, isNew: true, best: false, type: "pants", colors: ["#6F8FB8", "#DCE6F2"] },
  { id: "CM0057", name: "Áo thun in hình thú đáng yêu", style: "cute animal print tee", gender: "boy", price: 119000, sizes: ["80","90"], stock: { "80": 5, "90": 2 }, isNew: true, best: false, type: "tee", colors: ["#F2C14E", "#FFF7E0"] },
  { id: "CM0063", name: "Quần yếm màu da bò", style: "denim-look dungarees", gender: "boy", price: 215000, sizes: ["80","90"], stock: { "80": 3, "90": 1 }, isNew: true, best: false, type: "overall", colors: ["#4A6A9A", "#E6EDF5"] },
  { id: "CM0068", name: "Áo sơ mi linen cài nút", style: "linen button-up shirt", gender: "boy", price: 168000, sizes: ["100","110","120"], stock: { "100": 6, "110": 4, "120": 3 }, isNew: false, best: false, type: "shirt", colors: ["#C9B79C", "#F6F1E7"] },

  { id: "CM0071", name: "Set 2 món áo chấm bi tay ngắn kèm quần short", style: "polka-dot short-sleeve top & shorts set", gender: "girl", price: 228000, sizes: ["120","130","140"], stock: { "140": 2 }, isNew: true, best: true, type: "set", colors: ["#F4A6B8", "#FFF0F4"] },
  { id: "CM0074", name: "Áo babydoll hoa nhí phối ren", style: "floral babydoll blouse with lace trim", gender: "girl", price: 143000, sizes: ["110","130","140"], stock: { "140": 1 }, isNew: true, best: true, type: "shirt", colors: ["#F7D6E0", "#FFF8F2"] },
  { id: "CM0078", name: "Đầm caro xanh tay cánh tiên phối ren", style: "blue gingham fairy-sleeve lace dress", gender: "girl", price: 167000, sizes: ["100","110","130"], stock: { "130": 2 }, isNew: true, best: true, type: "dress", colors: ["#8DB3E2", "#EEF4FB"] },
  { id: "CM0082", name: "Set 2 món áo thun kèm váy yếm hoạt hình", style: "cartoon tee & pinafore skirt 2-piece set", gender: "girl", price: 215000, sizes: ["100","110"], stock: { "110": 2 }, isNew: true, best: true, type: "set", colors: ["#E8836B", "#FFF3EC"] },
  { id: "CM0086", name: "Váy hai dây bèo họa tiết dâu", style: "strawberry ruffle sundress", gender: "girl", price: 188000, sizes: ["80","90","100"], stock: { "80": 4, "90": 3, "100": 1 }, isNew: true, best: false, type: "dress", colors: ["#E15A6A", "#FFEFF0"] },
  { id: "CM0090", name: "Quần yếm chấm bi trắng", style: "white polka-dot dungarees", gender: "girl", price: 207000, sizes: ["80"], stock: { "80": 2 }, isNew: true, best: false, type: "overall", colors: ["#F2F2EE", "#F7E7EE"] },
  { id: "CM0094", name: "Áo khoác len màu pastel", style: "pastel knit cardigan", gender: "girl", price: 183000, sizes: ["90","100","110","120"], stock: { "90": 5, "100": 5, "110": 4, "120": 2 }, isNew: false, best: false, type: "jacket", colors: ["#C7B6E8", "#F6F2FC"] },
  { id: "CM0098", name: "Áo thun in hình thỏ", style: "bunny print tee", gender: "girl", price: 111000, sizes: ["80","90","100"], stock: { "80": 6, "90": 6, "100": 5 }, isNew: false, best: false, type: "tee", colors: ["#F6C8D2", "#FFF9F2"] }
];

window.SIZE_CHART = [
  ["80", "75–85", "9–11", "1–1.5"],
  ["90", "85–95", "11–13", "1.5–2"],
  ["100", "95–105", "13–16", "2–3"],
  ["110", "105–115", "16–19", "3–4"],
  ["120", "115–125", "19–22", "5–6"],
  ["130", "125–135", "22–26", "6–7"],
  ["140", "135–145", "26–30", "8–9"]
];
