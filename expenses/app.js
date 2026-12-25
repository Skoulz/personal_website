/*
  ============================================================
  Трекер расходов по месяцам — основной скрипт
  ============================================================
  План урока. Файл читается сверху вниз, как книга:
    1. Настройки и данные (константы, переменные).
    2. Хранилище: как сохранять и загружать расходы.
    3. Язык и тема.
    4. Отрисовка: превращаем данные в то, что видно на странице.
    5. Обработчики событий: реакция на клики и отправку формы.
    6. Запуск.

  Главная идея, которую стоит запомнить: данные отдельно, картинка отдельно.
  Мы никогда не правим страницу «руками» после каждого действия. Мы меняем массив expenses
  и вызываем render(), а render() заново рисует всё по данным.
  Так код проще, и страница не может «разойтись» с данными.
*/


/* ============================================================
   1. НАСТРОЙКИ И ДАННЫЕ
   ============================================================ */

/*
  📚 УРОК №1 — const и let
  const — значение нельзя заменить на другое (подходит для настроек и ссылок на элементы).
  let — значение будет меняться (текущий месяц, список расходов).
  Выбирайте const по умолчанию и меняйте на let, только если без этого не обойтись.
*/
const STORAGE_KEY = "expenses-v1";   // имя «ячейки» в localStorage; v1 — версия формата данных
const BUDGETS_KEY = "expenses-budgets-v1";   // бюджеты лежат в отдельной «ячейке»: { "2026-12": 500 }
const MAX_RECEIPT_SIZE = 5 * 1024 * 1024;     // 5 мегабайт: 5 × 1024 КБ × 1024 байта
const DB_NAME = "expenses-db";                // база IndexedDB, в ней живут файлы чеков
const RECEIPTS_STORE = "receipts";            // «таблица» внутри базы
const THEMES = ["light", "dark", "anime"];

/*
  📚 УРОК №2 — Храним ключи, а не переводы
  Категория расхода хранится как "food", а не как слово «Еда». Слово зависит от языка,
  а ключ — нет. Если бы мы сохранили «Еда», то при переключении на английский расход
  так и остался бы «Еда». С ключом мы берём перевод в момент показа.
*/
const CATEGORY_KEYS = ["food", "transport", "home", "fun", "health", "other"];

/*
  В первой версии приложения мы сохраняли русские слова. У кого-то такие записи уже лежат в браузере,
  поэтому этот словарь превращает старые названия в новые ключи. Это называется миграцией данных:
  формат поменялся, а старые данные не потерялись.
*/
const LEGACY_CATEGORY_NAMES = {
  "Еда": "food",
  "Транспорт": "transport",
  "Жильё": "home",
  "Развлечения": "fun",
  "Здоровье": "health",
  "Другое": "other"
};

/*
  📚 УРОК №3 — Текущий месяц
  Date хранит дату и время. getFullYear() — год, getMonth() — номер месяца,
  но он считается с нуля! Январь = 0, декабрь = 11. Это частая ловушка для новичков.
*/
const today = new Date();
let viewYear = today.getFullYear();
let viewMonth = today.getMonth();

let currentLang = "ru";   // язык интерфейса, меняется в setLanguage()
let editingId = null;     // id расхода, который сейчас правят; null — форма работает в режиме «новый расход»
let moneyFormat;          // форматтер денег, создаётся в setLanguage() под выбранный язык

// Находим нужные элементы страницы один раз и запоминаем в переменных,
// чтобы не искать их заново при каждой перерисовке.
const monthTitle = document.getElementById("month-title");
const totalEl = document.getElementById("total");
const categoryTotalsEl = document.getElementById("category-totals");
const listEl = document.getElementById("expense-list");
const emptyEl = document.getElementById("empty");
const form = document.getElementById("expense-form");
const categorySelect = document.getElementById("category");
const dateInput = document.getElementById("date");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const receiptInput = document.getElementById("receipt");
const formTitleEl = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-edit");
const receiptCurrentEl = document.getElementById("receipt-current");
const receiptCurrentText = document.getElementById("receipt-current-text");
const receiptRemoveBox = document.getElementById("receipt-remove");
const langSelect = document.getElementById("lang-select");
const themeSelect = document.getElementById("theme-select");
const donutEl = document.getElementById("donut");
const budgetRingEl = document.getElementById("budget-ring");
const budgetPercentEl = document.getElementById("budget-percent");
const budgetStatusEl = document.getElementById("budget-status");
const budgetForm = document.getElementById("budget-form");
const budgetInput = document.getElementById("budget-input");
const yearTitleEl = document.getElementById("year-title");
const yearChartEl = document.getElementById("year-chart");
const yearTotalEl = document.getElementById("year-total");
const formErrorEl = document.getElementById("form-error");
const receiptDialog = document.getElementById("receipt-dialog");
const receiptContent = document.getElementById("receipt-content");
const receiptTab = document.getElementById("receipt-tab");


/* ============================================================
   2. ХРАНИЛИЩЕ
   ============================================================ */

/*
  📚 УРОК №4 — localStorage и JSON
  localStorage — маленькое хранилище прямо в браузере. Оно переживает закрытие вкладки,
  но хранит только СТРОКИ. Поэтому массив объектов превращаем в строку (JSON.stringify)
  при записи и обратно в массив (JSON.parse) при чтении.

  Операция ?? называется «оператор нулевого слияния»: если слева null (ничего не сохранено),
  берём правую часть, то есть пустой массив [].

  try/catch — защита от неожиданностей. Если в хранилище лежит испорченная строка
  или браузер запретил localStorage, JSON.parse бросит ошибку. Мы её ловим и
  начинаем с пустого списка, чтобы сайт не сломался совсем.
*/
function loadExpenses() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
    // map создаёт НОВЫЙ массив: каждый расход копируется, а категория приводится к ключу
    return saved.map(function (expense) {
      return { ...expense, category: normalizeCategory(expense.category) };
    });
  } catch (error) {
    return [];
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

// Если категория уже новый ключ, оставляем. Если старое русское слово, переводим. Иначе "other".
function normalizeCategory(value) {
  if (CATEGORY_KEYS.includes(value)) return value;
  return LEGACY_CATEGORY_NAMES[value] ?? "other";
}

/*
  Все расходы всех месяцев лежат в одном массиве. Каждый расход — объект такого вида:
  { id: "…", title: "Продукты", amount: 42.5, category: "food", date: "2026-12-25" }
  Дата хранится строкой «ГГГГ-ММ-ДД»: так её удобно сравнивать и сортировать как обычный текст.
*/
let expenses = loadExpenses();

/*
  📚 УРОК №5 — Бюджеты: объект как словарь
  Бюджет у каждого месяца свой, поэтому хранить его удобно в объекте, где ключ — это месяц
  (тот самый "2026-12" из функции monthKey), а значение — сумма. Достать бюджет месяца: budgets["2026-12"].
  Если для месяца бюджет не задан, там будет undefined, и по этому признаку мы понимаем «бюджета нет».
  Удалить запись из объекта можно оператором delete.
*/
function loadBudgets() {
  try {
    return JSON.parse(localStorage.getItem(BUDGETS_KEY)) ?? {};
  } catch (error) {
    return {};
  }
}

function saveBudgets() {
  localStorage.setItem(BUDGETS_KEY, JSON.stringify(budgets));
}

let budgets = loadBudgets();

/*
  📚 УРОК №6 — IndexedDB: хранилище для файлов
  localStorage хранит только короткие строки, и места в нём около 5 МБ на весь сайт. Фото чека весит
  сотни килобайт, поэтому оно туда не годится. Для файлов в браузере есть IndexedDB: это настоящая
  маленькая база данных, она умеет хранить файлы (Blob/File) целиком и вмещает сотни мегабайт.

  Устроено это так: открываем базу (indexedDB.open), в ней есть «хранилище» receipts,
  а в хранилище лежат пары «ключ → файл». Ключом служит id расхода, поэтому по расходу
  всегда можно найти его чек. Сам расход (название, сумма) по-прежнему лежит в localStorage,
  а в расходе есть лишь пометка receipt: { name, type }, что чек существует.

  IndexedDB работает через события и не возвращает результат сразу. Чтобы пользоваться ей удобно,
  каждую операцию оборачиваем в Promise («обещание дать результат позже»). Тогда её можно ждать словом await.
  Слово async перед функцией разрешает использовать внутри await.
*/
function openReceiptsDb() {
  return new Promise(function (resolve, reject) {
    const request = indexedDB.open(DB_NAME, 1);
    // onupgradeneeded срабатывает при первом открытии базы: тут создаём хранилище
    request.onupgradeneeded = function () { request.result.createObjectStore(RECEIPTS_STORE); };
    request.onsuccess = function () { resolve(request.result); };
    request.onerror = function () { reject(request.error); };
  });
}

// Общая часть всех операций: открыть базу, сделать действие в «транзакции», дождаться результата
async function receiptsRequest(mode, action) {
  const db = await openReceiptsDb();
  return new Promise(function (resolve, reject) {
    const transaction = db.transaction(RECEIPTS_STORE, mode);
    const request = action(transaction.objectStore(RECEIPTS_STORE));
    transaction.oncomplete = function () { db.close(); resolve(request.result); };
    transaction.onerror = function () { db.close(); reject(transaction.error); };
  });
}

function saveReceipt(id, file) { return receiptsRequest("readwrite", function (store) { return store.put(file, id); }); }
function loadReceipt(id) { return receiptsRequest("readonly", function (store) { return store.get(id); }); }
function removeReceipt(id) { return receiptsRequest("readwrite", function (store) { return store.delete(id); }); }

/*
  Маленькие функции для настроек (язык, тема). Они такие же, как на главном сайте,
  поэтому выбор языка и темы там и тут общий: ключи "lang" и "theme" одинаковые.
*/
function saveSetting(key, value) {
  try { localStorage.setItem(key, value); } catch (error) { /* ничего страшного */ }
}

function loadSetting(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch (error) { return fallback; }
}


/* ============================================================
   3. ЯЗЫК И ТЕМА
   ============================================================ */

/*
  📚 УРОК №7 — Функция-помощник t()
  t("total") возвращает слово «Всего за месяц» на текущем языке.
  Короткое имя выбрано специально: перевод нужен часто, и длинное имя захламило бы код.
  Это общепринятое имя (t от translate).
*/
function t(key) {
  return TRANSLATIONS[currentLang][key];
}

/*
  Перевод с «дырками»: в тексте словаря стоят метки {amount} и {budget}, а мы подставляем вместо них
  настоящие суммы. Так порядок слов в каждом языке остаётся свободным: в одном языке сумма может
  стоять в начале фразы, в другом в конце.
*/
function fill(key, values) {
  let text = t(key);
  for (const [name, value] of Object.entries(values)) {
    // Замену передаём функцией: иначе символы вроде $& в имени файла считались бы командами замены
    text = text.replace("{" + name + "}", function () { return String(value); });
  }
  return text;
}

/*
  📚 УРОК №8 — Смена языка
  1. querySelectorAll("[data-i18n]") находит ВСЕ элементы с такой меткой.
  2. forEach перебирает их по одному.
  3. el.dataset.i18n читает значение метки (например, "total").
  4. textContent вставляет в элемент перевод.
  Подсказки в полях и подписи для экранных читалок переводятся так же, но запись идёт в атрибут.

  В конце вызываем render(): суммы, даты и название месяца зависят от языка
  и должны быть нарисованы заново.
*/
function setLanguage(lang) {
  if (!TRANSLATIONS[lang]) return;   // защита: неизвестный язык игнорируем
  currentLang = lang;

  document.documentElement.lang = lang;   // сообщаем браузеру язык страницы
  document.title = t("page_title");       // название вкладки

  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-label]").forEach(function (el) {
    el.setAttribute("aria-label", t(el.dataset.i18nLabel));
  });

  /*
    📚 УРОК №9 — Форматирование денег по правилам страны
    Intl.NumberFormat умеет писать суммы так, как принято в стране: «42,50 €» или «€42.50».
    Мы не склеиваем символ валюты руками. Форматтер создаём заново при смене языка.
  */
  moneyFormat = new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency: "EUR" });

  saveSetting("lang", lang);
  updateFormMode();   // заголовок, кнопки и подпись чека формы зависят и от языка, и от режима
  render();
}

/*
  📚 УРОК №10 — Смена темы
  Функция только меняет атрибут data-theme на <html>. Внешний вид меняют CSS-переменные
  (см. style.css, урок №2), JavaScript сам ничего не красит.
  Логика и оформление остаются разделёнными, и это правильно: так код проще читать и менять.
*/
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  saveSetting("theme", theme);
}

/*
  Варианты категорий в выпадающем списке создаём кодом, а не пишем в HTML руками.
  Так список категорий живёт в одном месте (CATEGORY_KEYS), и добавить новую категорию
  можно одной строкой. Метка data-i18n на каждом пункте означает, что setLanguage()
  переведёт и их — отдельный код для этого не нужен.
*/
function buildCategoryOptions() {
  for (const key of CATEGORY_KEYS) {
    const option = document.createElement("option");
    option.value = key;                    // то, что получит программа
    option.dataset.i18n = "cat_" + key;    // то, что увидит человек, подставит setLanguage()
    categorySelect.append(option);
  }
}


/* ============================================================
   4. ОТРИСОВКА
   ============================================================ */

/*
  📚 УРОК №11 — Ключ месяца
  Чтобы выбрать расходы одного месяца, строим строку вида "2026-12".
  Дата расхода «2026-12-25» начинается с этих символов, и метод startsWith легко это проверяет.
  padStart(2, "0") дополняет число нулём слева: 3 → "03". Месяц тут +1, потому что в JavaScript они идут с нуля (урок №3).
*/
function monthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

/*
  filter оставляет только подходящие элементы массива, sort упорядочивает.
  localeCompare сравнивает строки. Порядок b, a даёт «сначала новые».
  Заметьте: filter создаёт новый массив, поэтому sort не портит исходный список expenses.
*/
function expensesOfCurrentMonth() {
  const key = monthKey(viewYear, viewMonth);
  return expenses
    .filter(function (expense) { return expense.date.startsWith(key); })
    .sort(function (a, b) { return b.date.localeCompare(a.date); });
}

/*
  📚 УРОК №12 — Разбираем дату вручную
  Можно было бы написать new Date("2026-12-25"), но браузер считает такую строку временем UTC.
  У людей западнее Гринвича на экране мог бы появиться 24 декабря. Чтобы такого не случилось,
  разбираем строку сами и создаём дату по местному времени: new Date(год, месяц, день).
*/
function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(LOCALES[currentLang]);
}

// Главная функция: рисует всю страницу заново по текущим данным.
function render() {
  const monthExpenses = expensesOfCurrentMonth();

  monthTitle.textContent = new Date(viewYear, viewMonth).toLocaleDateString(LOCALES[currentLang], {
    month: "long",
    year: "numeric"
  });

  /*
    📚 УРОК №13 — reduce: сложить всё в одно число
    reduce проходит по массиву и накапливает результат. Начинаем с 0 (последний аргумент),
    на каждом шаге прибавляем сумму очередного расхода. Это короткая запись цикла со счётчиком.
  */
  const total = monthExpenses.reduce(function (sum, expense) { return sum + expense.amount; }, 0);
  totalEl.textContent = moneyFormat.format(total);

  renderCategoryTotals(monthExpenses, total);
  renderBudget(total);
  renderYear();
  renderList(monthExpenses);
}

/*
  📚 УРОК №14 — Разбивка по месяцам года
  Для каждого из 12 месяцев считаем сумму расходов: берём расходы, чья дата начинается с «ГГГГ-ММ»
  (тот же приём, что в monthKey), и складываем. Дальше высота столбика = сумма / самый большой месяц × 100%.
  Array.from({ length: 12 }, функция) — короткий способ получить массив из 12 элементов:
  функция вызывается для каждого номера (0…11) и возвращает значение элемента.
*/
function renderYear() {
  const totals = Array.from({ length: 12 }, function (_, month) {
    const key = monthKey(viewYear, month);
    return expenses
      .filter(function (expense) { return expense.date.startsWith(key); })
      .reduce(function (sum, expense) { return sum + expense.amount; }, 0);
  });
  const biggest = Math.max(...totals, 1);   // «, 1» защищает от деления на ноль, когда расходов нет совсем
  const yearTotal = totals.reduce(function (sum, value) { return sum + value; }, 0);

  yearTitleEl.textContent = fill("year_title", { year: viewYear });
  yearTotalEl.textContent = fill("year_total", { amount: moneyFormat.format(yearTotal) });

  yearChartEl.innerHTML = "";
  totals.forEach(function (sum, month) {
    const monthName = new Date(viewYear, month).toLocaleDateString(LOCALES[currentLang], { month: "long" });

    const bar = document.createElement("button");
    bar.type = "button";
    bar.className = "year-bar" + (month === viewMonth ? " active" : "");
    bar.title = `${monthName}: ${moneyFormat.format(sum)}`;   // подсказка при наведении
    bar.setAttribute("aria-label", bar.title);
    bar.innerHTML = `
      <span class="year-track"><span class="year-fill" style="height: ${(sum / biggest) * 100}%"></span></span>
      <span class="year-label"></span>`;
    bar.querySelector(".year-label").textContent =
      new Date(viewYear, month).toLocaleDateString(LOCALES[currentLang], { month: "short" }).replace(".", "");

    bar.addEventListener("click", function () {
      viewMonth = month;
      render();
    });
    yearChartEl.append(bar);
  });
}

/*
  📚 УРОК №15 — Рисуем круг: доли окружности
  Длина окружности равна 2 × π × радиус. Если доля категории 25% (fraction = 0.25),
  то её дуга занимает 0.25 длины окружности. Дуги идут одна за другой: начало следующей
  равно началу предыдущей плюс её размер.

  Функция drawCircle одна на оба круга: и на диаграмму категорий (много дуг),
  и на кольцо бюджета (одна дуга). Это пример хорошей привычки: если код нужен
  в двух местах, выносим его в одну функцию вместо копирования.

  SVG-элементы создаются через createElementNS, а не createElement. Это «обычный» createElement
  для особого пространства имён SVG; с обычным браузер не поймёт, что <circle> — это фигура.
*/
const CIRCLE_RADIUS = 38;
const CIRCLE_LENGTH = 2 * Math.PI * CIRCLE_RADIUS;

function makeArc(start, fraction, color) {
  const arc = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  arc.setAttribute("cx", "50");
  arc.setAttribute("cy", "50");
  arc.setAttribute("r", String(CIRCLE_RADIUS));
  arc.setAttribute("stroke-width", "14");
  arc.setAttribute("stroke-dasharray", `${fraction * CIRCLE_LENGTH} ${CIRCLE_LENGTH}`);   // штрих нужной длины
  arc.setAttribute("stroke-dashoffset", String(-start * CIRCLE_LENGTH));                 // сдвиг к месту начала дуги
  arc.setAttribute("transform", "rotate(-90 50 50)");   // по умолчанию SVG начинает справа, поворот ставит старт наверх
  arc.style.stroke = color;
  return arc;
}

// parts — список дуг вида [{ fraction: 0.25, color: "var(--c-food)" }, …]
function drawCircle(svg, parts) {
  svg.innerHTML = "";
  svg.append(makeArc(0, 1, "var(--track)"));   // серая «дорожка» под дугами, видна, когда данных нет

  let start = 0;
  for (const part of parts) {
    svg.append(makeArc(start, part.fraction, part.color));
    start += part.fraction;
  }
}

function renderCategoryTotals(monthExpenses, total) {
  // Складываем суммы по категориям в объект: { food: 42.5, transport: 15 }
  const byCategory = {};
  for (const expense of monthExpenses) {
    byCategory[expense.category] = (byCategory[expense.category] ?? 0) + expense.amount;
  }

  // Object.entries превращает объект в список пар [ключ, значение], а sort ставит самые большие траты наверх
  const sorted = Object.entries(byCategory).sort(function (a, b) { return b[1] - a[1]; });

  // Круговая диаграмма: у каждой категории своя дуга и свой цвет (переменные --c-food и так далее)
  drawCircle(donutEl, sorted.map(function ([category, sum]) {
    return { fraction: sum / total, color: `var(--c-${category})` };
  }));

  // Список-легенда рядом с кругом: цветная точка, название, сумма, процент
  categoryTotalsEl.innerHTML = "";   // очищаем список перед отрисовкой, иначе строки будут дублироваться
  for (const [category, sum] of sorted) {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="dot"></span>
      <span class="name"></span>
      <span>${moneyFormat.format(sum)}</span>
      <span class="percent">${Math.round((sum / total) * 100)}%</span>`;
    li.querySelector(".dot").style.background = `var(--c-${category})`;
    li.querySelector(".name").textContent = t("cat_" + category);
    categoryTotalsEl.append(li);
  }
}

/*
  📚 УРОК №16 — Кольцо бюджета
  Доля потраченного = траты / бюджет. Кольцо заполняется по этой доле, но не больше целого круга
  (Math.min), иначе дуга «зациклилась» бы. Цвет подсказывает состояние без чтения цифр:
  обычный до 80%, жёлтый от 80% и красный, если бюджет превышен.
  Если бюджета у месяца нет (undefined), рисуем пустое кольцо и подсказку.
*/
function renderBudget(total) {
  const budget = budgets[monthKey(viewYear, viewMonth)];
  budgetInput.value = budget ?? "";   // показываем в поле текущий бюджет месяца (или пусто)
  budgetStatusEl.classList.remove("over");

  if (!budget) {
    drawCircle(budgetRingEl, []);
    budgetPercentEl.textContent = "–";
    budgetStatusEl.textContent = t("budget_none");
    return;
  }

  const ratio = total / budget;
  const color = ratio > 1 ? "var(--over)" : ratio >= 0.8 ? "var(--warn)" : "var(--accent)";
  drawCircle(budgetRingEl, [{ fraction: Math.min(ratio, 1), color: color }]);
  budgetPercentEl.textContent = Math.round(ratio * 100) + "%";

  const values = { amount: moneyFormat.format(Math.abs(budget - total)), budget: moneyFormat.format(budget) };
  if (total > budget) {
    budgetStatusEl.textContent = fill("budget_over", values);
    budgetStatusEl.classList.add("over");
  } else {
    budgetStatusEl.textContent = fill("budget_left", values);
  }
}

/*
  📚 УРОК №17 — Безопасность: innerHTML и textContent
  innerHTML вставляет текст КАК HTML-код. Если пользователь введёт в название расхода
  <script>…</script>, браузер выполнит чужой код. Это называется XSS-атака.
  textContent вставляет текст КАК ТЕКСТ: что ни напиши, браузер просто покажет это на экране.

  Поэтому правило такое: всё, что ввёл человек (название расхода), вставляем только через textContent.
  В innerHTML остаются лишь значения, которые сделали мы сами (сумма из форматтера, ширина полоски).
*/
function renderList(monthExpenses) {
  listEl.innerHTML = "";
  emptyEl.hidden = monthExpenses.length > 0;   // подсказку «расходов нет» показываем только для пустого списка

  for (const expense of monthExpenses) {
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="expense-info">
        <div class="expense-title"></div>
        <div class="expense-meta"></div>
      </div>
      <div class="expense-amount">${moneyFormat.format(expense.amount)}</div>
      <button class="delete" type="button">✕</button>`;

    li.querySelector(".expense-title").textContent = expense.title;
    li.querySelector(".expense-meta").textContent =
      `${t("cat_" + expense.category)} · ${formatDate(expense.date)}`;

    // Если к расходу прикреплён чек, добавляем кнопку «Чек» перед кнопкой удаления
    if (expense.receipt) {
      const receiptButton = document.createElement("button");
      receiptButton.type = "button";
      receiptButton.className = "receipt-btn";
      receiptButton.textContent = "📎 " + t("receipt_view");
      receiptButton.addEventListener("click", function () { showReceipt(expense); });
      li.querySelector(".delete").before(receiptButton);
    }

    // Кнопка «изменить» (карандаш) тоже стоит перед кнопкой удаления, а правимая строка получает обводку
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "edit";
    editButton.textContent = "✎";
    editButton.setAttribute("aria-label", t("edit"));
    editButton.addEventListener("click", function () { startEdit(expense); });
    li.querySelector(".delete").before(editButton);
    if (expense.id === editingId) li.classList.add("editing");

    const deleteButton = li.querySelector(".delete");
    deleteButton.setAttribute("aria-label", t("delete"));
    // Функция-обработчик «запоминает» expense.id этой строки (это называется замыканием)
    deleteButton.addEventListener("click", function () { deleteExpense(expense.id); });

    listEl.append(li);
  }
}


/* ============================================================
   5. ДЕЙСТВИЯ ПОЛЬЗОВАТЕЛЯ
   ============================================================ */

/*
  Типичный порядок любого действия: 1) изменили данные, 2) сохранили, 3) перерисовали.
  filter тут работает как «оставь всех, кроме удаляемого».
*/
function deleteExpense(id) {
  const removed = expenses.find(function (expense) { return expense.id === id; });
  expenses = expenses.filter(function (expense) { return expense.id !== id; });
  saveExpenses();
  if (id === editingId) stopEdit();   // нельзя продолжать править то, чего уже нет
  render();

  // Чек удаляем вместе с расходом, иначе файл навсегда останется в базе «сиротой».
  // catch нужен, чтобы сбой базы не ломал удаление: расход уже удалён, и это главное.
  if (removed && removed.receipt) removeReceipt(id).catch(function () {});
}

/*
  📚 УРОК №18 — Показ чека и URL.createObjectURL
  Файл из базы — это Blob в памяти. Чтобы показать его в <img> или <iframe>, нужен адрес.
  URL.createObjectURL(blob) создаёт временный адрес вида blob:http://…, который работает
  только в этой вкладке. Он занимает память, пока мы его не освободим, поэтому при закрытии окна
  вызываем URL.revokeObjectURL. Это как закрыть кран после того, как набрали воду.
*/
let receiptUrl = null;

async function showReceipt(expense) {
  try {
    const file = await loadReceipt(expense.id);
    if (!file) throw new Error("receipt not found");

    receiptUrl = URL.createObjectURL(file);
    receiptContent.innerHTML = "";

    // Картинку показываем тегом <img>, PDF встраиваем в <iframe>
    const viewer = document.createElement(file.type === "application/pdf" ? "iframe" : "img");
    viewer.src = receiptUrl;
    viewer.alt = expense.receipt.name;   // присвоение в свойство безопасно: имя файла остаётся текстом
    receiptContent.append(viewer);

    receiptTab.href = receiptUrl;
    receiptDialog.showModal();
  } catch (error) {
    showFormError(t("receipt_error"));
  }
}

receiptDialog.addEventListener("close", function () {
  if (receiptUrl) URL.revokeObjectURL(receiptUrl);   // освобождаем память
  receiptUrl = null;
  receiptContent.innerHTML = "";
});
document.getElementById("receipt-close").addEventListener("click", function () { receiptDialog.close(); });

function showFormError(message) {
  formErrorEl.textContent = message;
  formErrorEl.hidden = !message;   // пустое сообщение прячет блок
}

/*
  Проверка файла: тип начинается с image/ или это PDF, а размер не больше лимита.
  Возвращает текст ошибки или пустую строку, если всё в порядке.
*/
function validateReceipt(file) {
  if (!file.type.startsWith("image/") && file.type !== "application/pdf") return t("receipt_bad_type");
  if (file.size > MAX_RECEIPT_SIZE) return t("receipt_too_big");
  return "";
}

/*
  Переход на соседний месяц. Хитрость: new Date(год, месяц + delta, 1) сам разбирается
  с переходом через год. Месяц 12 превращается в январь следующего года, а месяц -1 в декабрь прошлого.
  Нам не нужны никакие if для границ года.
*/
function changeMonth(delta) {
  const date = new Date(viewYear, viewMonth + delta, 1);
  viewYear = date.getFullYear();
  viewMonth = date.getMonth();
  render();
}

// Дата вида «2026-12-25» для поля выбора даты
function toISODate(date) {
  return `${monthKey(date.getFullYear(), date.getMonth())}-${String(date.getDate()).padStart(2, "0")}`;
}

// Переключаем основной экран на месяц, к которому относится дата «ГГГГ-ММ-ДД»
function showMonthOf(isoDate) {
  const [year, month] = isoDate.split("-").map(Number);
  viewYear = year;
  viewMonth = month - 1;   // обратно к счёту с нуля (урок №3)
}

/*
  📚 УРОК №19 — Режим редактирования: одна форма на два дела
  Отдельную форму для правки мы не делаем. Вместо этого та же форма умеет работать в двух режимах,
  и режим определяет одна переменная editingId:
    null          — «новый расход» (кнопка «Добавить»),
    id расхода    — «правка» (кнопка «Сохранить», появляется «Отмена»).
  Это приём, который встречается везде: меньше кода, а форма выглядит одинаково и там и там.

  startEdit кладёт значения расхода в поля формы, stopEdit возвращает форму в исходное состояние.
  updateFormMode только расставляет надписи по режиму. Она вызывается и при смене языка, поэтому
  заголовок не «залипает» на старом языке. Каждая функция делает одно дело, так их проще понимать.

  Подсказка по отладке: если расход «не меняется», проверьте, что в обработчике отправки формы
  editingId действительно проверяется до создания нового расхода (см. следующий урок).
*/
function updateFormMode() {
  const editing = editingId !== null;
  const expense = editing ? expenses.find(function (item) { return item.id === editingId; }) : null;

  // data-i18n меняем вместе с текстом: так функция setLanguage() потом переведёт их правильно
  formTitleEl.dataset.i18n = editing ? "edit_title" : "add_title";
  formTitleEl.textContent = t(formTitleEl.dataset.i18n);
  submitBtn.dataset.i18n = editing ? "save" : "add";
  submitBtn.textContent = t(submitBtn.dataset.i18n);
  cancelBtn.hidden = !editing;

  // Блок «текущий чек» нужен, только если у правимого расхода он есть
  const hasReceipt = Boolean(expense && expense.receipt);
  receiptCurrentEl.hidden = !hasReceipt;
  if (hasReceipt) receiptCurrentText.textContent = fill("receipt_current", { name: expense.receipt.name });
}

function startEdit(expense) {
  editingId = expense.id;
  showFormError("");

  titleInput.value = expense.title;
  amountInput.value = expense.amount;
  categorySelect.value = expense.category;
  dateInput.value = expense.date;
  receiptInput.value = "";            // поле файла нельзя заполнить кодом, можно только очистить
  receiptRemoveBox.checked = false;

  updateFormMode();
  render();                           // перерисовка нужна, чтобы обвести правимую строку
  form.scrollIntoView({ behavior: "smooth", block: "center" });   // на телефоне форма может быть далеко вверху
  titleInput.focus();
}

function stopEdit() {
  editingId = null;
  form.reset();
  dateInput.value = toISODate(new Date());
  showFormError("");
  updateFormMode();
}

cancelBtn.addEventListener("click", function () {
  stopEdit();
  render();
});

/*
  Сохранение правки. fields — новые значения полей, file — выбранный файл (если есть).
  С чеком возможны три случая: выбрали новый файл (заменяем), поставили галочку «Удалить чек»
  (убираем) или ничего не трогали (оставляем как был). Файл хранится под тем же id расхода,
  поэтому при замене новый файл просто записывается поверх старого.
*/
async function saveEdit(fields, file, hasReceipt) {
  const expense = expenses.find(function (item) { return item.id === editingId; });
  if (!expense) {          // расход исчез (например, удалён в другой вкладке)
    stopEdit();
    render();
    return;
  }

  Object.assign(expense, fields);   // копируем новые значения в существующий объект

  let receiptFailed = false;
  if (hasReceipt) {
    try {
      await saveReceipt(expense.id, file);
      expense.receipt = { name: file.name, type: file.type };
    } catch (error) {
      receiptFailed = true;
    }
  } else if (receiptRemoveBox.checked && expense.receipt) {
    delete expense.receipt;
    removeReceipt(expense.id).catch(function () {});
  }

  saveExpenses();
  showMonthOf(expense.date);   // если дату сменили на другой месяц, переходим туда, чтобы расход не «пропал»
  stopEdit();
  render();
  if (receiptFailed) showFormError(t("receipt_error"));
}

/*
  📚 УРОК №20 — Отправка формы
  По умолчанию браузер при отправке формы перезагружает страницу. Нам это не нужно:
  event.preventDefault() отменяет стандартное поведение, и дальше всё делаем сами.
  FormData собирает значения полей по их атрибутам name (см. index.html, урок №6).
  Значения из формы приходят строками, поэтому сумму превращаем в число через Number().
*/
/*
  Обработчик стал async, потому что сохранение файла в IndexedDB занимает время, и мы его ждём (await).
  Для необязательного поля с файлом FormData отдаёт объект File. Если файл не выбран, это «пустой»
  File с размером 0 и пустым именем, поэтому наличие чека проверяем по file.size > 0.
*/
form.addEventListener("submit", async function (event) {
  event.preventDefault();
  showFormError("");

  const data = new FormData(form);
  const amount = Number(data.get("amount"));
  if (!(amount > 0)) return;   // лишняя проверка: если сумма не число или не больше нуля, ничего не делаем

  const file = data.get("receipt");
  const hasReceipt = file instanceof File && file.size > 0;
  if (hasReceipt) {
    const problem = validateReceipt(file);
    if (problem) {       // неподходящий файл: сообщаем и ничего не сохраняем, форма остаётся заполненной
      showFormError(problem);
      return;
    }
  }

  // Поля расхода собираем один раз: они нужны и для нового расхода, и для правки существующего
  const fields = {
    title: String(data.get("title")).trim(),   // trim убирает пробелы по краям
    amount: amount,
    category: String(data.get("category")),
    date: String(data.get("date"))
  };

  // Если форма в режиме правки (урок №19), обновляем существующий расход и выходим
  if (editingId) {
    await saveEdit(fields, file, hasReceipt);
    return;
  }

  const id = crypto.randomUUID();   // уникальный номер, по нему потом находим расход (и его чек)
  const expense = { id: id, ...fields };   // ... «разворачивает» объект fields внутрь нового объекта

  // Сначала пробуем сохранить файл. Если база недоступна, расход всё равно сохраняем, но без чека
  let receiptFailed = false;
  if (hasReceipt) {
    try {
      await saveReceipt(id, file);
      expense.receipt = { name: file.name, type: file.type };
    } catch (error) {
      receiptFailed = true;
    }
  }

  expenses.push(expense);
  saveExpenses();

  // Переключаемся на месяц добавленного расхода, чтобы человек сразу его увидел
  showMonthOf(fields.date);

  form.reset();                           // очищаем поля
  dateInput.value = toISODate(new Date());   // reset стёр и дату, поэтому возвращаем сегодняшнюю
  render();
  if (receiptFailed) showFormError(t("receipt_error"));
});

/*
  Сохранение бюджета. Сумма больше нуля записывается для ТЕКУЩЕГО месяца, пустое поле
  (Number("") равно 0) или ноль удаляют запись. Остальные месяцы мы не трогаем.
*/
budgetForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const value = Number(budgetInput.value);
  const key = monthKey(viewYear, viewMonth);

  if (value > 0) {
    budgets[key] = value;
  } else {
    delete budgets[key];
  }
  saveBudgets();
  render();
});

document.getElementById("prev-month").addEventListener("click", function () { changeMonth(-1); });
document.getElementById("next-month").addEventListener("click", function () { changeMonth(1); });

// Событие change срабатывает, когда человек выбрал другой пункт в списке
langSelect.addEventListener("change", function () { setLanguage(this.value); });
themeSelect.addEventListener("change", function () { setTheme(this.value); });


/* ============================================================
   6. ЗАПУСК
   ============================================================ */

/*
  📚 УРОК №21 — Порядок запуска
  Сначала готовим страницу (пункты категорий, дата в форме), потом применяем сохранённые
  язык и тему. setLanguage() в конце сам вызывает render(), поэтому отдельный вызов не нужен.
  Всё, что пришло из localStorage, проверяем: настройку мог испортить кто угодно.
*/
buildCategoryOptions();
dateInput.value = toISODate(today);

const startLang = loadSetting("lang", "ru");
const startTheme = loadSetting("theme", document.documentElement.dataset.theme || "light");

langSelect.value = TRANSLATIONS[startLang] ? startLang : "ru";
themeSelect.value = THEMES.includes(startTheme) ? startTheme : "light";

setLanguage(langSelect.value);
setTheme(themeSelect.value);
