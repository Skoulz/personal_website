/*
  📚 УРОК №1 — Словарь переводов
  Чтобы сайт говорил на нескольких языках, мы не пишем три копии страницы.
  Вместо этого все тексты лежат в одном объекте-словаре:
    ключ (например, "total")  →  текст на нужном языке.
  В HTML у элемента стоит метка data-i18n="total", а скрипт (app.js) по этой метке
  находит перевод. Добавить четвёртый язык значит добавить ещё один блок ниже,
  переписывать остальной код не придётся.

  (i18n — сокращение от «internationalization»: между первой буквой «i» и последней «n» 18 букв.)

  Правило для учеников: ключи во всех языках должны совпадать. Если в одном языке
  ключа не хватает, на странице появится слово undefined. Проверяйте себя!

  Почему здесь const, а не let: словарь мы не пересоздаём, мы только читаем из него.
  const защищает нас от случайной подмены.
*/
const TRANSLATIONS = {
  ru: {
    page_title: "Расходы по месяцам",
    add_title: "Новый расход",
    back: "← На главную",
    label_lang: "Язык:",
    label_theme: "Тема:",
    theme_light: "Светлая",
    theme_dark: "Тёмная",
    theme_anime: "Аниме",
    prev_month: "Предыдущий месяц",
    next_month: "Следующий месяц",
    total: "Всего за месяц",
    ph_title: "На что потратили",
    ph_amount: "Сумма",
    add: "Добавить",
    empty: "В этом месяце расходов пока нет.",
    delete: "Удалить",
    cat_food: "Еда",
    cat_transport: "Транспорт",
    cat_home: "Жильё",
    cat_fun: "Развлечения",
    cat_health: "Здоровье",
    cat_other: "Другое",
    budget_title: "Бюджет на месяц",
    budget_ph: "Бюджет, €",
    budget_save: "Сохранить",
    budget_hint: "Пустое поле убирает бюджет.",
    budget_none: "Бюджет не задан. Введите сумму, чтобы следить за тратами.",
    budget_left: "Осталось {amount} из {budget}",
    budget_over: "Превышение на {amount} (бюджет {budget})",
    year_title: "Обзор года: {year}",
    year_total: "Всего за год: {amount}",
    receipt_label: "Чек (фото или PDF, до 5 МБ)",
    receipt_view: "Чек",
    receipt_open: "Открыть в новой вкладке",
    receipt_close: "Закрыть",
    receipt_bad_type: "Подойдёт только картинка или PDF.",
    receipt_too_big: "Файл больше 5 МБ.",
    receipt_error: "Расход сохранён, но чек сохранить не удалось.",
    edit_title: "Редактирование расхода",
    save: "Сохранить",
    cancel: "Отмена",
    edit: "Изменить",
    receipt_current: "Текущий чек: {name}. Выберите новый файл, чтобы заменить его.",
    receipt_remove: "Удалить чек"
  },

  en: {
    page_title: "Expenses by month",
    add_title: "New expense",
    back: "← Home",
    label_lang: "Language:",
    label_theme: "Theme:",
    theme_light: "Light",
    theme_dark: "Dark",
    theme_anime: "Anime",
    prev_month: "Previous month",
    next_month: "Next month",
    total: "Total for the month",
    ph_title: "What did you spend on",
    ph_amount: "Amount",
    add: "Add",
    empty: "No expenses this month yet.",
    delete: "Delete",
    cat_food: "Food",
    cat_transport: "Transport",
    cat_home: "Housing",
    cat_fun: "Entertainment",
    cat_health: "Health",
    cat_other: "Other",
    budget_title: "Monthly budget",
    budget_ph: "Budget, €",
    budget_save: "Save",
    budget_hint: "Leave the field empty to remove the budget.",
    budget_none: "No budget set. Enter an amount to keep an eye on your spending.",
    budget_left: "{amount} left of {budget}",
    budget_over: "Over by {amount} (budget {budget})",
    year_title: "Year overview: {year}",
    year_total: "Total for the year: {amount}",
    receipt_label: "Receipt (photo or PDF, up to 5 MB)",
    receipt_view: "Receipt",
    receipt_open: "Open in a new tab",
    receipt_close: "Close",
    receipt_bad_type: "Only an image or a PDF will do.",
    receipt_too_big: "The file is larger than 5 MB.",
    receipt_error: "The expense was saved, but the receipt could not be saved.",
    edit_title: "Edit expense",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    receipt_current: "Current receipt: {name}. Choose a new file to replace it.",
    receipt_remove: "Remove the receipt"
  },

  lv: {
    page_title: "Izdevumi pa mēnešiem",
    add_title: "Jauns izdevums",
    back: "← Uz sākumu",
    label_lang: "Valoda:",
    label_theme: "Tēma:",
    theme_light: "Gaiša",
    theme_dark: "Tumšā",
    theme_anime: "Anime",
    prev_month: "Iepriekšējais mēnesis",
    next_month: "Nākamais mēnesis",
    total: "Kopā mēnesī",
    ph_title: "Par ko iztērēts",
    ph_amount: "Summa",
    add: "Pievienot",
    empty: "Šajā mēnesī izdevumu vēl nav.",
    delete: "Dzēst",
    cat_food: "Ēdiens",
    cat_transport: "Transports",
    cat_home: "Mājoklis",
    cat_fun: "Izklaide",
    cat_health: "Veselība",
    cat_other: "Cits",
    budget_title: "Mēneša budžets",
    budget_ph: "Budžets, €",
    budget_save: "Saglabāt",
    budget_hint: "Atstājiet lauku tukšu, lai noņemtu budžetu.",
    budget_none: "Budžets nav iestatīts. Ievadiet summu, lai sekotu izdevumiem.",
    budget_left: "Atlicis {amount} no {budget}",
    budget_over: "Pārsniegts par {amount} (budžets {budget})",
    year_title: "Gada pārskats: {year}",
    year_total: "Kopā gadā: {amount}",
    receipt_label: "Čeks (foto vai PDF, līdz 5 MB)",
    receipt_view: "Čeks",
    receipt_open: "Atvērt jaunā cilnē",
    receipt_close: "Aizvērt",
    receipt_bad_type: "Der tikai attēls vai PDF.",
    receipt_too_big: "Fails ir lielāks par 5 MB.",
    receipt_error: "Izdevums saglabāts, bet čeku saglabāt neizdevās.",
    edit_title: "Izdevuma labošana",
    save: "Saglabāt",
    cancel: "Atcelt",
    edit: "Labot",
    receipt_current: "Pašreizējais čeks: {name}. Izvēlieties jaunu failu, lai to aizstātu.",
    receipt_remove: "Dzēst čeku"
  }
};

/*
  📚 УРОК №2 — Язык и формат чисел с датами
  Перевести слова мало: в разных странах по-разному пишут даты и суммы
  (например, «42,50 €» и «€42.50»). Встроенные средства браузера (Intl и toLocaleDateString)
  умеют это делать сами, если сказать им код локали: язык + страна.
  Здесь мы связываем наш короткий код языка («ru») с полным кодом локали («ru-RU»).
*/
const LOCALES = {
  ru: "ru-RU",
  en: "en-GB",
  lv: "lv-LV"
};
