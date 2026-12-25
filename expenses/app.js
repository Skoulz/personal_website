const STORAGE_KEY = "expenses-v1";
const CATEGORIES = ["Еда", "Транспорт", "Жильё", "Развлечения", "Здоровье", "Другое"];

// Текущий выбранный месяц: год и номер месяца (0 = январь)
const today = new Date();
let viewYear = today.getFullYear();
let viewMonth = today.getMonth();

// Все расходы: [{ id, title, amount, category, date: "2026-12-25" }]
let expenses = loadExpenses();

const monthTitle = document.getElementById("month-title");
const totalEl = document.getElementById("total");
const categoryTotalsEl = document.getElementById("category-totals");
const listEl = document.getElementById("expense-list");
const emptyEl = document.getElementById("empty");
const form = document.getElementById("expense-form");
const categorySelect = document.getElementById("category");
const dateInput = document.getElementById("date");

const moneyFormat = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "EUR" });

function loadExpenses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

// Ключ месяца вида "2026-12" — по нему сравниваем дату расхода с выбранным месяцем
function monthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function expensesOfCurrentMonth() {
  const key = monthKey(viewYear, viewMonth);
  return expenses
    .filter((e) => e.date.startsWith(key))
    .sort((a, b) => b.date.localeCompare(a.date));
}

function render() {
  const monthExpenses = expensesOfCurrentMonth();

  monthTitle.textContent = new Date(viewYear, viewMonth).toLocaleDateString("ru-RU", {
    month: "long",
    year: "numeric",
  });

  const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  totalEl.textContent = moneyFormat.format(total);

  renderCategoryTotals(monthExpenses, total);
  renderList(monthExpenses);
}

function renderCategoryTotals(monthExpenses, total) {
  const byCategory = {};
  for (const e of monthExpenses) {
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
  }

  categoryTotalsEl.innerHTML = "";
  const sorted = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  for (const [category, sum] of sorted) {
    const li = document.createElement("li");
    const percent = total > 0 ? (sum / total) * 100 : 0;
    li.innerHTML = `
      <div class="category-row"><span></span><span>${moneyFormat.format(sum)}</span></div>
      <div class="bar"><span style="width: ${percent}%"></span></div>`;
    li.querySelector(".category-row span").textContent = category;
    categoryTotalsEl.append(li);
  }
}

function renderList(monthExpenses) {
  listEl.innerHTML = "";
  emptyEl.hidden = monthExpenses.length > 0;

  for (const e of monthExpenses) {
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="expense-info">
        <div class="expense-title"></div>
        <div class="expense-meta"></div>
      </div>
      <div class="expense-amount">${moneyFormat.format(e.amount)}</div>
      <button class="delete" type="button" aria-label="Удалить">✕</button>`;
    li.querySelector(".expense-title").textContent = e.title;
    li.querySelector(".expense-meta").textContent =
      `${e.category} · ${new Date(e.date).toLocaleDateString("ru-RU")}`;
    li.querySelector(".delete").addEventListener("click", () => deleteExpense(e.id));
    listEl.append(li);
  }
}

function deleteExpense(id) {
  expenses = expenses.filter((e) => e.id !== id);
  saveExpenses();
  render();
}

function changeMonth(delta) {
  const date = new Date(viewYear, viewMonth + delta, 1);
  viewYear = date.getFullYear();
  viewMonth = date.getMonth();
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const amount = Number(data.get("amount"));
  if (!(amount > 0)) return;

  expenses.push({
    id: crypto.randomUUID(),
    title: String(data.get("title")).trim(),
    amount,
    category: String(data.get("category")),
    date: String(data.get("date")),
  });
  saveExpenses();

  // Переключаемся на месяц добавленного расхода, чтобы он сразу был виден
  const [year, month] = String(data.get("date")).split("-").map(Number);
  viewYear = year;
  viewMonth = month - 1;

  form.reset();
  dateInput.value = toISODate(new Date());
  render();
});

document.getElementById("prev-month").addEventListener("click", () => changeMonth(-1));
document.getElementById("next-month").addEventListener("click", () => changeMonth(1));

function toISODate(date) {
  return `${monthKey(date.getFullYear(), date.getMonth())}-${String(date.getDate()).padStart(2, "0")}`;
}

// Начальная настройка формы
for (const category of CATEGORIES) {
  const option = document.createElement("option");
  option.value = option.textContent = category;
  categorySelect.append(option);
}
dateInput.value = toISODate(today);

render();
