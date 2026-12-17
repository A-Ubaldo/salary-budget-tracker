const KEY = "salaryBudgetTracker_v1";

const $ = id => document.getElementById(id);

let state = load();

let deferredPrompt = null;

// LOAD SAVED DATA
function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {
      cutoffs: [],
      activeId: null
    };
  } catch {
    return {
      cutoffs: [],
      activeId: null
    };
  }
}

// SAVE DATA
function save() {
  recalcCarryovers();

  localStorage.setItem(KEY, JSON.stringify(state));

  render();
}

// FORMAT PHILIPPINE PESO
function money(amount) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(amount) || 0);
}

// PREVENT HTML INJECTION
function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// GET CURRENT CUTOFF
function active() {
  return state.cutoffs.find(c => c.id === state.activeId)
    || state.cutoffs[state.cutoffs.length - 1]
    || null;
}

// GET LATEST CUTOFF
function latest() {
  return state.cutoffs[state.cutoffs.length - 1] || null;
}

// TOTAL AMOUNT
function total(items) {
  return items.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );
}

// CALCULATE CUTOFF BALANCE
function calc(c) {

  const expenses = total(c.expenses);

  const bills = total(
    c.allocations.filter(x => x.type === "bill")
  );

  const self = total(
    c.allocations.filter(x => x.type === "self")
  );

  const savings = total(
    c.allocations.filter(x => x.type === "savings")
  );

  const available =
    Number(c.salary) +
    Number(c.carry || 0) -
    expenses -
    bills -
    self -
    savings;

  return {
    expenses,
    bills,
    self,
    savings,
    available
  };
}

// AUTOMATIC BALANCE CARRY-OVER
function recalcCarryovers() {

  state.cutoffs.forEach((c, index) => {

    if (index === 0) {
      c.carry = 0;
    } else {

      const previous = state.cutoffs[index - 1];

      c.carry = Math.max(
        0,
        calc(previous).available
      );

    }

  });

}

// SHOW NOTIFICATION
function toast(message) {

  $("toast").textContent = message;

  $("toast").classList.add("show");

  setTimeout(() => {
    $("toast").classList.remove("show");
  }, 2300);

}

// GET EMPTY MESSAGE
function empty() {
  return '<div class="empty">Nothing added yet.</div>';
}

// CREATE EXPENSE OR ALLOCATION ITEM
function recordHTML(item, kind) {

  const date = item.date
    ? new Date(item.date + "T12:00:00")
        .toLocaleDateString("en-PH", {
          month: "short",
          day: "numeric",
          year: "numeric"
        })
    : kind;

  return `
    <div class="record">

      <div class="record-name">
        <b>${esc(item.name)}</b>
        <small>${esc(date)}</small>
      </div>

      <div class="record-right">

        ${money(item.amount)}

        <button
          class="delete"
          data-kind="${kind}"
          data-id="${item.id}"
          aria-label="Delete entry">
          ×
        </button>

      </div>

    </div>
  `;
}

// RENDER ALL DATA
function render() {

  const c = active();

  const allSavings = state.cutoffs.reduce(
    (sum, cutoff) =>
      sum + total(
        cutoff.allocations.filter(a => a.type === "savings")
      ),
    0
  );

  const current = c ? calc(c) : null;

  $("available").textContent =
    money(current ? current.available : 0);

  $("salaryTotal").textContent =
    money(c ? Number(c.salary) + Number(c.carry || 0) : 0);

  $("savingsTotal").textContent = money(allSavings);

  $("savingsProgress").textContent = money(allSavings);

  $("spentTotal").textContent =
    money(current
      ? current.expenses + current.bills + current.self
      : 0
    );

  // SALARY HISTORY
  $("cutoffList").innerHTML = state.cutoffs.length

    ? state.cutoffs.slice().reverse().map(x => {

        const t = calc(x);

        return `

          <div class="cutoff-card ${
            c && c.id === x.id ? "active" : ""
          }">

            <div class="cutoff-title">

              <b>${esc(x.label)}</b>

              <small>${esc(x.date)}</small>

              ${
                c && c.id === x.id
                  ? '<span class="tag">CURRENT</span>'
                  : ""
              }

            </div>

            <div class="metric">
              <small>Salary + carry</small>
              <span>${money(Number(x.salary) + Number(x.carry || 0))}</span>
            </div>

            <div class="metric">
              <small>Saved</small>
              <span>${money(t.savings)}</span>
            </div>

            <div class="metric">
              <small>Remaining</small>
              <span>${money(t.available)}</span>
            </div>

            <div class="cutoff-actions">

              <button
                class="select-cutoff"
                data-select="${x.id}">
                View cutoff
              </button>

              <button
                class="delete-cutoff"
                data-delete-cutoff="${x.id}">
                Delete
              </button>

            </div>

          </div>

        `;

      }).join("")

    : empty();

  // DAILY GASTOS
  $("expenseList").innerHTML = c

    ? (
        c.expenses.length
          ? c.expenses.slice().reverse()
              .map(x => recordHTML(x, "expense"))
              .join("")
          : empty()
      )

    : '<div class="empty">Add a salary cutoff to start tracking.</div>';

  // BILLS, PERSONAL, SAVINGS
  const groups = [
    ["bill", "billList"],
    ["self", "selfList"],
    ["savings", "savingList"]
  ];

  groups.forEach(([type, id]) => {

    const items = c
      ? c.allocations.filter(x => x.type === type)
      : [];

    $(id).innerHTML = items.length
      ? items.slice().reverse()
          .map(x => recordHTML(x, type))
          .join("")
      : empty();

  });

}

// ADD SALARY
function openSalary() {

  $("salaryLabel").value = "";

  $("salaryAmount").value = "";

  $("salaryDate").value =
    new Date().toISOString().slice(0, 10);

  $("salaryDialog").showModal();

}

$("addSalaryBtn").onclick = openSalary;

$("closeDialog").onclick = () =>
  $("salaryDialog").close();

$("cancelDialog").onclick = () =>
  $("salaryDialog").close();

// SAVE NEW SALARY
$("salaryForm").addEventListener("submit", e => {

  e.preventDefault();

  const salary = Number($("salaryAmount").value);

  if (!salary || salary <= 0) return;

  const previous = latest();

  const carry = previous
    ? Math.max(0, calc(previous).available)
    : 0;

  const cutoff = {

    id: crypto.randomUUID(),

    label: $("salaryLabel").value.trim(),

    salary: salary,

    date: $("salaryDate").value,

    carry: carry,

    expenses: [],

    allocations: []

  };

  state.cutoffs.push(cutoff);

  state.activeId = cutoff.id;

  $("salaryDialog").close();

  save();

  toast("Salary added. Previous balance carried over!");

});

// ADD DAILY GASTOS
$("expenseForm").addEventListener("submit", e => {

  e.preventDefault();

  const c = active();

  if (!c) {
    toast("Add a salary cutoff first.");
    return;
  }

  const amount = Number($("expenseAmount").value);

  if (!amount || amount <= 0) return;

  c.expenses.push({

    id: crypto.randomUUID(),

    name: $("expenseName").value.trim(),

    amount: amount,

    date: $("expenseDate").value

  });

  e.target.reset();

  $("expenseDate").value =
    new Date().toISOString().slice(0, 10);

  save();

  toast("Gastos added!");

});

// ADD BILLS, SELF, SAVINGS
$("allocationForm").addEventListener("submit", e => {

  e.preventDefault();

  const c = active();

  if (!c) {
    toast("Add a salary cutoff first.");
    return;
  }

  const amount = Number($("allocationAmount").value);

  if (!amount || amount <= 0) return;

  c.allocations.push({

    id: crypto.randomUUID(),

    type: $("allocationType").value,

    name: $("allocationName").value.trim(),

    amount: amount

  });

  e.target.reset();

  save();

  toast("Allocation added!");

});

// CHANGE CATEGORY PLACEHOLDER
$("allocationType").onchange = () => {

  const type = $("allocationType").value;

  $("allocationName").placeholder =
    type === "bill"
      ? "e.g. Electricity"
      : type === "self"
        ? "e.g. Personal allowance"
        : "e.g. Emergency fund";

};

// DELETE AND SELECT CUTOFF
document.addEventListener("click", e => {

  // DELETE ENTIRE CUTOFF
  const delCutoff = e.target.closest("[data-delete-cutoff]");

  if (delCutoff) {

    const id = delCutoff.dataset.deleteCutoff;

    const target = state.cutoffs.find(x => x.id === id);

    if (!target) return;

    const confirmed = confirm(
      `Delete "${target.label}" and all its expenses, bills, personal allocations, and savings? Later cutoff balances will be recalculated. This cannot be undone.`
    );

    if (!confirmed) return;

    const index = state.cutoffs.findIndex(x => x.id === id);

    state.cutoffs.splice(index, 1);

    if (state.activeId === id) {

      state.activeId =
        state.cutoffs[Math.min(index, state.cutoffs.length - 1)]?.id
        || null;

    }

    save();

    toast("Cutoff deleted. Later balances recalculated.");

    return;

  }

  // SELECT CUTOFF
  const sel = e.target.closest("[data-select]");

  if (sel) {

    state.activeId = sel.dataset.select;

    save();

    return;

  }

  // DELETE INDIVIDUAL ENTRY
  const del = e.target.closest("[data-kind]");

  if (del) {

    const c = active();

    if (!c) return;

    const kind = del.dataset.kind;

    const id = del.dataset.id;

    if (kind === "expense") {

      c.expenses = c.expenses.filter(x => x.id !== id);

    } else {

      c.allocations = c.allocations.filter(x => x.id !== id);

    }

    save();

    toast("Entry deleted.");

  }

});

// SET DEFAULT DATE
$("expenseDate").value =
  new Date().toISOString().slice(0, 10);

// EXPORT TO EXCEL
$("exportBtn").onclick = () => {

  if (!window.XLSX) {

    toast("Excel export needs an internet connection.");

    return;

  }

  const wb = XLSX.utils.book_new();

  // SALARY CUTOFFS
  const cutoffRows = [[

    "Cutoff",
    "Pay Date",
    "Salary (PHP)",
    "Carry-over (PHP)",
    "Total Available (PHP)",
    "Daily Gastos (PHP)",
    "Bills (PHP)",
    "For Myself (PHP)",
    "Savings (PHP)",
    "Remaining Balance (PHP)"

  ]];

  // DAILY GASTOS
  const gastoRows = [[

    "Cutoff",
    "Pay Date",
    "Description",
    "Date",
    "Amount (PHP)"

  ]];

  // ALLOCATIONS
  const allocationRows = [[

    "Cutoff",
    "Pay Date",
    "Category",
    "Name",
    "Amount (PHP)"

  ]];

  // COLLECT ALL CUTOFF DATA
  state.cutoffs.forEach(c => {

    const t = calc(c);

    cutoffRows.push([

      c.label,
      c.date,
      Number(c.salary),
      Number(c.carry || 0),
      Number(c.salary) + Number(c.carry || 0),
      t.expenses,
      t.bills,
      t.self,
      t.savings,
      t.available

    ]);

    // EXPENSES
    c.expenses.forEach(x => {

      gastoRows.push([

        c.label,
        c.date,
        x.name,
        x.date,
        Number(x.amount)

      ]);

    });

    // BILLS, SELF, SAVINGS
    c.allocations.forEach(x => {

      allocationRows.push([

        c.label,
        c.date,

        x.type === "bill"
          ? "Bill to pay"
          : x.type === "self"
            ? "For myself"
            : "Savings",

        x.name,
        Number(x.amount)

      ]);

    });

  });

  // SUMMARY SHEET
  const summaryRows = [

    ["MY SALARY BUDGET BACKUP"],

    ["Exported on", new Date().toLocaleString()],

    [],

    ["Number of cutoffs", state.cutoffs.length],

    [
      "Total savings (PHP)",
      state.cutoffs.reduce(
        (sum, c) =>
          sum + total(
            c.allocations.filter(a => a.type === "savings")
          ),
        0
      )
    ],

    ["Current cutoff", active()?.label || "None"],

    [
      "Current remaining balance (PHP)",
      active() ? calc(active()).available : 0
    ]

  ];

  // CREATE EXCEL SHEETS
  function addSheet(rows, name, widths) {

    const ws = XLSX.utils.aoa_to_sheet(rows);

    ws["!cols"] = widths.map(width => ({
      wch: width
    }));

    XLSX.utils.book_append_sheet(wb, ws, name);

  }

  addSheet(summaryRows, "Summary", [32, 30]);

  addSheet(cutoffRows, "Salary Cutoffs", [
    22, 16, 18, 18, 22, 18, 16, 18, 16, 22
  ]);

  addSheet(gastoRows, "Daily Gastos", [
    22, 16, 32, 16, 18
  ]);

  addSheet(allocationRows, "Bills Self Savings", [
    22, 16, 20, 30, 18
  ]);

  // DOWNLOAD EXCEL FILE
  XLSX.writeFile(
    wb,
    "my-salary-budget-backup.xlsx"
  );

  toast("Excel backup downloaded!");

};

// RESET ALL DATA
$("resetBtn").onclick = () => {

  const confirmed = confirm(
    "Delete ALL salary, expense, bill, and savings records? This cannot be undone."
  );

  if (!confirmed) return;

  state = {
    cutoffs: [],
    activeId: null
  };

  save();

  toast("All tracker data reset.");

};

// INSTALL APP
window.addEventListener("beforeinstallprompt", e => {

  e.preventDefault();

  deferredPrompt = e;

  $("installBtn").hidden = false;

});

$("installBtn").onclick = async () => {

  if (!deferredPrompt) return;

  deferredPrompt.prompt();

  await deferredPrompt.userChoice;

  deferredPrompt = null;

  $("installBtn").hidden = true;

};

// OFFLINE SUPPORT
if ("serviceWorker" in navigator && location.protocol !== "file:") {

  window.addEventListener("load", () => {

    navigator.serviceWorker
      .register("./sw.js")
      .catch(error => console.error(error));

  });

}

// INITIALIZE APP
recalcCarryovers();

localStorage.setItem(KEY, JSON.stringify(state));

render();
