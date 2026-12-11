const STORAGE_KEY = "selah_store_state_v1";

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

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      products: state.products,
      coupons: state.coupons,
      cart: state.cart,
      warehouses: state.warehouses,
      target: state.target,
      sales: state.sales,
      cashDrawer: state.cashDrawer,
      profitMargin: state.profitMargin
    }));
  } catch (err) {
    console.warn("تعذر حفظ البيانات محلياً:", err);
  }
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function formatPrice(value) {
  const num = Number(value) || 0;
  return `${num.toFixed(2).replace(".00", "")} ج.م`;
}

function populateSelect(select, values) {
  if (!select) return;
  const firstOption = select.querySelector("option");
  select.innerHTML = "";
  if (firstOption) select.append(firstOption);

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

function getItemPrice(product) {
  return Number(product.customerPrice ?? product.price ?? 0) || 0;
}

function getItemCost(product) {
  return Number(product.costPrice ?? product.cost ?? 0) || 0;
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
    (!grade || String(product.grade) === String(grade))
  );

  const resultCountEl = document.querySelector("#resultCount");
  if (resultCountEl) {
    resultCountEl.textContent = `${filtered.length} كتاب`;
  }

  productGrid.innerHTML = filtered.map(product => {
    const stock = Number(product.stock) || 0;
    const price = getItemPrice(product);
    return `
      <article class="product-card">
        <div class="product-cover">
          <span class="stock">${stock} قطعة</span>
        </div>
        <div class="product-info">
          <span class="product-tags">${product.stage ?? ""} · الصف ${product.grade ?? ""}</span>
          <h3>${product.name ?? ""}</h3>
          <div class="price-row">
            <strong>${formatPrice(price)}</strong>
            ${product.originalPrice ? `<del>${formatPrice(product.originalPrice)}</del>` : ""}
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
  const product = state.products.find(item => Number(item.id) === Number(id));
  if (!product || (Number(product.stock) || 0) === 0) return;

  const existing = state.cart.find(item => Number(item.id) === Number(id));
  const currentQtyInCart = existing ? Number(existing.quantity) || 0 : 0;

  if (currentQtyInCart + 1 > (Number(product.stock) || 0)) {
    alert("الكمية المطلوبة أكبر من المتاح في المخزون.");
    return;
  }

  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({
      ...product,
      customerPrice: getItemPrice(product),
      costPrice: getItemCost(product),
      quantity: 1
    });
  }

  saveState();
  renderCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter(item => Number(item.id) !== Number(id));
  saveState();
  renderCart();
}

function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const total = state.cart.reduce(
    (sum, item) => sum + getItemPrice(item) * (Number(item.quantity) || 0),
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
              <span>${item.quantity} × ${formatPrice(getItemPrice(item))}</span>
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

// 1. إدارة المخازن
function addWarehouse(name, location) {
  state.warehouses.push({
    id: Date.now(),
    name,
    location,
    stock: []
  });
  saveState();
}

// 2. تحديد التارجت وتسجيل المبيعات
function setTarget(amount) {
  state.target = Math.max(0, Number(amount) || 0);
  saveState();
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
  saveState();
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

const adminTargetDisplay = document.getElementById("adminTargetDisplay");
const adminAchievedDisplay = document.getElementById("adminAchievedDisplay");
const adminRemainingDisplay = document.getElementById("adminRemainingDisplay");
const adminStockDisplay = document.getElementById("adminStockDisplay");
const adminPriceDiffDisplay = document.getElementById("adminPriceDiffDisplay");
const adminProfitMarginDisplay = document.getElementById("adminProfitMarginDisplay");

function renderAdminFinancials() {
  updateFinancials();

  const targetVal = Number(state.target) || 0;
  const achievedQty = Array.isArray(state.sales)
    ? state.sales.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
    : 0;
  const remainingQty = Math.max(0, targetVal - achievedQty);
  const totalStock = Array.isArray(state.products)
    ? state.products.reduce((sum, item) => sum + (Number(item.stock) || 0), 0)
    : 0;
  const totalSales = Array.isArray(state.sales)
    ? state.sales.reduce((sum, item) => sum + (Number(item.totalSale) || 0), 0)
    : 0;
  const totalCost = Array.isArray(state.sales)
    ? state.sales.reduce((sum, item) => sum + (Number(item.totalCost) || 0), 0)
    : 0;
  const netProfit = totalSales - totalCost;
  const marginValue = Number(state.profitMargin) || 0;

  if (targetDisplay) targetDisplay.textContent = targetVal;
  if (salesTotalDisplay) salesTotalDisplay.textContent = totalSales;
  if (cashDrawerDisplay) cashDrawerDisplay.textContent = state.cashDrawer ?? 0;
  if (profitMarginDisplay) profitMarginDisplay.textContent = `${marginValue}%`;

  if (adminTargetDisplay) adminTargetDisplay.textContent = targetVal;
  if (adminAchievedDisplay) adminAchievedDisplay.textContent = achievedQty;
  if (adminRemainingDisplay) adminRemainingDisplay.textContent = remainingQty;
  if (adminStockDisplay) adminStockDisplay.textContent = totalStock;
  if (adminPriceDiffDisplay) adminPriceDiffDisplay.textContent = netProfit.toFixed(2).replace(".00", "");
  if (adminProfitMarginDisplay) adminProfitMarginDisplay.textContent = `${marginValue}%`;
}

if (setTargetBtn) {
  setTargetBtn.addEventListener("click", () => {
    setTarget(targetInput?.value);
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

const addProductForm = document.getElementById("addProductForm");
if (addProductForm) {
  addProductForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("prodName")?.value.trim() || "";
    const cost = Number(document.getElementById("prodCost")?.value) || 0;
    const price = Number(document.getElementById("prodPrice")?.value) || 0;
    const stock = Number(document.getElementById("prodStock")?.value);
    const statusEl = document.getElementById("adminStatus");

    if (!name || price <= 0 || Number.isNaN(stock) || stock < 0) return;

    const existing = state.products.find((p) => p.name === name);
    if (existing) {
      existing.customerPrice = price;
      existing.price = price;
      existing.costPrice = cost;
      existing.stock = stock;
    } else {
      state.products.push({
        id: Date.now(),
        name,
        customerPrice: price,
        price,
        costPrice: cost,
        stock
      });
    }

    saveState();
    renderProducts();
    renderAdminFinancials();

    addProductForm.reset();
    if (statusEl) {
      statusEl.textContent = "تم حفظ المنتج وتحديث المخزون بنجاح!";
      setTimeout(() => (statusEl.textContent = ""), 3000);
    }
  });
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
    (sum, item) => sum + getItemPrice(item) * (Number(item.quantity) || 0),
    0
  );
  const message = `طلب من متجر سلاح التلميذ:%0A${lines.join("%0A")}%0Aالإجمالي: ${formatPrice(total)}`;
  window.open(`https://wa.me/?text=${message}`, "_blank");
});

async function init() {
  const saved = loadSavedState();
  const [products, coupons] = await Promise.all([
    fetchJsonSafe("data/products.json", []),
    fetchJsonSafe("data/coupons.json", [])
  ]);

  if (saved && Array.isArray(saved.products) && saved.products.length > 0) {
    state.products = saved.products;
  } else {
    state.products = Array.isArray(products) ? products : [];
  }

  if (saved && Array.isArray(saved.coupons) && saved.coupons.length > 0) {
    state.coupons = saved.coupons;
  } else {
    state.coupons = Array.isArray(coupons) ? coupons : [];
  }

  if (saved) {
    state.cart = Array.isArray(saved.cart) ? saved.cart : [];
    state.warehouses = Array.isArray(saved.warehouses) ? saved.warehouses : [];
    state.target = Number(saved.target) || 0;
    state.sales = Array.isArray(saved.sales) ? saved.sales : [];
    state.cashDrawer = Number(saved.cashDrawer) || 0;
    state.profitMargin = Number(saved.profitMargin) || 0;
  }

  populateSelect(stageFilter, unique(state.products.map(item => item.stage)));
  populateSelect(subjectFilter, unique(state.products.map(item => item.subject)));
  populateSelect(gradeFilter, unique(state.products.map(item => item.grade)));

  renderProducts();
  renderCoupons();
  renderProducts();
  
  renderCart();
  renderAdminFinancials();
  saveState();
}

init();
// لو عندك مودال أو قسم لإدارة المتجر في index.html (مثلاً id="adminModal" أو id="adminPanel")
// وزر إدارة المتجر (مثلاً id="openAdminBtn")
function openAdmin() {
  const password = prompt("أدخل كلمة المرور لإدارة المتجر:");
  if (password === null) return;

  // غيّر "1234" بالباسوورد اللي عايزه
  if (password !== "1234") {
    alert("كلمة المرور غير صحيحة");
    return;
  }

  const adminModal =
    document.getElementById("adminModal") ||
    document.getElementById("adminPanel") ||
    document.querySelector(".admin-modal, .admin-panel");

  if (adminModal) {
    adminModal.classList.remove("hidden", "d-none");
    adminModal.classList.add("open", "active", "show");
    adminModal.style.display = "block";
    adminModal.setAttribute("aria-hidden", "false");
  } else {
    alert("تم التحقق من كلمة المرور، لكن عنصر لوحة الإدارة غير موجود في الصفحة.");
  }

  if (typeof renderAdminFinancials === "function") {
    renderAdminFinancials();
  }
}
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".admin-trigger").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (typeof openAdmin === "function") {
        openAdmin();
      }
    });
  });
});

