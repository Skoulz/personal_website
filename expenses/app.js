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
  renderList(monthExpenses);
}

function renderCategoryTotals(monthExpenses, total) {
  // Складываем суммы по категориям в объект: { food: 42.5, transport: 15 }
  const byCategory = {};
  for (const expense of monthExpenses) {
    byCategory[expense.category] = (byCategory[expense.category] ?? 0) + expense.amount;
  }

  categoryTotalsEl.innerHTML = "";   // очищаем список перед отрисовкой, иначе строки будут дублироваться

  // Object.entries превращает объект в список пар [ключ, значение], а sort ставит самые большие траты наверх
  const sorted = Object.entries(byCategory).sort(function (a, b) { return b[1] - a[1]; });

  for (const [category, sum] of sorted) {
    const li = document.createElement("li");
    const percent = total > 0 ? (sum / total) * 100 : 0;   // доля категории в общей сумме
    li.innerHTML = `
      <div class="category-row"><span></span><span>${moneyFormat.format(sum)}</span></div>
      <div class="bar"><span style="width: ${percent}%"></span></div>`;
    li.querySelector(".category-row span").textContent = t("cat_" + category);
    categoryTotalsEl.append(li);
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
