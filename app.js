const state = { products: [], coupons: [], cart: [], warehouses: [], target: "", sales: [], cashDrawer: 0, profitMargin: 0 };

warehouses: [], target: "",
  
const productGrid = document.querySelector("#productGrid");
const couponGrid = document.querySelector("#couponGrid");
const searchInput = document.querySelector("#searchInput");
const stageFilter = document.querySelector("#stageFilter");
const subjectFilter = document.querySelector("#subjectFilter");
const gradeFilter = document.querySelector("#gradeFilter");
const cartDrawer = document.querySelector("#cartDrawer");
const backdrop = document.querySelector("#backdrop");

function formatPrice(value) {
  return `${Number(value).toFixed(2).replace(".00", "")} ج.م`;
}

function populateSelect(select, values) {
  values.sort((a, b) => a.localeCompare(b, "ar"));
  values.forEach(value => {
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
  const query = searchInput.value.trim().toLowerCase();
  const stage = stageFilter.value;
  const subject = subjectFilter.value;
  const grade = gradeFilter.value;
  const filtered = state.products.filter(product =>
    (!query || `${product.name} ${product.subject}`.toLowerCase().includes(query)) &&
    (!stage || product.stage === stage) &&
    (!subject || product.subject === subject) &&
    (!grade || product.grade === grade)
  );

  document.querySelector("#resultCount").textContent = `${filtered.length} كتاب`;
  productGrid.innerHTML = filtered.map(product => `
    <article class="product-card">
      <div class="product-cover">
        <span class="stock">${product.stock} قطعة</span>
      </div>
      <div class="product-info">
        <span class="product-tags">${product.stage} · الصف ${product.grade}</span>
        <h3>${product.name}</h3>
        <div class="price-row">
          <strong>${formatPrice(product.customerPrice)}</strong>
          <del>${formatPrice(product.originalPrice)}</del>
        </div>
        <button class="add-button" data-id="${product.id}" ${product.stock === 0 ? "disabled" : ""}>
          ${product.stock === 0 ? "غير متوفر" : "أضف للسلة"}
        </button>
      </div>
    </article>
  `).join("");
}

function renderCoupons() {
  couponGrid.innerHTML = state.coupons.map(coupon => `
    <article class="coupon-card">
      <strong>${coupon.name}</strong>
      <span>${coupon.eligible}</span>
      <strong>${formatPrice(coupon.value)}</strong>
      <span>${coupon.quantity} كوبون متاح</span>
    </article>
  `).join("");
}

function addToCart(id) {
  const product = state.products.find(item => item.id === id);
  if (!product || product.stock === 0) return;
  const existing = state.cart.find(item => item.id === id);
  if (existing) existing.quantity += 1;
  else state.cart.push({ ...product, quantity: 1 });
  renderCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter(item => item.id !== id);
  renderCart();
}

function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = state.cart.reduce((sum, item) => sum + item.customerPrice * item.quantity, 0);
  document.querySelector("#cartCount").textContent = count;
  document.querySelector("#cartTotal").textContent = formatPrice(total);
  document.querySelector("#cartItems").innerHTML = state.cart.length ? state.cart.map(item => `
    <div class="cart-item">
      <div><strong>${item.name}</strong><br><span>${item.quantity} × ${formatPrice(item.customerPrice)}</span></div>
      <button type="button" data-remove="${item.id}" aria-label="حذف">حذف</button>
    </div>
  `).join("") : "<p>السلة فارغة</p>";
}

function openCart() {
  cartDrawer.classList.add("open");
  backdrop.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
}

function closeCart() {
  cartDrawer.classList.remove("open");
  backdrop.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
}

async function init() {
  const [products, coupons] = await Promise.all([
    fetch("data/products.json").then(response => response.json()),
        fetch("data/coupons.json").then((response) => response.json())
  ]);
  state.products = products;
  state.coupons = coupons;
  populateSelect(stageFilter, unique(products.map(item => item.stage)));
  populateSelect(subjectFilter, unique(products.map(item => item.subject)));
  populateSelect(gradeFilter, unique(products.map(item => item.grade)));
  renderProducts();
  renderCoupons();
  renderCart();
}

[searchInput, stageFilter, subjectFilter, gradeFilter].forEach(control =>
  control.addEventListener(control.type === "search" ? "input" : "change", renderProducts)
);
productGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-id]");
  if (button) addToCart(Number(button.dataset.id));
});
document.querySelector("#cartItems").addEventListener("click", event => {
  const button = event.target.closest("[data-remove]");
  if (button) removeFromCart(Number(button.dataset.remove));
});
document.querySelector("#cartButton").addEventListener("click", openCart);
document.querySelector("#closeCart").addEventListener("click", closeCart);
backdrop.addEventListener("click", closeCart);
document.querySelector("#checkoutButton").addEventListener("click", () => {
  if (!state.cart.length) return;
  const lines = state.cart.map(item => `- ${item.name} × ${item.quantity}`);
  const total = state.cart.reduce((sum, item) => sum + item.customerPrice * item.quantity, 0);
  const message = `طلب من متجر سلاح التلميذ:%0A${lines.join("%0A")}%0Aالإجمالي: ${formatPrice(total)}`;
  window.open(`https://wa.me/?text=${message}`, "_blank");
});

init();
// 1. إدارة المخازن
function addWarehouse(name, location) {
  state.warehouses.push({
    id: Date.now(),
    name: name,
    location: location,
    stock: []
  });
}
// 2. تحديد التارجت وتسجيل المبيعات
function setTarget(amount) {
  state.target = Number(amount);
}

function recordSale(itemName, quantity, salePrice, costPrice) {
  const totalSale = quantity * salePrice;
  const totalCost = quantity * costPrice;
  
  state.sales.push({
    id: Date.now(),
    item: itemName,
    quantity: quantity,
    totalSale: totalSale,
    totalCost: totalCost,
    date: new Date().toISOString()
  });

  updateFinancials();
}
// 2. تحديد التارجت وتسجيل المبيعات
function setTarget(amount) {
  state.target = Number(amount);
}

function recordSale(itemName, quantity, salePrice, costPrice) {
  const totalSale = quantity * salePrice;
  const totalCost = quantity * costPrice;
  
  state.sales.push({
    id: Date.now(),
    item: itemName,
    quantity: quantity,
    totalSale: totalSale,
    totalCost: totalCost,
    date: new Date().toISOString()
  });

  updateFinancials();
}
// 3. حساب فلوس الدرج وهامش الربح
function updateFinancials() {
  let totalRevenue = 0;
  let totalProfit = 0;

  state.sales.forEach(sale => {
    totalRevenue += sale.totalSale;
    totalProfit += (sale.totalSale - sale.totalCost);
  });

  state.cashDrawer = totalRevenue;
  state.profitMargin = totalRevenue > 0 ? Number(((totalProfit / totalRevenue) * 100).toFixed(2)) : 0;
}
const targetInput = document.getElementById("targetInput");
const setTargetBtn = document.getElementById("setTargetBtn");
const saleQtyInput = document.getElementById("saleQtyInput");
const recordSaleBtn = document.getElementById("recordSaleBtn");

const targetDisplay = document.getElementById("targetDisplay");
const salesTotalDisplay = document.getElementById("salesTotalDisplay");
const cashDrawerDisplay = document.getElementById("cashDrawerDisplay");
const profitMarginDisplay = document.getElementById("profitMarginDisplay");

function renderAdminFinancials() {
  if (targetDisplay) targetDisplay.textContent = state.target ?? 0;

  const totalSales = Array.isArray(state.sales)
    ? state.sales.reduce((sum, item) => sum + (Number(item.total) || 0), 0)
    : 0;

  if (salesTotalDisplay) salesTotalDisplay.textContent = totalSales;
  if (cashDrawerDisplay) cashDrawerDisplay.textContent = state.cashDrawer ?? 0;

  const marginValue = Number(state.profitMargin) || 0;
  if (profitMarginDisplay) profitMarginDisplay.textContent = `${marginValue}%`;
}

if (setTargetBtn) {
  setTargetBtn.addEventListener("click", () => {
    const newTarget = Number(targetInput?.value) || 0;
    state.target = newTarget;
    if (typeof updateFinancials === "function") {
      updateFinancials();
    }
    renderAdminFinancials();
  });
}

if (recordSaleBtn) {
  recordSaleBtn.addEventListener("click", () => {
    const qty = Number(saleQtyInput?.value) || 0;
    if (qty <= 0) return;

    if (typeof recordSale === "function") {
      recordSale(qty);
    }
    if (typeof updateFinancials === "function") {
      updateFinancials();
    }
    renderAdminFinancials();
    if (saleQtyInput) saleQtyInput.value = "";
  });
}

renderAdminFinancials();
