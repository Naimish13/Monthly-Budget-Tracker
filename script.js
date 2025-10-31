const monthSelect = document.getElementById('monthSelect');
const tables = {
  income: document.getElementById('incomeTable'),
  investment: document.getElementById('investmentTable'),
  expense: document.getElementById('expenseTable'),
};
const empties = {
  income: document.getElementById('incomeEmpty'),
  investment: document.getElementById('investmentEmpty'),
  expense: document.getElementById('expenseEmpty'),
};

const summaryElements = {
  totalIncome: document.getElementById('totalIncome'),
  incomeCount: document.getElementById('incomeCount'),
  totalInvestments: document.getElementById('totalInvestments'),
  investmentCount: document.getElementById('investmentCount'),
  totalExpenses: document.getElementById('totalExpenses'),
  expenseCount: document.getElementById('expenseCount'),
  netSavings: document.getElementById('netSavings'),
  savingsStatus: document.getElementById('savingsStatus'),
};

const breakdownContainer = document.getElementById('breakdown');

const forms = {
  income: document.getElementById('incomeForm'),
  investment: document.getElementById('investmentForm'),
  expense: document.getElementById('expenseForm'),
};

const dataByMonth = {};

function getMonthKey(date) {
  if (!date) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}`;
}

function getActiveMonth() {
  const value = monthSelect.value || getMonthKey(new Date());
  if (!dataByMonth[value]) {
    dataByMonth[value] = { incomes: [], investments: [], expenses: [] };
  }
  return value;
}

function formatCurrency(value) {
  return Number(value).toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  });
}

function createRow(columns, onDelete) {
  const tr = document.createElement('tr');
  columns.forEach((column, index) => {
    const td = document.createElement('td');
    td.textContent = column;
    if (index === columns.length - 1) {
      td.classList.add('right');
    }
    tr.appendChild(td);
  });

  const td = document.createElement('td');
  td.classList.add('right');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon';
  button.innerHTML = '✕';
  button.title = 'Remove entry';
  button.addEventListener('click', onDelete);
  td.appendChild(button);
  tr.appendChild(td);
  return tr;
}

function updateTables() {
  const month = getActiveMonth();
  const { incomes, investments, expenses } = dataByMonth[month];

  renderTable(tables.income, empties.income, incomes, (item, index) =>
    createRow([
      item.source,
      item.date,
      formatCurrency(item.amount),
    ], () => {
      incomes.splice(index, 1);
      update();
    })
  );

  renderTable(tables.investment, empties.investment, investments, (item, index) =>
    createRow([
      item.type,
      item.date,
      formatCurrency(item.amount),
    ], () => {
      investments.splice(index, 1);
      update();
    })
  );

  renderTable(tables.expense, empties.expense, expenses, (item, index) =>
    createRow([
      item.category,
      item.description,
      item.date,
      formatCurrency(item.amount),
    ], () => {
      expenses.splice(index, 1);
      update();
    })
  );
}

function renderTable(tbody, emptyElement, items, create) {
  tbody.innerHTML = '';
  if (!items.length) {
    emptyElement.style.display = 'block';
    return;
  }
  emptyElement.style.display = 'none';
  items.forEach((item, index) => {
    const row = create(item, index);
    tbody.appendChild(row);
  });
}

function updateSummary() {
  const month = getActiveMonth();
  const { incomes, investments, expenses } = dataByMonth[month];

  const totals = {
    income: incomes.reduce((sum, entry) => sum + entry.amount, 0),
    investment: investments.reduce((sum, entry) => sum + entry.amount, 0),
    expense: expenses.reduce((sum, entry) => sum + entry.amount, 0),
  };

  summaryElements.totalIncome.textContent = formatCurrency(totals.income);
  summaryElements.incomeCount.textContent = `${incomes.length} ${
    incomes.length === 1 ? 'source' : 'sources'
  }`;

  summaryElements.totalInvestments.textContent = formatCurrency(
    totals.investment
  );
  summaryElements.investmentCount.textContent = `${investments.length} ${
    investments.length === 1 ? 'entry' : 'entries'
  }`;

  summaryElements.totalExpenses.textContent = formatCurrency(totals.expense);
  summaryElements.expenseCount.textContent = `${expenses.length} ${
    expenses.length === 1 ? 'purchase' : 'purchases'
  }`;

  const savings = totals.income - (totals.investment + totals.expense);
  summaryElements.netSavings.textContent = formatCurrency(savings);

  summaryElements.savingsStatus.textContent =
    savings > 0
      ? 'Great job! You are saving this month.'
      : savings < 0
      ? 'You are spending more than you earn.'
      : 'Break even. Consider tweaking your spending.';
}

function updateBreakdown() {
  const month = getActiveMonth();
  const { expenses } = dataByMonth[month];
  breakdownContainer.innerHTML = '';

  if (!expenses.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'Log some expenses to see a category breakdown.';
    breakdownContainer.appendChild(p);
    return;
  }

  const total = expenses.reduce((sum, entry) => sum + entry.amount, 0);
  const byCategory = expenses.reduce((acc, entry) => {
    acc[entry.category] = (acc[entry.category] || 0) + entry.amount;
    return acc;
  }, {});

  Object.entries(byCategory)
    .sort(([, a], [, b]) => b - a)
    .forEach(([category, amount], index) => {
      const percent = total ? Math.round((amount / total) * 100) : 0;
      const row = document.createElement('div');
      row.className = 'progress-row';

      const header = document.createElement('div');
      header.className = 'progress-header';
      header.innerHTML = `<span>${category}</span><span>${percent}% · ${formatCurrency(
        amount
      )}</span>`;

      const bar = document.createElement('div');
      bar.className = 'progress-bar';

      const fill = document.createElement('span');
      fill.style.width = `${percent}%`;
      fill.style.background = generateColor(index);
      bar.appendChild(fill);

      row.appendChild(header);
      row.appendChild(bar);
      breakdownContainer.appendChild(row);
    });
}

function generateColor(index) {
  const palette = [
    '#6366f1',
    '#22d3ee',
    '#f97316',
    '#a855f7',
    '#f43f5e',
    '#14b8a6',
    '#f59e0b',
    '#0ea5e9',
  ];
  return palette[index % palette.length];
}

function serializeForm(form) {
  const formData = new FormData(form);
  return Object.fromEntries(formData.entries());
}

function setupForms() {
  forms.income.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = serializeForm(forms.income);
    const month = getActiveMonth();
    dataByMonth[month].incomes.push({
      source: values.source.trim(),
      amount: Number(values.amount),
      date: values.date,
    });
    forms.income.reset();
    update();
  });

  forms.investment.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = serializeForm(forms.investment);
    const month = getActiveMonth();
    dataByMonth[month].investments.push({
      type: values.type.trim(),
      amount: Number(values.amount),
      date: values.date,
    });
    forms.investment.reset();
    update();
  });

  forms.expense.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = serializeForm(forms.expense);
    const month = getActiveMonth();
    dataByMonth[month].expenses.push({
      category: values.category,
      description: values.description.trim(),
      amount: Number(values.amount),
      date: values.date,
    });
    forms.expense.reset();
    update();
  });
}

function update() {
  updateTables();
  updateSummary();
  updateBreakdown();
}

function init() {
  const current = new Date();
  const monthValue = getMonthKey(current);
  monthSelect.value = monthValue;

  monthSelect.addEventListener('change', () => {
    getActiveMonth();
    update();
  });

  getActiveMonth();
  setupForms();
  update();
}

document.addEventListener('DOMContentLoaded', init);
