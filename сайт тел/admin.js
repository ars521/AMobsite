/**
 * Админка: таблица товаров, фото (URL или файл), сохранение в TelMarketCatalog.
 */
const tbody = document.getElementById("adminRows");
const btnAdd = document.getElementById("btnAdd");
const btnSave = document.getElementById("btnSave");
const btnReset = document.getElementById("btnReset");
const adminStatus = document.getElementById("adminStatus");

let rows = [];

function setStatus(text) {
  adminStatus.textContent = text || "";
}

function newId() {
  return "item-" + Date.now();
}

/**
 * Обновляет превью картинки в строке таблицы.
 */
function syncPreview(tr) {
  const ta = tr.querySelector(".inp-image");
  const img = tr.querySelector(".admin-thumb");
  if (!img) return;
  const v = ta && ta.value ? ta.value.trim() : "";
  if (v && (v.startsWith("data:image/") || /^https?:\/\//i.test(v))) {
    img.src = v;
    img.style.display = "";
  } else {
    img.removeAttribute("src");
    img.style.display = "none";
  }
}

/**
 * Рисует строки таблицы из массива rows.
 */
function renderTable() {
  tbody.innerHTML = rows
    .map(
      (p) => `
    <tr>
      <td class="col-id"><input type="text" class="inp-id" value="${escAttr(p.id)}" aria-label="ID" /></td>
      <td class="col-brand"><input type="text" class="inp-brand" value="${escAttr(p.brand)}" aria-label="Бренд" /></td>
      <td><input type="text" class="inp-name" value="${escAttr(p.name)}" aria-label="Название" /></td>
      <td><input type="text" class="inp-specs" value="${escAttr(p.specs)}" aria-label="Краткое описание" /></td>
      <td class="col-details"><textarea class="inp-details" rows="4" aria-label="Подробные характеристики" placeholder="Каждая строка — отдельный пункт">${escAttr(p.details || "")}</textarea></td>
      <td class="col-tags"><input type="text" class="inp-tags" value="${escAttr((p.tags || []).join(", "))}" aria-label="Теги через запятую" placeholder="5G, Смартфон, …" /></td>
      <td class="col-price"><input type="number" class="inp-price" min="0" step="1" value="${Number(p.price) || 0}" aria-label="Цена" /></td>
      <td class="col-photo">
        <div class="admin-photo-box">
          <img class="admin-thumb" alt="" width="56" height="56" style="display:none" />
          <textarea class="inp-image" rows="2" placeholder="https://… или загрузите файл">${escAttr(p.image || "")}</textarea>
          <label class="admin-file-label"><input type="file" class="inp-file" accept="image/*" /> Файл</label>
          <button type="button" class="btn-clear-img">Сброс фото</button>
        </div>
      </td>
      <td class="col-actions"><button type="button" class="btn-row-del">Удалить</button></td>
    </tr>`
    )
    .join("");

  tbody.querySelectorAll("tr").forEach((tr) => syncPreview(tr));
}

tbody.addEventListener("input", (e) => {
  if (e.target.classList.contains("inp-image")) {
    const tr = e.target.closest("tr");
    if (tr) syncPreview(tr);
  }
});

tbody.addEventListener("change", (e) => {
  const input = e.target;
  if (!input.classList.contains("inp-file") || !input.files || !input.files[0]) return;
  const file = input.files[0];
  if (!file.type.startsWith("image/")) {
    setStatus("Нужен файл изображения (JPEG, PNG, WebP…).");
    input.value = "";
    return;
  }
  const tr = input.closest("tr");
  const reader = new FileReader();
  reader.onload = () => {
    const ta = tr.querySelector(".inp-image");
    if (ta) ta.value = reader.result;
    syncPreview(tr);
    setStatus("Фото вставлено в строку. Нажмите «Сохранить всё».");
  };
  reader.readAsDataURL(file);
  input.value = "";
});

tbody.addEventListener("click", (e) => {
  const clearBtn = e.target.closest(".btn-clear-img");
  if (clearBtn && tbody.contains(clearBtn)) {
    const tr = clearBtn.closest("tr");
    const ta = tr.querySelector(".inp-image");
    const fi = tr.querySelector(".inp-file");
    if (ta) ta.value = "";
    if (fi) fi.value = "";
    syncPreview(tr);
    setStatus("Фото очищено в строке. Сохраните изменения.");
    return;
  }

  const btn = e.target.closest(".btn-row-del");
  if (!btn || !tbody.contains(btn)) return;
  rows = readFromDom();
  const tr = btn.closest("tr");
  const idx = tr ? Array.from(tbody.querySelectorAll("tr")).indexOf(tr) : -1;
  if (idx >= 0) rows.splice(idx, 1);
  renderTable();
  setStatus("Строка удалена (не забудьте «Сохранить всё», чтобы зафиксировать).");
});

function escAttr(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function readFromDom() {
  const trs = tbody.querySelectorAll("tr");
  const out = [];
  trs.forEach((tr) => {
    let id = tr.querySelector(".inp-id")?.value?.trim() || "";
    if (!id) id = newId();
    const brand = tr.querySelector(".inp-brand")?.value?.trim() || "Poco";
    const name = tr.querySelector(".inp-name")?.value?.trim() || "Без названия";
    const specs = tr.querySelector(".inp-specs")?.value?.trim() || "";
    const details = tr.querySelector(".inp-details")?.value?.trim() || "";
    const tagsRaw = tr.querySelector(".inp-tags")?.value?.trim() || "";
    const price = Number(tr.querySelector(".inp-price")?.value) || 0;
    const image = tr.querySelector(".inp-image")?.value?.trim() || "";
    out.push(
      window.TelMarketCatalog.normalizeProduct({
        id,
        brand,
        name,
        specs,
        details,
        tags: tagsRaw,
        price,
        image,
      })
    );
  });
  return dedupeIds(out);
}

function dedupeIds(list) {
  const seen = new Set();
  return list.map((p) => {
    let id = p.id;
    let n = 2;
    while (seen.has(id)) {
      id = `${p.id}-${n}`;
      n += 1;
    }
    seen.add(id);
    return { ...p, id };
  });
}

btnAdd.addEventListener("click", () => {
  rows.push({
    id: newId(),
    brand: "Poco",
    name: "",
    specs: "",
    details: "",
    tags: [],
    price: 0,
    image: "",
  });
  renderTable();
  setStatus("Добавлена пустая строка. Заполните и нажмите «Сохранить всё».");
});

btnSave.addEventListener("click", () => {
  rows = readFromDom();
  const saved = window.TelMarketCatalog.save(rows);
  if (saved === null) {
    setStatus("Не удалось сохранить: слишком много данных (часто из‑за больших фото). Сожмите картинку или укажите URL.");
    rows = window.TelMarketCatalog.load();
    renderTable();
    return;
  }
  rows = saved;
  renderTable();
  setStatus("Сохранено. Откройте главную страницу — каталог обновлён.");
});

btnReset.addEventListener("click", () => {
  if (
    !confirm(
      "Заменить весь каталог встроенным списком (с тегами для фильтров)? Текущие правки пропадут."
    )
  ) {
    return;
  }
  rows = window.TelMarketCatalog.resetToDefaults();
  renderTable();
  setStatus("Каталог сброшен к значениям по умолчанию.");
});

function init() {
  rows = window.TelMarketCatalog.load();
  renderTable();
  setStatus("");
}

init();
