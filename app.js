const state = {
  products: [],
  coupons: [],
  cart: [],
  warehouses: [],
  target: 0,
  sales: [],
  cashDrawer: 0,
  profitMargin: 0
};

const productGrid = document.querySelector("#productGrid");
const couponGrid = document.querySelector("#couponGrid");
const searchInput = document.querySelector("#searchInput");
const stageFilter = document.querySelector("#stageFilter");
const subjectFilter = document.querySelector("#subjectFilter");
const gradeFilter = document.querySelector("#gradeFilter");
const cartDrawer = document.querySelector("#cartDrawer");
const backdrop = document.querySelector("#backdrop");

function formatPrice(value) {
  const num = Number(value) || 0;
  return `${num.toFixed(2).replace(".00", "")} ج.م`;
}

function populateSelect(select, values) {
  if (!select) return;
  const sorted = [...values].sort((a, b) => String(a).localeCompare(String(b), "ar"));
  sorted.forEach(value => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  });
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function renderProducts() {
  if (!productGrid) return;
  const query = (searchInput?.value || "").trim().toLowerCase();
  const stage = stageFilter?.value || "";
  const subject = subjectFilter?.value || "";
  const grade = gradeFilter?.value || "";

  const filtered = state.products.filter(product =>
    (!query || `${product.name ?? ""} ${product.subject ?? ""}`.toLowerCase().includes(query)) &&
    (!stage || product.stage === stage) &&
    (!subject || product.subject === subject) &&
    (!grade || product.grade === grade)
  );

  const resultCountEl = document.querySelector("#resultCount");
  if (resultCountEl) {
    resultCountEl.textContent = `${filtered.length} كتاب`;
  }

  productGrid.innerHTML = filtered.map(product => {
    const stock = Number(product.stock) || 0;
    return `
      <article class="product-card">
        <div class="product-cover">
          <span class="stock">${stock} قطعة</span>
        </div>
        <div class="product-info">
          <span class="product-tags">${product.stage ?? ""} · الصف ${product.grade ?? ""}</span>
          <h3>${product.name ?? ""}</h3>
          <div class="price-row">
            <strong>${formatPrice(product.customerPrice)}</strong>
            <del>${formatPrice(product.originalPrice)}</del>
          </div>
          <button class="add-button" data-id="${product.id}" ${stock === 0 ? "disabled" : ""}>
            ${stock === 0 ? "غير متوفر" : "أضف للسلة"}
          </button>
        </div>
      </article>
    `;
  }).join("");
}

function renderCoupons() {
  if (!couponGrid) return;
  const coupons = Array.isArray(state.coupons) ? state.coupons : [];
  couponGrid.innerHTML = coupons.map(coupon => `
    <article class="coupon-card">
      <strong>${coupon.name ?? ""}</strong>
      <span>${coupon.eligible ?? ""}</span>
      <strong>${formatPrice(coupon.value)}</strong>
      <span>${coupon.quantity ?? 0} كوبون متاح</span>
    </article>
  `).join("");
}

function addToCart(id) {
  const product = state.products.find(item => item.id === id);
  if (!product || (Number(product.stock) || 0) === 0) return;
  const existing = state.cart.find(item => item.id === id);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({ ...product, quantity: 1 });
  }
  renderCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter(item => item.id !== id);
  renderCart();
}

function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const total = state.cart.reduce(
    (sum, item) => sum + (Number(item.customerPrice) || 0) * (Number(item.quantity) || 0),
    0
  );

  const cartCountEl = document.querySelector("#cartCount");
  const cartTotalEl = document.querySelector("#cartTotal");
  const cartItemsEl = document.querySelector("#cartItems");

  if (cartCountEl) cartCountEl.textContent = count;
  if (cartTotalEl) cartTotalEl.textContent = formatPrice(total);
  if (cartItemsEl) {
    cartItemsEl.innerHTML = state.cart.length
      ? state.cart.map(item => `
          <div class="cart-item">
            <div>
              <strong>${item.name ?? ""}</strong><br>
              <span>${item.quantity} × ${formatPrice(item.customerPrice)}</span>
            </div>
            <button type="button" data-remove="${item.id}" aria-label="حذف">حذف</button>
          </div>
        `).join("")
      : "<p>السلة فارغة</p>";
  }
}

function openCart() {
  cartDrawer?.classList.add("open");
  backdrop?.classList.add("open");
  cartDrawer?.setAttribute("aria-hidden", "false");
}

function closeCart() {
  cartDrawer?.classList.remove("open");
  backdrop?.classList.remove("open");
  cartDrawer?.setAttribute("aria-hidden", "true");
}

async function fetchJsonSafe(url, fallback) {
  try {
    const res = await fetch(url);
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

async function init() {
  const [products, coupons] = await Promise.all([
    fetchJsonSafe("products.json", []),
    fetchJsonSafe((coupons.json", [])
  ]);

  state.products = Array.isArray(products) ? products : [];
  state.coupons = Array.isArray(coupons) ? coupons : [];

  populateSelect(stageFilter, unique(state.products.map(item => item.stage)));
  populateSelect(subjectFilter, unique(state.products.map(item => item.subject)));
  populateSelect(gradeFilter, unique(state.products.map(item => item.grade)));

  renderProducts();
  renderCoupons();
  renderCart();
  renderAdminFinancials();
}

[searchInput, stageFilter, subjectFilter, gradeFilter].forEach(control => {
  if (!control) return;
  control.addEventListener(control.type === "search" ? "input" : "change", renderProducts);
});

productGrid?.addEventListener("click", event => {
  const button = event.target.closest("[data-id]");
  if (button) addToCart(Number(button.dataset.id));
});

document.querySelector("#cartItems")?.addEventListener("click", event => {
  const button = event.target.closest("[data-remove]");
  if (button) removeFromCart(Number(button.dataset.remove));
});

document.querySelector("#cartButton")?.addEventListener("click", openCart);
document.querySelector("#closeCart")?.addEventListener("click", closeCart);
backdrop?.addEventListener("click", closeCart);

document.querySelector("#checkoutButton")?.addEventListener("click", () => {
  if (!state.cart.length) return;
  const lines = state.cart.map(item => `- ${item.name} × ${item.quantity}`);
  const total = state.cart.reduce(
    (sum, item) => sum + (Number(item.customerPrice) || 0) * (Number(item.quantity) || 0),
    0
  );
  const message = `طلب من متجر سلاح التلميذ:%0A${lines.join("%0A")}%0Aالإجمالي: ${formatPrice(total)}`;
  window.open(`https://wa.me/?text=${message}`, "_blank");
});

// 1. إدارة المخازن
function addWarehouse(name, location) {
  state.warehouses.push({
    id: Date.now(),
    name,
    location,
    stock: []
  });
}

// 2. تحديد التارجت وتسجيل المبيعات
function setTarget(amount) {
  state.target = Number(amount) || 0;
}

function recordSale(itemName = "بيع مباشر", quantity = 1, salePrice = 0, costPrice = 0) {
  const qty = Number(quantity) || 0;
  const sPrice = Number(salePrice) || 0;
  const cPrice = Number(costPrice) || 0;
  const totalSale = qty * sPrice;
  const totalCost = qty * cPrice;

  state.sales.push({
    id: Date.now(),
    item: itemName,
    quantity: qty,
    salePrice: sPrice,
    costPrice: cPrice,
    totalSale,
    totalCost,
    date: new Date().toISOString()
  });

  updateFinancials();
}

// 3. حساب فلوس الدرج وهامش الربح
function updateFinancials() {
  let totalRevenue = 0;
  let totalProfit = 0;

  state.sales.forEach(sale => {
    const rev = Number(sale.totalSale) || 0;
    const cost = Number(sale.totalCost) || 0;
    totalRevenue += rev;
    totalProfit += (rev - cost);
  });

  state.cashDrawer = totalRevenue;
  state.profitMargin = totalRevenue > 0
    ? Number(((totalProfit / totalRevenue) * 100).toFixed(2))
    : 0;
}

const targetInput = document.getElementById("targetInput");
const setTargetBtn = document.getElementById("setTargetBtn");
const saleQtyInput = document.getElementById("saleQtyInput");
const salePriceInput = document.getElementById("salePriceInput");
const saleCostInput = document.getElementById("saleCostInput");
const recordSaleBtn = document.getElementById("recordSaleBtn");

const targetDisplay = document.getElementById("targetDisplay");
const salesTotalDisplay = document.getElementById("salesTotalDisplay");
const cashDrawerDisplay = document.getElementById("cashDrawerDisplay");
const profitMarginDisplay = document.getElementById("profitMarginDisplay");

function renderAdminFinancials() {
  if (targetDisplay) targetDisplay.textContent = state.target ?? 0;

  const totalSales = Array.isArray(state.sales)
    ? state.sales.reduce((sum, item) => sum + (Number(item.totalSale) || 0), 0)
    : 0;

  if (salesTotalDisplay) salesTotalDisplay.textContent = totalSales;
  if (cashDrawerDisplay) cashDrawerDisplay.textContent = state.cashDrawer ?? 0;

  const marginValue = Number(state.profitMargin) || 0;
  if (profitMarginDisplay) profitMarginDisplay.textContent = `${marginValue}%`;
}

if (setTargetBtn) {
  setTargetBtn.addEventListener("click", () => {
    setTarget(targetInput?.value);
    updateFinancials();
    renderAdminFinancials();
  });
}

if (recordSaleBtn) {
  recordSaleBtn.addEventListener("click", () => {
    const qty = Number(saleQtyInput?.value) || 0;
    if (qty <= 0) return;

    const sPrice = Number(salePriceInput?.value) || 0;
    const cPrice = Number(saleCostInput?.value) || 0;

    recordSale("عملية بيع", qty, sPrice, cPrice);
    renderAdminFinancials();

    if (saleQtyInput) saleQtyInput.value = "";
  });
}

init();
const addProductForm = document.getElementById("addProductForm");
if (addProductForm) {
  addProductForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("prodName").value.trim();
    const price = Number(document.getElementById("prodPrice").value);
    const stock = Number(document.getElementById("prodStock").value);
    const statusEl = document.getElementById("adminStatus");

    if (!name || price <= 0 || stock < 0) return;

    const existing = state.products.find((p) => p.name === name);
    if (existing) {
      existing.price = price;
      existing.stock = stock;
    } else {
      state.products.push({
        id: Date.now(),
        name,
        price,
        stock
      });
    }

    if (typeof saveState === "function") saveState();
    if (typeof renderProducts === "function") renderProducts();

    addProductForm.reset();
    if (statusEl) {
      statusEl.textContent = "تم حفظ المنتج وتحديث المخزون بنجاح!";
      setTimeout(() => (statusEl.textContent = ""), 3000);
    }
  });
}
<section id="admin-panel" class="admin-panel">
  <h2>لوحة التحكم الشاملة</h2>
  
  <div id="admin-summary">
    <p>التارجت المستهدف: <span id="adminTargetDisplay">0</span></p>
    <p>الكمية المحققة (المبيعات): <span id="adminAchievedDisplay">0</span></p>
    <p>الكمية المتبقية للتارجت: <span id="adminRemainingDisplay">0</span></p>
    <p>إجمالي المخزون المتاح: <span id="adminStockDisplay">0</span></p>
    <p>فرق السعر (صافي الربح): <span id="adminPriceDiffDisplay">0</span> ج.م</p>
    <p>هامش الربح: <span id="adminProfitMarginDisplay">0%</span></p>
  </div>

  <form id="addProductForm">
    <label for="prodName">اسم المنتج</label>
    <input type="text" id="prodName" required />

    <label for="prodCost">سعر التكلفة</label>
    <input type="number" id="prodCost" step="0.01" required />

    <label for="prodPrice">سعر البيع</label>
    <input type="number" id="prodPrice" step="0.01" required />

    <label for="prodStock">الكمية (المخزون)</label>
    <input type="number" id="prodStock" required />

    <button type="submit">إضافة / تحديث</button>
  </form>
  <div id="adminStatus"></div>
</section>
