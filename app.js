let products = JSON.parse(localStorage.getItem("es_products") || "null") || initialProducts;
let cart = JSON.parse(localStorage.getItem("es_cart") || "[]");
let orders = JSON.parse(localStorage.getItem("es_orders") || "[]");
let vfNumber = localStorage.getItem("es_vf") || DEFAULT_VF_WHATSAPP;
let theme = localStorage.getItem("es_theme") || "camel";
let activeCat = "الكل";
let tempProductImg = "";
let receiptData = "";

function applyTheme() {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  document.getElementById("themeBtn").textContent = isDark ? "وضع جملي" : "وضع داكن";
}
function toggleTheme() {
  theme = theme === "dark" ? "camel" : "dark";
  localStorage.setItem("es_theme", theme);
  applyTheme();
}
function notify(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.style.display = "block";
  setTimeout(() => (t.style.display = "none"), 2600);
}
function persist() {
  localStorage.setItem("es_products", JSON.stringify(products));
  localStorage.setItem("es_cart", JSON.stringify(cart));
  localStorage.setItem("es_orders", JSON.stringify(orders));
}
function renderCats() {
  document.getElementById("catsBar").innerHTML = categories.map(c =>
    `<button class="cat-btn ${activeCat === c ? "active" : ""}" onclick="setCat('${c}')">${c}</button>`
  ).join("");
}
function setCat(c) { activeCat = c; renderCats(); renderProducts(); }
function renderProducts() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const list = products.filter(p =>
    (activeCat === "الكل" || p.cat === activeCat) &&
    (p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q))
  );
  document.getElementById("productsGrid").innerHTML = list.map(p => `
    <article class="card">
      <div class="thumb">
        ${p.img ? `<img src="${p.img}" alt="${p.name}" />` : ""}
        <span class="badge">${p.cat}</span>
      </div>
      <div class="card-body">
        <div class="stock">متوفر</div>
        <h3>${p.name}</h3>
        <p class="desc">${p.desc}</p>
        <div class="price">${p.price} ج.م</div>
      </div>
      <div class="card-foot">
        <button class="btn-primary" style="flex:1;" onclick="addToCart(${p.id})">إضافة للسلة</button>
        <button onclick="editProduct(${p.id})">تعديل</button>
      </div>
    </article>
  `).join("");
}
function addToCart(id) {
  const item = cart.find(x => x.id === id);
  if (item) item.qty += 1; else cart.push({ id, qty: 1 });
  persist(); renderCart(); notify("تمت إضافة المنتج للسلة");
}
function changeQty(id, delta) {
  const idx = cart.findIndex(x => x.id === id);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  persist(); renderCart();
}
function renderCart() {
  document.getElementById("cartCount").textContent = cart.reduce((s, x) => s + x.qty, 0);
  const wrap = document.getElementById("cartItems");
  let total = 0;
  if (!cart.length) {
    wrap.innerHTML = `<p class="muted">السلة فارغة حالياً.</p>`;
  } else {
    wrap.innerHTML = cart.map(item => {
      const p = products.find(x => x.id === item.id);
      if (!p) return "";
      total += p.price * item.qty;
      return `
        <div class="cart-item">
          <div><div style="font-weight:700;">${p.name}</div><div class="muted">${p.price} ج.م • متوفر</div></div>
          <div class="qty">
            <button onclick="changeQty(${p.id}, -1)">-</button>
            <span>${item.qty}</span>
            <button onclick="changeQty(${p.id}, 1)">+</button>
          </div>
        </div>
      `;
    }).join("");
  }
  document.getElementById("cartTotal").textContent = `${total} ج.م`;
  const activeVf = vfNumber || DEFAULT_VF_WHATSAPP;
  document.getElementById("vfNumberDisplay").textContent = activeVf;
}
function openCart() { renderCart(); document.getElementById("cartDrawer").classList.add("open"); }
function closeCart() { document.getElementById("cartDrawer").classList.remove("open"); }
function copyVf() {
  const activeVf = vfNumber || DEFAULT_VF_WHATSAPP;
  navigator.clipboard?.writeText(activeVf);
  notify("تم نسخ رقم فودافون كاش");
}
function handleReceipt(input) {
  const file = input.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => { receiptData = r.result; const img = document.getElementById("receiptPreview"); img.src = receiptData; img.style.display = "block"; };
  r.readAsDataURL(file);
}
function handleProductImg(input) {
  const file = input.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => { tempProductImg = r.result; const img = document.getElementById("pImgPreview"); img.src = tempProductImg; img.style.display = "block"; };
  r.readAsDataURL(file);
}
function submitOrder() {
  if (!cart.length) return notify("أضف منتجاً واحداً على الأقل");
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const address = document.getElementById("customerAddress").value.trim();
  if (!name || !phone) return notify("اكتب الاسم ورقم الهاتف/الواتساب");
  if (!receiptData) return notify("ارفع صورة إيصال تحويل فودافون كاش");
  const activeVf = vfNumber || DEFAULT_VF_WHATSAPP;
  const items = cart.map(c => { const p = products.find(x => x.id === c.id); return { name: p.name, qty: c.qty, price: p.price }; });
  const total = items.reduce((s, x) => s + x.qty * x.price, 0);
  const order = {
    id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
    name, phone, address: address || "غير محدد (اختياري)",
    payment: "فودافون كاش", vfTarget: activeVf, receipt: receiptData,
    items, total, time: new Date().toLocaleString("ar-EG")
  };
  orders.unshift(order); cart = []; receiptData = "";
  document.getElementById("receiptInput").value = "";
  document.getElementById("receiptPreview").style.display = "none";
  persist(); renderCart();
  const msg =
    `طلب جديد لمتجر Eman Sabry (#${order.id})\nالعميل: ${name}\nالهاتف/واتساب: ${phone}\nالعنوان: ${order.address}\n` +
    `الدفع: فودافون كاش وواتساب إلى (${activeVf})\nالإجمالي: ${total} ج.م\nالمنتجات:\n` +
    items.map(i => `- ${i.name} × ${i.qty}`).join("\n") + `\nإرفاق صورة الإيصال: تم الرفع`;
  document.getElementById("waSimText").textContent = msg;
  document.getElementById("waSimBox").style.display = "block";
  notify("تم تأكيد الطلب وتسجيل إشعار الواتساب التلقائي");
}
function openAdmin() { document.getElementById("vfConfigInput").value = vfNumber || DEFAULT_VF_WHATSAPP; renderOrders(); document.getElementById("adminModal").classList.add("open"); }
function closeAdmin() { document.getElementById("adminModal").classList.remove("open"); }
function saveVf() {
  vfNumber = document.getElementById("vfConfigInput").value.trim() || DEFAULT_VF_WHATSAPP;
  localStorage.setItem("es_vf", vfNumber);
  renderCart();
  notify("تم حفظ رقم فودافون كاش وواتساب");
}
function saveProduct() {
  const idVal = document.getElementById("editId").value;
  const name = document.getElementById("pName").value.trim();
  const cat = document.getElementById("pCat").value;
  const price = Number(document.getElementById("pPrice").value);
  const desc = document.getElementById("pDesc").value.trim();
  if (!name || !price) return notify("أدخل اسم المنتج والسعر");
  if (idVal) {
    const p = products.find(x => x.id === Number(idVal));
    if (p) { p.name = name; p.cat = cat; p.price = price; p.desc = desc; if (tempProductImg) p.img = tempProductImg; }
  } else {
    products.unshift({ id: Date.now(), name, cat, price, desc, img: tempProductImg });
  }
  persist(); renderProducts(); resetProductForm(); notify("تم حفظ المنتج في المتجر");
}
function editProduct(id) {
  const p = products.find(x => x.id === id); if (!p) return;
  openAdmin();
  document.getElementById("editId").value = p.id;
  document.getElementById("pName").value = p.name;
  document.getElementById("pCat").value = p.cat;
  document.getElementById("pPrice").value = p.price;
  document.getElementById("pDesc").value = p.desc;
  tempProductImg = p.img || "";
  const img = document.getElementById("pImgPreview");
  if (tempProductImg) { img.src = tempProductImg; img.style.display = "block"; } else img.style.display = "none";
}
function resetProductForm() {
  document.getElementById("editId").value = ""; document.getElementById("pName").value = "";
  document.getElementById("pPrice").value = ""; document.getElementById("pDesc").value = "";
  document.getElementById("pImgInput").value = ""; document.getElementById("pImgPreview").style.display = "none";
  tempProductImg = "";
}
function renderOrders() {
  const wrap = document.getElementById("ordersList");
  if (!orders.length) return (wrap.innerHTML = `<p class="muted">لا توجد طلبات بعد.</p>`);
  wrap.innerHTML = orders.map(o => `
    <div class="order-card">
      <div><strong>#${o.id}</strong> — ${o.name} (${o.phone})</div>
      <div class="muted">${o.time} • العنوان: ${o.address}</div>
      <div>الإجمالي: <strong style="color:var(--accent-2)">${o.total} ج.م</strong> (${o.payment} → ${o.vfTarget})</div>
      <div class="muted">${o.items.map(i => `${i.name} ×${i.qty}`).join("، ")}</div>
      ${o.receipt ? `<img src="${o.receipt}" style="max-height:110px; border-radius:8px; margin-top:6px;" />` : ""}
    </div>
  `).join("");
}
applyTheme(); renderCats(); renderProducts(); renderCart();