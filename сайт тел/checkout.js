/**
 * Страница оформления: корзина из sessionStorage, форма доставки и оплаты (демо).
 */
const CART_KEY = "telmarket_cart_v1";
const ORDERS_KEY = "telmarket_orders_v1";

const checkoutEmpty = document.getElementById("checkoutEmpty");
const checkoutFlow = document.getElementById("checkoutFlow");
const checkoutSuccess = document.getElementById("checkoutSuccess");
const checkoutLines = document.getElementById("checkoutLines");
const checkoutTotal = document.getElementById("checkoutTotal");
const orderForm = document.getElementById("orderForm");
const cardDemoBlock = document.getElementById("cardDemoBlock");
const checkoutError = document.getElementById("checkoutError");
const orderIdDisplay = document.getElementById("orderIdDisplay");

function formatPrice(n) {
  return `${Number(n).toLocaleString("ru-RU")} ₽`;
}

function loadCartRaw() {
  try {
    const raw = sessionStorage.getItem(CART_KEY);
    if (!raw) return {};
    const o = JSON.parse(raw);
    return typeof o === "object" && o !== null ? o : {};
  } catch {
    return {};
  }
}

function getProductById(catalog, id) {
  return catalog.find((p) => p.id === id);
}

function toggleCardFields() {
  const pay = orderForm.querySelector('input[name="payment"]:checked');
  const show = pay && pay.value === "card";
  cardDemoBlock.hidden = !show;
  cardDemoBlock.querySelectorAll("input").forEach((inp) => {
    inp.required = show;
    if (!show) inp.setCustomValidity("");
  });
}

function digitsOnly(s) {
  return String(s || "").replace(/\D/g, "");
}

function validateCardDemo() {
  const num = digitsOnly(orderForm.querySelector('[name="cardNumber"]').value);
  const exp = orderForm.querySelector('[name="cardExpiry"]').value.trim();
  const cvv = digitsOnly(orderForm.querySelector('[name="cardCvv"]').value);
  if (num.length < 16) return "Введите 16 цифр номера карты (демо).";
  if (!/^\d{2}\/\d{2}$/.test(exp)) return "Срок: формат ММ/ГГ.";
  const cvvOk = cvv.length === 3 || cvv.length === 4;
  if (!cvvOk) return "Введите CVV (3–4 цифры).";
  return "";
}

function appendOrder(order) {
  try {
    const raw = localStorage.getItem(ORDERS_KEY) || "[]";
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return;
    arr.push(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(arr));
  } catch (e) {
    console.error(e);
  }
}

function init() {
  const catalog = window.TelMarketCatalog.load();
  const cart = loadCartRaw();
  const ids = Object.keys(cart).filter((id) => cart[id] > 0);

  if (ids.length === 0) {
    checkoutEmpty.hidden = false;
    checkoutFlow.hidden = true;
    checkoutSuccess.hidden = true;
    return;
  }

  checkoutEmpty.hidden = true;
  checkoutFlow.hidden = false;
  checkoutSuccess.hidden = true;

  let total = 0;
  const lineHtml = ids
    .map((id) => {
      const p = getProductById(catalog, id);
      if (!p) return "";
      const qty = cart[id];
      const lineSum = p.price * qty;
      total += lineSum;
      return `<li class="checkout-line">
        <div>
          <span class="checkout-line__name">${escapeHtml(p.name)}</span>
          <span class="checkout-line__meta">${escapeHtml(p.brand)} · ${qty} шт. × ${formatPrice(p.price)}</span>
        </div>
        <span class="checkout-line__price">${formatPrice(lineSum)}</span>
      </li>`;
    })
    .filter(Boolean)
    .join("");

  if (!lineHtml) {
    sessionStorage.removeItem(CART_KEY);
    checkoutEmpty.hidden = false;
    checkoutFlow.hidden = true;
    return;
  }

  checkoutLines.innerHTML = lineHtml;
  checkoutTotal.textContent = formatPrice(total);

  orderForm.querySelectorAll('input[name="payment"]').forEach((r) => {
    r.addEventListener("change", toggleCardFields);
  });
  toggleCardFields();

  orderForm.addEventListener("submit", (e) => {
    e.preventDefault();
    checkoutError.textContent = "";

    const customerName = orderForm.customerName.value.trim();
    const phone = orderForm.phone.value.trim();
    const city = orderForm.city.value.trim();
    const address = orderForm.address.value.trim();
    const payment = orderForm.querySelector('input[name="payment"]:checked')?.value || "cash";

    if (!customerName || !phone || !city || !address) {
      checkoutError.textContent = "Заполните все обязательные поля доставки.";
      return;
    }

    if (payment === "card") {
      const err = validateCardDemo();
      if (err) {
        checkoutError.textContent = err;
        return;
      }
    }

    const orderId = "AM-" + Date.now().toString(36).toUpperCase();
    const items = ids
      .map((id) => {
        const p = getProductById(catalog, id);
        if (!p) return null;
        return {
          id: p.id,
          name: p.name,
          brand: p.brand,
          qty: cart[id],
          price: p.price,
        };
      })
      .filter(Boolean);

    const order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customer: { name: customerName, phone, city, address },
      comment: orderForm.comment.value.trim(),
      payment,
      items,
      total,
    };
    appendOrder(order);

    sessionStorage.removeItem(CART_KEY);

    checkoutFlow.hidden = true;
    checkoutSuccess.hidden = false;
    orderIdDisplay.textContent = orderId;
  });
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  return d.innerHTML;
}

init();
