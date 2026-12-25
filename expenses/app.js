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
const langSelect = document.getElementById("lang-select");
const themeSelect = document.getElementById("theme-select");
const donutEl = document.getElementById("donut");
const budgetRingEl = document.getElementById("budget-ring");
const budgetPercentEl = document.getElementById("budget-percent");
const budgetStatusEl = document.getElementById("budget-status");
const budgetForm = document.getElementById("budget-form");
const budgetInput = document.getElementById("budget-input");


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
  📚 УРОК №17 — Бюджеты: объект как словарь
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
  📚 УРОК №5 — Функция-помощник t()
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
    text = text.replace("{" + name + "}", value);
  }
  return text;
}

/*
  📚 УРОК №6 — Смена языка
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
    📚 УРОК №7 — Форматирование денег по правилам страны
    Intl.NumberFormat умеет писать суммы так, как принято в стране: «42,50 €» или «€42.50».
    Мы не склеиваем символ валюты руками. Форматтер создаём заново при смене языка.
  */
  moneyFormat = new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency: "EUR" });

  saveSetting("lang", lang);
  render();
}

/*
  📚 УРОК №8 — Смена темы
  Функция только меняет атрибут data-theme на <html>. Внешний вид меняют CSS-переменные
  (см. style.css, урок №8), JavaScript сам ничего не красит.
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
  📚 УРОК №9 — Ключ месяца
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
  📚 УРОК №10 — Разбираем дату вручную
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
    📚 УРОК №11 — reduce: сложить всё в одно число
    reduce проходит по массиву и накапливает результат. Начинаем с 0 (последний аргумент),
    на каждом шаге прибавляем сумму очередного расхода. Это короткая запись цикла со счётчиком.
  */
  const total = monthExpenses.reduce(function (sum, expense) { return sum + expense.amount; }, 0);
  totalEl.textContent = moneyFormat.format(total);

  renderCategoryTotals(monthExpenses, total);
  renderBudget(total);
  renderList(monthExpenses);
}

/*
  📚 УРОК №18 — Рисуем круг: доли окружности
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
  📚 УРОК №19 — Кольцо бюджета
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
  📚 УРОК №12 — Безопасность: innerHTML и textContent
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
  expenses = expenses.filter(function (expense) { return expense.id !== id; });
  saveExpenses();
  render();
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

/*
  📚 УРОК №13 — Отправка формы
  По умолчанию браузер при отправке формы перезагружает страницу. Нам это не нужно:
  event.preventDefault() отменяет стандартное поведение, и дальше всё делаем сами.
  FormData собирает значения полей по их атрибутам name (см. index.html, урок №5).
  Значения из формы приходят строками, поэтому сумму превращаем в число через Number().
*/
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const data = new FormData(form);
  const amount = Number(data.get("amount"));
  if (!(amount > 0)) return;   // лишняя проверка: если сумма не число или не больше нуля, ничего не делаем

  expenses.push({
    id: crypto.randomUUID(),   // уникальный номер, по нему потом находим расход для удаления
    title: String(data.get("title")).trim(),   // trim убирает пробелы по краям
    amount: amount,
    category: String(data.get("category")),
    date: String(data.get("date"))
  });
  saveExpenses();

  // Переключаемся на месяц добавленного расхода, чтобы человек сразу его увидел
  const [year, month] = String(data.get("date")).split("-").map(Number);
  viewYear = year;
  viewMonth = month - 1;   // обратно к счёту с нуля (урок №3)

  form.reset();                           // очищаем поля
  dateInput.value = toISODate(new Date());   // reset стёр и дату, поэтому возвращаем сегодняшнюю
  render();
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
  📚 УРОК №14 — Порядок запуска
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
