/** Ключ корзины в sessionStorage (общий с checkout.js). */
const CART_KEY = "telmarket_cart_v1";

/** Актуальный каталог из localStorage (обновляется при загрузке страницы). */
let PRODUCTS = [];

let activeBrand = "all";
/** Выбранные теги для фильтра (хотя бы один совпадает с товаром). */
const selectedTags = new Set();
/** Границы цены; null = без ограничения. */
let priceMinVal = null;
let priceMaxVal = null;

let cart = {};

const grid = document.getElementById("productGrid");
const filterBar = document.getElementById("filterBar");
const tagFilterBar = document.getElementById("tagFilterBar");
const priceMinInput = document.getElementById("priceMin");
const priceMaxInput = document.getElementById("priceMax");
const priceApplyBtn = document.getElementById("priceApply");
const filterResetAllBtn = document.getElementById("filterResetAll");

const cartPanel = document.getElementById("cartPanel");
const cartBackdrop = document.getElementById("cartBackdrop");
const cartToggle = document.getElementById("cartToggle");
const cartClose = document.getElementById("cartClose");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");
const leadForm = document.getElementById("leadForm");
const formNote = document.getElementById("formNote");

const aiChatToggle = document.getElementById("aiChatToggle");
const aiChatPanel = document.getElementById("aiChatPanel");
const aiChatBackdrop = document.getElementById("aiChatBackdrop");
const aiChatClose = document.getElementById("aiChatClose");
const aiChatMessages = document.getElementById("aiChatMessages");
const aiChatForm = document.getElementById("aiChatForm");
const aiChatInput = document.getElementById("aiChatInput");

function loadCart() {
  try {
    const raw = sessionStorage.getItem(CART_KEY);
    if (!raw) return {};
    const o = JSON.parse(raw);
    return typeof o === "object" && o !== null ? o : {};
  } catch {
    return {};
  }
}

function persistCart() {
  try {
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (e) {
    console.error(e);
  }
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  return d.innerHTML;
}

function escAttr(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function hasDisplayableImage(p) {
  const u = p && p.image;
  if (!u || typeof u !== "string") return false;
  return u.startsWith("data:image/") || /^https?:\/\//i.test(u);
}

/**
 * Собирает все уникальные теги из каталога.
 */
function collectAllTags() {
  const set = new Set();
  PRODUCTS.forEach((p) => {
    (p.tags || []).forEach((t) => {
      if (t) set.add(t);
    });
  });
  return [...set].sort((a, b) => a.localeCompare(b, "ru"));
}

/**
 * Отфильтрованный список с учётом бренда, цены и тегов.
 */
function getFilteredProducts() {
  let list = activeBrand === "all" ? [...PRODUCTS] : PRODUCTS.filter((p) => p.brand === activeBrand);
  if (priceMinVal != null && Number.isFinite(priceMinVal)) {
    list = list.filter((p) => p.price >= priceMinVal);
  }
  if (priceMaxVal != null && Number.isFinite(priceMaxVal)) {
    list = list.filter((p) => p.price <= priceMaxVal);
  }
  if (selectedTags.size > 0) {
    list = list.filter((p) => {
      const tags = p.tags || [];
      return [...selectedTags].some((st) => tags.includes(st));
    });
  }
  return list;
}

function pruneSelectedTags() {
  const valid = new Set(collectAllTags());
  [...selectedTags].forEach((t) => {
    if (!valid.has(t)) selectedTags.delete(t);
  });
}

function reloadCatalogFromStorage() {
  PRODUCTS = window.TelMarketCatalog.load();
  Object.keys(cart).forEach((id) => {
    if (!PRODUCTS.some((p) => p.id === id)) delete cart[id];
  });
  persistCart();
  pruneSelectedTags();
  renderBrandFilters();
  renderTagFilters();
  renderProducts();
  updateCartUi();
}

function renderBrandFilters() {
  if (!filterBar) return;
  const brands = [...new Set(PRODUCTS.map((p) => p.brand).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "ru")
  );
  const buttons = [
    `<button type="button" class="filter-btn${activeBrand === "all" ? " is-active" : ""}" data-brand="all">Все</button>`,
    ...brands.map(
      (b) =>
        `<button type="button" class="filter-btn${activeBrand === b ? " is-active" : ""}" data-brand="${escAttr(
          b
        )}">${esc(b)}</button>`
    ),
  ];
  filterBar.innerHTML = buttons.join("");
  filterBar.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBar.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeBrand = btn.getAttribute("data-brand") || "all";
      renderProducts();
    });
  });
}

function renderTagFilters() {
  if (!tagFilterBar) return;
  const tags = collectAllTags();
  if (tags.length === 0) {
    tagFilterBar.innerHTML = '<span class="filter-tags-hint">Добавьте теги в админке у товаров — здесь появятся фильтры.</span>';
    return;
  }
  tagFilterBar.innerHTML = tags
    .map(
      (t) =>
        `<button type="button" class="filter-tag${selectedTags.has(t) ? " is-active" : ""}" data-tag="${escAttr(
          t
        )}">${esc(t)}</button>`
    )
    .join("");
  tagFilterBar.querySelectorAll(".filter-tag").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tag = btn.getAttribute("data-tag");
      if (!tag) return;
      if (selectedTags.has(tag)) {
        selectedTags.delete(tag);
        btn.classList.remove("is-active");
      } else {
        selectedTags.add(tag);
        btn.classList.add("is-active");
      }
      renderProducts();
    });
  });
}

function applyPriceFilter() {
  const minV = priceMinInput?.value?.trim();
  const maxV = priceMaxInput?.value?.trim();
  priceMinVal = minV === "" ? null : Number(minV);
  priceMaxVal = maxV === "" ? null : Number(maxV);
  if (priceMinVal != null && !Number.isFinite(priceMinVal)) priceMinVal = null;
  if (priceMaxVal != null && !Number.isFinite(priceMaxVal)) priceMaxVal = null;
  if (
    priceMinVal != null &&
    priceMaxVal != null &&
    priceMinVal > priceMaxVal
  ) {
    alert("«Цена от» не может быть больше «до».");
    return;
  }
  renderProducts();
}

function resetAllFilters() {
  activeBrand = "all";
  selectedTags.clear();
  priceMinVal = null;
  priceMaxVal = null;
  if (priceMinInput) priceMinInput.value = "";
  if (priceMaxInput) priceMaxInput.value = "";
  renderBrandFilters();
  renderTagFilters();
  renderProducts();
}

if (priceApplyBtn) priceApplyBtn.addEventListener("click", applyPriceFilter);
if (filterResetAllBtn) filterResetAllBtn.addEventListener("click", resetAllFilters);

function formatPrice(n) {
  return `${n.toLocaleString("ru-RU")} ₽`;
}

function renderProducts() {
  const list = getFilteredProducts();
  if (PRODUCTS.length === 0) {
    grid.innerHTML = '<p class="catalog-empty">В каталоге пока нет товаров. Добавьте карточки в <a href="admin.html">админ-панели</a>.</p>';
    return;
  }
  if (list.length === 0) {
    grid.innerHTML =
      '<p class="catalog-empty">Ничего не найдено по фильтрам. Попробуйте сбросить фильтры или изменить цену и теги.</p>';
    return;
  }
  grid.innerHTML = list
    .map((p) => {
      const media = hasDisplayableImage(p)
        ? `<div class="card__media"><img src="${escAttr(p.image)}" alt="${esc(p.name)}" loading="lazy" /></div>`
        : `<div class="card__media card__media--placeholder" aria-hidden="true"></div>`;
      const detailsBlock =
        p.details && String(p.details).trim()
          ? `<details class="card__details-el">
          <summary class="card__details-summary">Подробные характеристики</summary>
          <pre class="card__details-pre">${esc(p.details)}</pre>
        </details>`
          : "";
      const tags = p.tags && p.tags.length
        ? `<ul class="card__tags">${p.tags.map((t) => `<li class="card__tag">${esc(t)}</li>`).join("")}</ul>`
        : "";
      return `
    <article class="card" data-id="${esc(p.id)}">
      ${media}
      <div class="card__body">
        <span class="card__brand">${esc(p.brand)}</span>
        <h3 class="card__title">${esc(p.name)}</h3>
        ${tags}
        <p class="card__specs">${esc(p.specs)}</p>
        ${detailsBlock}
        <div class="card__footer">
          <span class="price">${formatPrice(p.price)}</span>
          <button type="button" class="btn btn--primary add-to-cart" data-id="${esc(p.id)}">В корзину</button>
        </div>
      </div>
    </article>`;
    })
    .join("");
}

function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  updateCartUi();
}

function removeLine(id) {
  delete cart[id];
  updateCartUi();
}

function updateCartUi() {
  let count = 0;
  let sum = 0;
  const lines = [];
  for (const id of Object.keys(cart)) {
    const p = getProduct(id);
    if (!p) continue;
    const qty = cart[id];
    count += qty;
    sum += p.price * qty;
    lines.push({ p, qty });
  }
  cartCount.textContent = String(count);
  cartTotal.textContent = formatPrice(sum);
  persistCart();

  if (lines.length === 0) {
    cartItems.innerHTML = '<p class="cart-empty">Корзина пока пуста — добавьте товар из каталога.</p>';
  } else {
    cartItems.innerHTML = lines
      .map((row) => {
        const thumb = hasDisplayableImage(row.p)
          ? `<img class="cart-line__thumb" src="${escAttr(row.p.image)}" alt="" width="48" height="48" />`
          : `<span class="cart-line__thumb cart-line__thumb--empty" aria-hidden="true"></span>`;
        return `
      <div class="cart-line">
        ${thumb}
        <div class="cart-line__main">
          <div class="cart-line__title">${esc(row.p.name)}</div>
          <div class="cart-line__price">${row.qty} × ${formatPrice(row.p.price)}</div>
        </div>
        <span class="cart-line__price">${formatPrice(row.p.price * row.qty)}</span>
        <button type="button" data-remove="${esc(row.p.id)}">Убрать</button>
      </div>`;
      })
      .join("");
  }
}

function setCartOpen(open) {
  cartPanel.classList.toggle("is-open", open);
  cartBackdrop.hidden = !open;
  cartBackdrop.classList.toggle("is-open", open);
  cartToggle.setAttribute("aria-expanded", open ? "true" : "false");
  cartPanel.setAttribute("aria-hidden", open ? "false" : "true");
}

function setAiChatOpen(open) {
  if (!aiChatPanel) return;
  aiChatPanel.classList.toggle("is-open", open);
  if (aiChatBackdrop) aiChatBackdrop.hidden = !open;
  if (aiChatToggle) aiChatToggle.setAttribute("aria-expanded", open ? "true" : "false");
  aiChatPanel.setAttribute("aria-hidden", open ? "false" : "true");
}

/**
 * Оценка релевантности товара запросу (по каталогу на сайте).
 */
function scoreProductForQuery(p, q) {
  const ql = q.toLowerCase();
  const blob = `${p.name} ${p.specs} ${p.details || ""} ${(p.tags || []).join(" ")}`.toLowerCase();
  let score = 0;
  ql.split(/\s+/).forEach((w) => {
    if (w.length < 2) return;
    if (blob.includes(w)) score += 2;
  });
  if (/недорог|дешев|бюджет|до\s*1[05]\s*0{3}|до\s*20|подешевле/.test(ql) && p.price < 20000) score += 6;
  if (/недорог|дешев|бюджет/.test(ql) && p.price < 15000) score += 4;
  if (/камер|фото|сним|видео|съём/.test(ql) && (/мп|камер|insta|200\s*мп|108|50\s*мп|4k/i.test(blob) || /insta/i.test(p.name)))
    score += 6;
  if (/батар|аккумулятор|ёмк|долго|день без подзаряд/.test(ql) && /7000|6500|6000|5520|5160|много мач|ма·ч/i.test(blob))
    score += 5;
  if (/планшет|пад\b|pad/i.test(ql) && /планшет|pad/i.test(p.name + p.specs)) score += 8;
  if (/5g|5\s*г/.test(ql) && /5g/i.test(blob)) score += 4;
  if (/4g|lte|без\s*5g/.test(ql) && /4g|только 4g|lte/i.test(blob)) score += 3;
  if (/insta|экшн|спорт|велосипед/.test(ql) && /insta/i.test(p.name)) score += 8;
  if (/игр|игры|производител/.test(ql) && (p.price > 20000 || /snapdragon\s*[678]|gen\s*[34]|dimensity\s*[67]/i.test(blob)))
    score += 4;
  if (/amoled|амолед|экран/.test(ql) && /amoled|oled/i.test(blob)) score += 3;
  if (/зарядк|быстр.*заряд/.test(ql) && /100\s*вт|45\s*вт|33\s*вт/i.test(blob)) score += 2;
  if (/премиум|топ|флагман/.test(ql) && p.price > 28000) score += 3;
  return score;
}

function buildAssistantReply(userText) {
  const q = userText.trim();
  if (!q) return "Напишите запрос, например: «смартфон до 20 тысяч с 5G».";

  const scored = PRODUCTS.map((p) => ({ p, s: scoreProductForQuery(p, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.p.price - b.p.price);

  const top = scored.slice(0, 4);
  if (top.length === 0) {
    return "По этому запросу мало совпадений в каталоге. Уточните бюджет (в рублях), бренд или «планшет» / «камера» / «5G». Можно сбросить фильтры в каталоге и посмотреть все модели.";
  }

  const lines = top.map(
    (x, i) => `${i + 1}. ${x.p.name} — ${formatPrice(x.p.price)} (${x.p.brand})`
  );
  return `Вот что ближе всего к вашему запросу:\n\n${lines.join("\n")}\n\nОткройте раздел «Каталог» ниже и при необходимости сузьте фильтры по цене и тегам. На Авито могут быть дополнительные позиции — ссылка в шапке сайта.`;
}

function appendChatMessage(text, role) {
  if (!aiChatMessages) return;
  const div = document.createElement("div");
  div.className = `ai-chat__msg ai-chat__msg--${role}`;
  div.textContent = text;
  aiChatMessages.appendChild(div);
  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}

let aiWelcomeSent = false;

function ensureAiWelcome() {
  if (aiWelcomeSent || !aiChatMessages) return;
  aiWelcomeSent = true;
  appendChatMessage(
    "Привет! Опишите, что ищете: бюджет, 5G, хорошая камера, планшет, экшн-камера — подберу варианты из каталога AMob.",
    "bot"
  );
}

grid.addEventListener("click", (e) => {
  const addBtn = e.target.closest(".add-to-cart");
  if (addBtn) {
    addToCart(addBtn.getAttribute("data-id"));
    setCartOpen(true);
  }
});

cartItems.addEventListener("click", (e) => {
  const t = e.target;
  const id = t.getAttribute && t.getAttribute("data-remove");
  if (id) removeLine(id);
});

cartToggle.addEventListener("click", () => setCartOpen(!cartPanel.classList.contains("is-open")));
cartClose.addEventListener("click", () => setCartOpen(false));
cartBackdrop.addEventListener("click", () => setCartOpen(false));

checkoutBtn.addEventListener("click", () => {
  const keys = Object.keys(cart).filter((id) => cart[id] > 0 && getProduct(id));
  if (keys.length === 0) {
    alert("Добавьте хотя бы один товар в корзину.");
    return;
  }
  persistCart();
  setCartOpen(false);
  window.location.href = "checkout.html";
});

leadForm.addEventListener("submit", (e) => {
  e.preventDefault();
  formNote.textContent = "Заявка принята (демо). Мы перезвоним в течение часа.";
  leadForm.reset();
});

if (aiChatToggle && aiChatPanel) {
  aiChatToggle.addEventListener("click", () => {
    const open = !aiChatPanel.classList.contains("is-open");
    setAiChatOpen(open);
    if (open) ensureAiWelcome();
  });
}
if (aiChatClose) aiChatClose.addEventListener("click", () => setAiChatOpen(false));
if (aiChatBackdrop) aiChatBackdrop.addEventListener("click", () => setAiChatOpen(false));

if (aiChatForm && aiChatInput) {
  aiChatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = aiChatInput.value.trim();
    if (!text) return;
    appendChatMessage(text, "user");
    aiChatInput.value = "";
    const reply = buildAssistantReply(text);
    appendChatMessage(reply, "bot");
  });
}

window.addEventListener("pageshow", () => {
  cart = loadCart();
  reloadCatalogFromStorage();
});

cart = loadCart();
reloadCatalogFromStorage();
