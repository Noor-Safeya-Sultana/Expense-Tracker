const form = document.getElementById("transactionForm");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const dateInput = document.getElementById("date");
const monthFilter = document.getElementById("monthFilter");
const dailyDate = document.getElementById("dailyDate");
const yearFilter = document.getElementById("yearFilter");
const twelveMonthBody = document.getElementById("twelveMonthBody");

const monthlyViewBtn = document.getElementById("monthlyViewBtn");
const allRecordsBtn = document.getElementById("allRecordsBtn");

const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const sourceInput = document.getElementById("source");
const categoryInput = document.getElementById("category");
const descriptionInput = document.getElementById("description");

const monthlyBudgetInput = document.getElementById("monthlyBudgetInput");
const dailyBudgetInput = document.getElementById("dailyBudgetInput");
const saveBudgetBtn = document.getElementById("saveBudgetBtn");
const budgetAlertBox = document.getElementById("budgetAlertBox");
const monthlyBudgetBar = document.getElementById("monthlyBudgetBar");
const dailyBudgetBar = document.getElementById("dailyBudgetBar");
const monthlyBudgetText = document.getElementById("monthlyBudgetText");
const dailyBudgetText = document.getElementById("dailyBudgetText");

const exportBtn = document.getElementById("exportBtn");
const backupJsonBtn = document.getElementById("backupJsonBtn");
const restoreJsonBtn = document.getElementById("restoreJsonBtn");
const restoreJsonInput = document.getElementById("restoreJsonInput");
const toastEl = document.getElementById("toastNotification");

const filterCards = Array.from(document.querySelectorAll(".filter-card"));

const STORAGE_KEY = "noorExpenseTrackerTransactions";
const BUDGET_KEY = "noorExpenseTrackerBudgets";

let transactions = [];
let budgets = { monthly: 0, daily: 0 };
let showAllRecords = false;
let activeCardFilter = null; // null | "home" | "tuition" | "expense"
let editingId = null;

// Toast helper
let toastTimer = null;
function showToast(message, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle("error", isError);
    toastEl.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastEl.classList.remove("show");
    }, 2800);
}

// Load saved transactions (all months preserved)
try {
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    transactions = Array.isArray(savedData) ? savedData : [];
} catch {
    transactions = [];
}

// Fix legacy Daily Expense entries saved as income
let dataChanged = false;
transactions.forEach(item => {
    if (item.source === "perday" && item.type !== "expense") {
        item.type = "expense";
        dataChanged = true;
    }
});

// Load saved budgets
try {
    const savedBudgets = JSON.parse(localStorage.getItem(BUDGET_KEY) || "{}");
    budgets.monthly = Math.max(0, Number(savedBudgets.monthly) || 0);
    budgets.daily = Math.max(0, Number(savedBudgets.daily) || 0);
} catch {
    budgets = { monthly: 0, daily: 0 };
}

function getToday() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

const today = getToday();
dateInput.value = today;
dailyDate.value = today;
monthFilter.value = today.slice(0, 7);
if (monthlyBudgetInput && budgets.monthly > 0) monthlyBudgetInput.value = budgets.monthly;
if (dailyBudgetInput && budgets.daily > 0) dailyBudgetInput.value = budgets.daily;

function money(amount) {
    return "৳ " + Number(amount).toLocaleString("en-BD", {
        maximumFractionDigits: 2
    });
}

function saveTransactions() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
        return true;
    } catch {
        showToast("Could not save data in browser storage.", true);
        return false;
    }
}

if (dataChanged) {
    saveTransactions();
}

function saveBudgets() {
    try {
        localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
        return true;
    } catch {
        showToast("Could not save budget settings.", true);
        return false;
    }
}

function getMonthlyTransactions() {
    const selectedMonth = monthFilter.value;
    if (!selectedMonth) return [];
    return transactions.filter(item => item.date.startsWith(selectedMonth));
}

function getActiveTransactions() {
    return showAllRecords ? [...transactions] : getMonthlyTransactions();
}

function applyCardFilter(records) {
    if (!activeCardFilter) return records;
    if (activeCardFilter === "home") return records.filter(item => item.source === "home");
    if (activeCardFilter === "tuition") return records.filter(item => item.source === "tuition");
    if (activeCardFilter === "expense") return records.filter(item => item.type === "expense");
    return records;
}

function sumTransactions(items) {
    return items.reduce((total, item) => total + Number(item.amount), 0);
}

// Enforce expense type for Daily Expense
sourceInput.addEventListener("change", () => {
    if (sourceInput.value === "perday") typeInput.value = "expense";
});

typeInput.addEventListener("change", () => {
    if (sourceInput.value === "perday") typeInput.value = "expense";
});

// Sidebar active state (click + scroll)
const navLinks = Array.from(document.querySelectorAll(".sidebar nav a"));
const navSections = navLinks
    .map(link => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

function setActiveNav(hash) {
    navLinks.forEach(link => {
        link.classList.toggle("active", link.getAttribute("href") === hash);
    });
}

navLinks.forEach(link => {
    link.addEventListener("click", () => setActiveNav(link.getAttribute("href")));
});

window.addEventListener("scroll", () => {
    const scrollPos = window.scrollY + 140;
    let currentHash = "#dashboard";
    navSections.forEach(section => {
        if (section.offsetTop <= scrollPos) currentHash = "#" + section.id;
    });
    setActiveNav(currentHash);
}, { passive: true });

// Card filter controls
filterCards.forEach(card => {
    function toggleFilter() {
        const selected = card.dataset.filter;
        activeCardFilter = activeCardFilter === selected ? null : selected;
        updateDashboard();
        document.getElementById("history")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    card.addEventListener("click", toggleFilter);
    card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleFilter();
        }
    });
});

function syncViewAndFilterUI() {
    monthlyViewBtn?.classList.toggle("active", !showAllRecords);
    allRecordsBtn?.classList.toggle("active", showAllRecords);

    filterCards.forEach(card => {
        const isActive = card.dataset.filter === activeCardFilter;
        card.classList.toggle("active-filter", isActive);
        card.setAttribute("aria-pressed", String(isActive));
    });

    const heading = document.getElementById("historyHeadingTitle");
    if (!heading) return;

    let badge = document.getElementById("historyFilterBadge");
    if (!activeCardFilter) {
        badge?.remove();
        return;
    }

    if (!badge) {
        badge = document.createElement("button");
        badge.id = "historyFilterBadge";
        badge.type = "button";
        badge.className = "filter-badge";
        badge.addEventListener("click", () => {
            activeCardFilter = null;
            updateDashboard();
        });
        heading.appendChild(badge);
    }

    const labels = {
        home: "Home Support (clear)",
        tuition: "Tuition Income (clear)",
        expense: "Total Expense (clear)"
    };
    badge.textContent = labels[activeCardFilter] || "Filtered";
}

function resetFormToAdd(defaultDate = today) {
    editingId = null;
    form.reset();
    dateInput.value = defaultDate;
    typeInput.value = "expense";
    sourceInput.value = "perday";
    categoryInput.value = "None";
    formTitle.innerHTML = '<i class="fa-solid fa-circle-plus"></i> Add Transaction';
    submitBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add Transaction';
    cancelEditBtn.hidden = true;
}

cancelEditBtn?.addEventListener("click", () => {
    resetFormToAdd(dateInput.value || today);
    showToast("Edit cancelled.");
});

function startEditTransaction(id) {
    const item = transactions.find(t => t.id === id);
    if (!item) return;

    editingId = item.id;
    dateInput.value = item.date;
    typeInput.value = item.type;
    sourceInput.value = item.source;
    categoryInput.value = item.category;
    amountInput.value = item.amount;
    descriptionInput.value = item.description || "";

    formTitle.innerHTML = '<i class="fa-solid fa-pen"></i> Edit Transaction';
    submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Update Transaction';
    cancelEditBtn.hidden = false;

    form.scrollIntoView({ behavior: "smooth", block: "center" });
    showToast("Editing transaction.");
}

// Budget bar & alerts (80% warning, 100%+ alert)
function setBarState(barEl, ratio) {
    if (!barEl) return;
    const pct = Math.min(Math.max(ratio * 100, 0), 100);
    barEl.style.width = `${pct}%`;

    if (ratio >= 1) barEl.style.background = "#dc405a";
    else if (ratio >= 0.8) barEl.style.background = "#e6a800";
    else barEl.style.background = "#6741e8";
}

function updateBudgetAlerts(periodExpense, dailyExpense) {
    const mLimit = Number(budgets.monthly) || 0;
    const dLimit = Number(budgets.daily) || 0;

    const mRatio = mLimit > 0 ? periodExpense / mLimit : 0;
    const dRatio = dLimit > 0 ? dailyExpense / dLimit : 0;

    if (monthlyBudgetText) {
        monthlyBudgetText.textContent = mLimit > 0 ? `${Math.round(mRatio * 100)}%` : "No limit";
    }
    if (dailyBudgetText) {
        dailyBudgetText.textContent = dLimit > 0 ? `${Math.round(dRatio * 100)}%` : "No limit";
    }

    setBarState(monthlyBudgetBar, mLimit > 0 ? mRatio : 0);
    setBarState(dailyBudgetBar, dLimit > 0 ? dRatio : 0);

    if (!budgetAlertBox) return;
    budgetAlertBox.classList.remove("alert-warn", "alert-danger");

    if (mLimit <= 0 && dLimit <= 0) {
        budgetAlertBox.textContent = "No budget limit set yet.";
        return;
    }

    const alerts = [];
    let severity = "ok";

    if (!showAllRecords && mLimit > 0) {
        if (mRatio >= 1) {
            alerts.push("Monthly budget exceeded (100%+).");
            severity = "danger";
        } else if (mRatio >= 0.8) {
            alerts.push("Monthly budget reached 80%+ warning.");
            severity = "warn";
        }
    }

    if (dLimit > 0) {
        if (dRatio >= 1) {
            alerts.push("Daily budget exceeded (100%+).");
            severity = "danger";
        } else if (dRatio >= 0.8) {
            alerts.push("Daily budget reached 80%+ warning.");
            if (severity !== "danger") severity = "warn";
        }
    }

    if (alerts.length > 0) {
        budgetAlertBox.textContent = alerts.join(" ");
        budgetAlertBox.classList.add(severity === "danger" ? "alert-danger" : "alert-warn");
    } else {
        budgetAlertBox.textContent = "Spending is within your set budget limits.";
    }
}

saveBudgetBtn?.addEventListener("click", () => {
    budgets = {
        monthly: Math.max(0, Number(monthlyBudgetInput?.value) || 0),
        daily: Math.max(0, Number(dailyBudgetInput?.value) || 0)
    };
    if (saveBudgets()) {
        updateDashboard();
        showToast("Budget limits saved!");
    }
});

// 12-Month Summary Table
function renderTwelveMonthTable() {
    if (!yearFilter || !twelveMonthBody) return;

    const baseYear = (monthFilter.value || today.slice(0, 7)).slice(0, 4);
    const years = new Set([
        baseYear,
        ...transactions.map(t => t.date.slice(0, 4)).filter(Boolean)
    ]);
    const sortedYears = Array.from(years).sort((a, b) => b.localeCompare(a));

    const prevYear = yearFilter.value;
    yearFilter.innerHTML = "";
    sortedYears.forEach(y => {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = y;
        yearFilter.appendChild(option);
    });
    yearFilter.value = sortedYears.includes(prevYear) ? prevYear : baseYear;

    const selectedYear = yearFilter.value;
    const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    twelveMonthBody.innerHTML = "";

    for (let i = 0; i < 12; i++) {
        const ym = `${selectedYear}-${String(i + 1).padStart(2, "0")}`;
        const items = transactions.filter(t => t.date.startsWith(ym));
        const income = sumTransactions(items.filter(t => t.type === "income"));
        const expense = sumTransactions(items.filter(t => t.type === "expense"));
        const savings = income - expense;

        const row = document.createElement("tr");
        row.className = "month-jump-row";
        row.innerHTML = `
            <td>${monthNames[i]} ${selectedYear}</td>
            <td class="income-label">${money(income)}</td>
            <td class="expense-label">${money(expense)}</td>
            <td>${money(savings)}</td>
        `;

        row.addEventListener("click", () => {
            showAllRecords = false;
            monthFilter.value = ym;
            updateDashboard();
            document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
        });

        twelveMonthBody.appendChild(row);
    }
}

yearFilter?.addEventListener("change", renderTwelveMonthTable);

function updateDashboard() {
    syncViewAndFilterUI();

    const activeRecords = getActiveTransactions();
    const expenses = activeRecords.filter(item => item.type === "expense");
    const incomes = activeRecords.filter(item => item.type === "income");

    const homeIncome = sumTransactions(incomes.filter(item => item.source === "home"));
    const homeExpenses = sumTransactions(expenses.filter(item => item.source === "home"));

    const tuitionIncome = sumTransactions(incomes.filter(item => item.source === "tuition"));
    const tuitionExpenses = sumTransactions(expenses.filter(item => item.source === "tuition"));

    const totalIncome = sumTransactions(incomes);
    const totalExpense = sumTransactions(expenses);

    document.getElementById("homeReceived").textContent = money(homeIncome);
    document.getElementById("homeSpent").textContent = money(homeExpenses);
    document.getElementById("homeSaved").textContent = money(homeIncome - homeExpenses);

    document.getElementById("tuitionReceived").textContent = money(tuitionIncome);
    document.getElementById("tuitionSpent").textContent = money(tuitionExpenses);
    document.getElementById("tuitionSaved").textContent = money(tuitionIncome - tuitionExpenses);

    document.getElementById("totalIncome").textContent = money(totalIncome);
    document.getElementById("balanceExpense").textContent = money(totalExpense);
    document.getElementById("remainingBalance").textContent = money(totalIncome - totalExpense);
    document.getElementById("totalExpense").textContent = money(totalExpense);

    const periodLabel = document.getElementById("expensePeriodLabel");
    const avgRow = document.getElementById("averageExpenseRow");
    const avgEl = document.getElementById("averageExpense");

    if (showAllRecords) {
        if (periodLabel) periodLabel.textContent = "All recorded months";
        const uniqueDays = new Set(expenses.map(item => item.date)).size;
        if (avgEl) avgEl.textContent = money(totalExpense / Math.max(uniqueDays, 1));
        if (avgRow?.firstChild) avgRow.firstChild.textContent = "Avg/active day: ";
    } else {
        if (periodLabel) periodLabel.textContent = "This month";
        const [year, month] = (monthFilter.value || today.slice(0, 7)).split("-").map(Number);
        const now = new Date();
        const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
        const daysInMonth = new Date(year, month, 0).getDate();
        const daysCount = isCurrentMonth ? now.getDate() : daysInMonth;

        if (avgEl) avgEl.textContent = money(totalExpense / Math.max(daysCount, 1));
        if (avgRow?.firstChild) avgRow.firstChild.textContent = "Average/day: ";
    }

    const dailyExpense = updateDailySummary();
    updateBudgetAlerts(totalExpense, dailyExpense);
    updateChart(expenses);
    renderTwelveMonthTable();

    const filteredRecords = applyCardFilter(activeRecords);
    const emptyMessage = document.getElementById("emptyMessage");
    if (emptyMessage) {
        if (activeCardFilter === "home") emptyMessage.textContent = "No Home Support records found.";
        else if (activeCardFilter === "tuition") emptyMessage.textContent = "No Tuition records found.";
        else if (activeCardFilter === "expense") emptyMessage.textContent = "No expense records found.";
        else {
            emptyMessage.textContent = showAllRecords
                ? "No transactions recorded yet."
                : "No transactions for this month yet.";
        }
    }

    renderTransactions(filteredRecords);
}

form.addEventListener("submit", event => {
    event.preventDefault();

    const amount = Number(amountInput.value);
    const date = dateInput.value;
    const source = sourceInput.value;

    if (!date || !Number.isFinite(amount) || amount <= 0) {
        showToast("Please enter a valid date and amount.", true);
        return;
    }

    const payload = {
        date,
        type: source === "perday" ? "expense" : typeInput.value,
        source,
        category: categoryInput.value,
        amount,
        description: descriptionInput.value.trim()
    };

    if (editingId) {
        const snapshot = [...transactions];
        transactions = transactions.map(item =>
            item.id === editingId ? { ...item, ...payload } : item
        );
        if (!saveTransactions()) {
            transactions = snapshot;
            return;
        }
        monthFilter.value = date.slice(0, 7);
        dailyDate.value = date;
        showAllRecords = false;
        resetFormToAdd(date);
        updateDashboard();
        showToast("Transaction updated!");
        return;
    }

    const newTransaction = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        ...payload
    };

    transactions.push(newTransaction);
    if (!saveTransactions()) {
        transactions.pop();
        return;
    }

    monthFilter.value = date.slice(0, 7);
    dailyDate.value = date;
    showAllRecords = false;
    resetFormToAdd(date);
    updateDashboard();
    showToast("Transaction added successfully!");
});

function updateDailySummary() {
    const selectedDate = dailyDate.value;
    const dailyExpenses = transactions.filter(
        item => item.date === selectedDate && item.type === "expense"
    );
    const dailyTotal = sumTransactions(dailyExpenses);

    document.getElementById("dailyTotal").textContent = money(dailyTotal);
    document.getElementById("dailyCount").textContent = dailyExpenses.length;
    return dailyTotal;
}

function updateChart(expenses) {
    const chart = document.getElementById("expenseChart");
    const legend = document.getElementById("chartLegend");
    const total = sumTransactions(expenses);

    document.getElementById("chartTotal").textContent = money(total);

    const colors = [
        "#367cf5", "#ff9f43", "#8b48e8", "#16b981",
        "#ed5570", "#13a7b5", "#9293a8", "#cfaa22"
    ];

    const categories = {};
    expenses.forEach(item => {
        categories[item.category] = (categories[item.category] || 0) + Number(item.amount);
    });

    const entries = Object.entries(categories);
    legend.innerHTML = "";

    if (total === 0 || entries.length === 0) {
        chart.style.background = "#e9e6f8";
        legend.textContent = "No expenses yet.";
        return;
    }

    let currentPercent = 0;
    const segments = [];

    entries.forEach(([, amount], index) => {
        const percent = (amount / total) * 100;
        const start = currentPercent;
        const end = currentPercent + percent;
        segments.push(`${colors[index % colors.length]} ${start}% ${end}%`);
        currentPercent = end;
    });

    chart.style.background = `conic-gradient(${segments.join(", ")})`;

    entries.forEach(([category, amount], index) => {
        const item = document.createElement("div");
        item.className = "legend-item";

        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.backgroundColor = colors[index % colors.length];

        const label = document.createElement("span");
        label.textContent = `${category}: ${money(amount)}`;

        item.append(dot, label);
        legend.appendChild(item);
    });
}

function renderTransactions(items) {
    const list = document.getElementById("transactionList");
    const emptyMessage = document.getElementById("emptyMessage");
    list.innerHTML = "";

    const sorted = [...items].sort(
        (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)
    );

    emptyMessage.hidden = sorted.length > 0;

    sorted.forEach(item => {
        const row = document.createElement("tr");

        const values = [
            item.date,
            item.category,
            item.type === "income" ? "Income" : "Expense",
            sourceName(item.source),
            money(item.amount),
            item.description || "-"
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;
            if (index === 2) {
                cell.className = item.type === "income" ? "income-label" : "expense-label";
            }
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const actionGroup = document.createElement("div");
        actionGroup.className = "action-btns";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "edit-btn";
        editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
        editBtn.setAttribute("aria-label", "Edit transaction");
        editBtn.addEventListener("click", () => startEditTransaction(item.id));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-btn";
        deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
        deleteBtn.setAttribute("aria-label", "Delete transaction");
        deleteBtn.addEventListener("click", () => {
            if (!confirm("Do you want to delete this transaction?")) return;

            const oldTransactions = transactions;
            transactions = transactions.filter(t => t.id !== item.id);

            if (!saveTransactions()) {
                transactions = oldTransactions;
                return;
            }

            if (editingId === item.id) resetFormToAdd(dateInput.value || today);
            updateDashboard();
            showToast("Transaction deleted.");
        });

        actionGroup.append(editBtn, deleteBtn);
        actionCell.appendChild(actionGroup);
        row.appendChild(actionCell);
        list.appendChild(row);
    });
}

function sourceName(source) {
    const names = {
        home: "Home",
        tuition: "Tuition",
        perday: "Daily Expense"
    };
    return names[source] || source;
}

monthlyViewBtn?.addEventListener("click", () => {
    showAllRecords = false;
    if (!monthFilter.value) monthFilter.value = today.slice(0, 7);
    updateDashboard();
});

allRecordsBtn?.addEventListener("click", () => {
    showAllRecords = true;
    updateDashboard();
});

monthFilter.addEventListener("change", () => {
    showAllRecords = false;
    updateDashboard();
});

dailyDate.addEventListener("change", () => {
    const dailyExpense = updateDailySummary();
    const activeExpense = sumTransactions(
        getActiveTransactions().filter(item => item.type === "expense")
    );
    updateBudgetAlerts(activeExpense, dailyExpense);
});

function sanitizeCsvCell(value) {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
}

exportBtn?.addEventListener("click", () => {
    const items = applyCardFilter(getActiveTransactions());
    if (items.length === 0) {
        showToast("There are no transactions to export.", true);
        return;
    }

    const rows = [
        ["Date", "Type", "Source", "Category", "Amount", "Description"],
        ...items.map(item => [
            item.date,
            item.type,
            sourceName(item.source),
            item.category,
            item.amount,
            item.description
        ])
    ];

    const csv = rows.map(row => row.map(sanitizeCsvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const scope = showAllRecords ? "all-months" : monthFilter.value;
    const filterPart = activeCardFilter ? `-${activeCardFilter}` : "";
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${scope}${filterPart}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast("CSV exported!");
});

backupJsonBtn?.addEventListener("click", () => {
    const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        budgets,
        transactions
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expense-backup-${getToday()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast("JSON backup downloaded!");
});

restoreJsonBtn?.addEventListener("click", () => restoreJsonInput?.click());

restoreJsonInput?.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
        const parsed = JSON.parse(await file.text());
        const list = Array.isArray(parsed) ? parsed : parsed?.transactions;
        if (!Array.isArray(list)) throw new Error("Invalid format");

        transactions = list
            .filter(item => item && typeof item.date === "string" && Number.isFinite(Number(item.amount)))
            .map(item => ({
                id: String(item.id || Date.now() + Math.random().toString(36).slice(2)),
                date: item.date,
                type: item.source === "perday" ? "expense" : (item.type === "income" ? "income" : "expense"),
                source: ["home", "tuition", "perday"].includes(item.source) ? item.source : "perday",
                category: String(item.category || "None"),
                amount: Number(item.amount),
                description: String(item.description || "")
            }));

        if (parsed && !Array.isArray(parsed) && parsed.budgets) {
            budgets = {
                monthly: Math.max(0, Number(parsed.budgets.monthly) || 0),
                daily: Math.max(0, Number(parsed.budgets.daily) || 0)
            };
            saveBudgets();
            if (monthlyBudgetInput) monthlyBudgetInput.value = budgets.monthly || "";
            if (dailyBudgetInput) dailyBudgetInput.value = budgets.daily || "";
        }

        saveTransactions();
        resetFormToAdd(dateInput.value || today);
        updateDashboard();
        showToast("JSON backup restored!");
    } catch {
        showToast("Invalid JSON backup file.", true);
    } finally {
        restoreJsonInput.value = "";
    }
});

// Register PWA Service Worker (works on HTTPS or localhost)
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
}

// Start
updateDashboard();