/**
 * Хранилище каталога: ключ localStorage, дефолтные товары, загрузка и сохранение.
 */
(function () {
  const STORAGE_KEY = "telmarket_catalog_v5";

  /** Теги для фильтров по умолчанию (по id товара). */
  const TAGS_BY_ID = {
    "poco-m7-4g": ["Смартфон", "Только 4G", "Большой экран", "Большой аккумулятор", "Экран 120 Гц"],
    "poco-m7-5g": ["Смартфон", "5G", "Большой экран", "Экран 120 Гц"],
    "poco-m8-5g": ["Смартфон", "5G", "AMOLED", "Экран 120 Гц", "Средний класс"],
    "poco-m8-pro-5g": ["Смартфон", "5G", "AMOLED", "Быстрая зарядка", "Премиум"],
    "redmi-15c-4g": ["Смартфон", "Только 4G", "Бюджет", "Большой аккумулятор"],
    "redmi-15c-5g": ["Смартфон", "5G", "Бюджет", "Большой аккумулятор"],
    "redmi-15-5g": ["Смартфон", "5G", "Средний класс"],
    "redmi-note-15": ["Смартфон", "Мощная камера", "Большой аккумулятор", "Защита корпуса"],
    "redmi-note-15-5g": ["Смартфон", "5G", "Мощная камера"],
    "redmi-note-15-pro": ["Смартфон", "Мощная камера", "Защита корпуса", "Премиум"],
    "redmi-note-15-pro-plus": ["Смартфон", "5G", "Мощная камера", "Быстрая зарядка", "Премиум"],
    "poco-pad-m1": ["Планшет", "Большой экран", "Стереозвук"],
    "redmi-pad-2": ["Планшет", "Экран высокой частоты", "Dolby Atmos"],
    "redmi-pad-2-pro": ["Планшет", "Премиум", "Большой экран"],
    "xiaomi-pad-7": ["Планшет", "Премиум", "Флагман"],
    "insta360-go-3s-128": ["Экшн-камера", "4K-видео", "Стабилизация", "Компакт"],
    "insta360-go-3s-64": ["Экшн-камера", "4K-видео", "Стабилизация", "Компакт"],
  };

  // Стартовый каталог: краткое поле specs для карточки, details — полный список характеристик (строки через \n).
  const DEFAULT_PRODUCTS = [
    {
      id: "poco-m7-4g",
      brand: "Poco",
      name: "Poco M7 4G",
      specs: "6,9\" FHD+ 144 Гц · Snapdragon 685 · 7000 мА·ч",
      details:
        "Экран: 6,9\", IPS LCD, FHD+, 144 Гц\nПроцессор: Qualcomm Snapdragon 685\nПамять: 6/8 ГБ ОЗУ · 128/256 ГБ ПЗУ\nАккумулятор: 7000 мА·ч, зарядка 33 Вт, реверс 18 Вт\nКамера: 50 МП + 8 МП фронт\nЗащита: IP64\nОС: Android 15, HyperOS 2",
      price: 14990,
    },
    {
      id: "poco-m7-5g",
      brand: "Poco",
      name: "Poco M7 5G",
      specs: "6,88\" 120 Гц · Snapdragon 4 Gen 2 · 5160 мА·ч",
      details:
        "Экран: 6,88\", IPS LCD, 120 Гц\nПроцессор: Snapdragon 4 Gen 2\nПамять: 6/8 ГБ ОЗУ · 128 ГБ ПЗУ\nАккумулятор: 5160 мА·ч, зарядка 18 Вт\nКамера: 50 МП + 8 МП фронт\nОС: Android 14, HyperOS",
      price: 16990,
    },
    {
      id: "poco-m8-5g",
      brand: "Poco",
      name: "Poco M8 5G",
      specs: "6,77\" AMOLED 120 Гц · Snapdragon 6 Gen 3 · 5520 мА·ч",
      details:
        "Экран: 6,77\", AMOLED, 120 Гц, до 3200 нит\nПроцессор: Snapdragon 6 Gen 3\nПамять: до 12 ГБ ОЗУ · до 512 ГБ ПЗУ\nАккумулятор: 5520 мА·ч, быстрая зарядка 45 Вт\nКамера: 50 МП основная + фронт 20 МП\nОС: Android 15, HyperOS",
      price: 21990,
    },
    {
      id: "poco-m8-pro-5g",
      brand: "Poco",
      name: "Poco M8 Pro 5G",
      specs: "6,83\" 1,5K AMOLED · Snapdragon 7s Gen 4 · 100 Вт",
      details:
        "Экран: 6,83\", AMOLED 1,5K, Dolby Vision, HDR10+\nПроцессор: Snapdragon 7s Gen 4\nПамять: до 12 ГБ ОЗУ · до 512 ГБ ПЗУ\nАккумулятор: 6500 мА·ч (Si-C), зарядка 100 Вт\nКамера: 50 МП + 8 МП ультраширокая\nОхлаждение: POCO IceLoop\nОС: Android 15, HyperOS",
      price: 27990,
    },
    {
      id: "redmi-15c-4g",
      brand: "Redmi",
      name: "Redmi 15C 4G",
      specs: "6,9\" 120 Гц · до 8/256 ГБ · 6000 мА·ч",
      details:
        "Экран: 6,9\", IPS, HD+, 120 Гц\nПамять: 4/6/8 ГБ ОЗУ · 128/256 ГБ ПЗУ\nАккумулятор: 6000 мА·ч, зарядка 33 Вт\nКамера: 50 МП + фронтальная\nСеть: 4G LTE\nОС: HyperOS на базе Android",
      price: 9990,
    },
    {
      id: "redmi-15c-5g",
      brand: "Redmi",
      name: "Redmi 15C 5G",
      specs: "Dimensity 6300 · 50 МП · 33 Вт · IP64",
      details:
        "Экран: 6,9\", IPS LCD, 120 Гц\nПроцессор: MediaTek Dimensity 6300\nПамять: 4/6/8 ГБ ОЗУ · 128/256 ГБ ПЗУ\nАккумулятор: 6000 мА·ч, зарядка 33 Вт\nКамера: 50 МП + 8 МП фронт\nЗащита: IP64\nСеть: 5G",
      price: 12990,
    },
    {
      id: "redmi-15-5g",
      brand: "Redmi",
      name: "Redmi 15 5G",
      specs: "Средний класс 15-й линейки · 5G · большой экран",
      details:
        "Линейка Redmi 15 · поддержка 5G\nКрупный дисплей с высокой частотой обновления\nАккумулятор повышенной ёмкости\nОсновная камера высокого разрешения\nОС: HyperOS",
      price: 15990,
    },
    {
      id: "redmi-note-15",
      brand: "Redmi",
      name: "Redmi Note 15",
      specs: "108 МП · 6000 мА·ч · Titan durability",
      details:
        "Камера: основной модуль 108 МП\nАккумулятор: 6000 мА·ч\nКорпус: технология Titan Durability (ударопрочность)\nЭкран: высокая яркость и частота\nОС: HyperOS",
      price: 18990,
    },
    {
      id: "redmi-note-15-5g",
      brand: "Redmi",
      name: "Redmi Note 15 5G",
      specs: "108 МП · 5520 мА·ч · 5G",
      details:
        "Сеть: 5G\nКамера: 108 МП\nАккумулятор: 5520 мА·ч\nЭкран с плавной анимацией\nБыстрая зарядка (зависит от комплектации региона)",
      price: 20990,
    },
    {
      id: "redmi-note-15-pro",
      brand: "Redmi",
      name: "Redmi Note 15 Pro",
      specs: "200 МП · IP66–IP69K · продвинутая защита",
      details:
        "Камера: 200 МП основной модуль\nЗащита: IP66 / IP68 / IP69 / IP69K\nУсиленная устойчивость к падениям и воде\nПродвинутый режим съёмки\nОС: HyperOS",
      price: 26990,
    },
    {
      id: "redmi-note-15-pro-plus",
      brand: "Redmi",
      name: "Redmi Note 15 Pro+ 5G",
      specs: "200 МП · 6500 мА·ч · 100 Вт",
      details:
        "Камера: 200 МП\nАккумулятор: 6500 мА·ч\nЗарядка: до 100 Вт\nСеть: 5G\nФлагманский уровень линейки Note\nОС: HyperOS",
      price: 31990,
    },
    {
      id: "poco-pad-m1",
      brand: "Poco",
      name: "Poco Pad M1",
      specs: "Планшет · большой дисплей · стерео · быстрая зарядка",
      details:
        "Тип: планшет\nДисплей: большой формат, высокая частота\nЗвук: стереодинамики\nАккумулятор: ёмкий, быстрая зарядка\nПодходит для игр и видео\nОС: Android / HyperOS for Pad",
      price: 24990,
    },
    {
      id: "redmi-pad-2",
      brand: "Redmi",
      name: "Redmi Pad 2",
      specs: "Планшет · дисплей высокой частоты · Dolby Atmos",
      details:
        "Дисплей: высокая частота обновления\nАудио: Dolby Atmos\nТонкий металлический корпус\nБатарея на полный день работы\nОС: Android для планшетов",
      price: 19990,
    },
    {
      id: "redmi-pad-2-pro",
      brand: "Redmi",
      name: "Redmi Pad 2 Pro",
      specs: "Планшет Pro · улучшенный экран и звук",
      details:
        "Версия Pro: улучшенный экран (яркость, разрешение)\nПродвинутая аудиосистема\nПроизводительность для многозадачности и игр\nБыстрая зарядка\nОС: Android для планшетов",
      price: 27990,
    },
    {
      id: "xiaomi-pad-7",
      brand: "Xiaomi",
      name: "Xiaomi Pad 7",
      specs: "Планшет · флагманский уровень Xiaomi Pad",
      details:
        "Флагман планшетов Xiaomi Pad\nВысококлассный дисплей и цветопередача\nМощный процессор\nПоддержка стилуса (в зависимости от комплектации)\nОС: HyperOS",
      price: 39990,
    },
    {
      id: "insta360-go-3s-128",
      brand: "Insta360",
      name: "Insta360 GO 3S 128GB",
      specs: "Экшн-камера 4K · магнитное крепление · водозащита",
      details:
        "Видео: до 4K\nСтабилизация: FlowState\nВстроенная память: 128 ГБ\nМагнитное крепление, компактный модуль\nВодонепроницаемость с защитным кейсом (по спецификации производителя)\nСелфи-режим, интервальная съёмка\nПриложение Insta360 для монтажа",
      price: 36990,
      image: "",
    },
    {
      id: "insta360-go-3s-64",
      brand: "Insta360",
      name: "Insta360 GO 3S 64GB",
      specs: "Экшн-камера 4K · компактный модуль · селфи-режим",
      details:
        "Видео: до 4K\nСтабилизация: FlowState\nВстроенная память: 64 ГБ\nУльтракомпактный корпус\nСъёмка от первого лица, POV\nСовместимость с аксессуарами Insta360\nПриложение Insta360",
      price: 31990,
      image: "",
    },
  ];

  function cloneDefaults() {
    return DEFAULT_PRODUCTS.map((p) => ({
      ...p,
      tags: TAGS_BY_ID[p.id] ? [...TAGS_BY_ID[p.id]] : [],
    }));
  }

  function normalizeTags(input) {
    if (Array.isArray(input)) {
      return [...new Set(input.map((t) => String(t).trim()).filter(Boolean))].slice(0, 40);
    }
    if (typeof input === "string") {
      return [
        ...new Set(
          input
            .split(/[,;]/)
            .map((t) => t.trim())
            .filter(Boolean)
        ),
      ].slice(0, 40);
    }
    return [];
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = cloneDefaults().map(normalizeProduct);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const data = JSON.parse(raw);
      if (!Array.isArray(data) || data.length === 0) {
        const initial = cloneDefaults().map(normalizeProduct);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      return data.map(normalizeProduct);
    } catch {
      const initial = cloneDefaults().map(normalizeProduct);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
  }

  function sanitizeImageUrl(s) {
    const t = String(s || "").trim();
    if (!t) return "";
    if (t.startsWith("data:image/")) return t.length > 600000 ? "" : t;
    if (/^https?:\/\//i.test(t)) return t.slice(0, 4000);
    return "";
  }

  function normalizeProduct(p) {
    const price = Number(p.price);
    return {
      id: String(p.id || "").trim() || "item-" + Date.now(),
      brand: String(p.brand || "Poco").trim(),
      name: String(p.name || "Без названия").trim(),
      specs: String(p.specs || "").trim(),
      details: String(p.details || "")
        .trim()
        .slice(0, 12000),
      price: Number.isFinite(price) && price >= 0 ? Math.round(price) : 0,
      image: sanitizeImageUrl(p.image),
      tags: normalizeTags(p.tags),
    };
  }

  function save(products) {
    const list = Array.isArray(products) ? products.map(normalizeProduct) : [];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.error(e);
      return null;
    }
    return list;
  }

  function resetToDefaults() {
    const initial = cloneDefaults().map(normalizeProduct);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  window.TelMarketCatalog = {
    STORAGE_KEY,
    DEFAULT_PRODUCTS: cloneDefaults(),
    load,
    save,
    resetToDefaults,
    normalizeProduct,
  };
})();
