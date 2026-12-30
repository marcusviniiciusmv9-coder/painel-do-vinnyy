"use strict";

const STORAGE_KEY = "vinnyy1";
const CATEGORIES = [
  { title: "Cofrinho", key: "colocar", icon: "◈" },
  { title: "A receber", key: "receber", icon: "↙" },
  { title: "Dívidas", key: "dividas", icon: "−" },
  { title: "Gastos", key: "gastos", icon: "◇" },
  { title: "Recuperar", key: "jogos", icon: "↗" }
];
const GOALS = [
  { label: "Patrimônio", value: 100000000, unit: "10 a 20 anos", currency: true },
  { label: "Ganho por mês (de)", value: 8000000, unit: "por mês", currency: true },
  { label: "Ganho por mês (até)", value: 10000000, unit: "por mês", currency: true },
  { label: "Início da carreira", value: 2026, unit: "", currency: false },
  { label: "Recuperar (total)", value: 29500, unit: "", currency: true },
  { label: "Recuperar primeiro", value: 13600, unit: "", currency: true },
  { label: "Banca", value: 1500, unit: "", currency: true },
  { label: "Coloquei do bolso na banca", value: 200, unit: "", currency: true }
];
const TABS = [
  { title: "Visão geral", icon: "⌂" },
  ...CATEGORIES,
  { title: "Metas", icon: "✧" }
];
const DEFAULT_DATA = {
  tenho: 8,
  moedas: 0.9,
  colocar: [["A colocar", 1649.36, 0], ["A colocar", 5000, 0], ["A colocar", 98, 0]],
  receber: [
    ["Falta (pendente)", 670.74, 0],
    ["Janeiro", 852.69, 0],
    ["Fevereiro", 852.69, 0],
    ["Março", 852.69, 0],
    ["Abril", 852.69, 0],
    ["Maio", 852.69, 0],
    ["Junho", 852.69, 0],
    ["Julho", 852.69, 0],
    ["Agosto", 852.69, 0],
    ["setembro", 852.69, 0]
  ],
  dividas: [["Mercado Pago", 53.86, 0], ["Inter", 0, 0], ["Nubank", 516.86, 0], ["Picpay", 18, 0], ["Neon", 26, 0], ["Corta cabelo", 0, 0]],
  gastos: [["Vinho com amiga", 0, 0], ["Vinho com amiga", 98, 0], ["Vinho com amiga", 0, 0]],
  jogos: [["Free Fire", 8491.17, 0], ["8 Ball", 52, 0], ["eFootball", 131.7, 0]]
};

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const elements = {
  tabs: document.getElementById("tabs"),
  content: document.getElementById("content"),
  total: document.getElementById("total"),
  entryTotal: document.getElementById("entry-total"),
  entry: document.getElementById("vault-entry"),
  status: document.getElementById("status-message"),
  backupFile: document.getElementById("backup-file")
};

let data = loadData();
let activeTab = 0;

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}

function isValidData(value) {
  if (!value || typeof value !== "object" || !Array.isArray(value.colocar)) return false;
  if (!Number.isFinite(Number(value.tenho)) || !Number.isFinite(Number(value.moedas))) return false;
  return CATEGORIES.every(({ key }) =>
    Array.isArray(value[key]) &&
    value[key].every((row) =>
      Array.isArray(row) &&
      typeof row[0] === "string" &&
      Number.isFinite(Number(row[1])) &&
      Number.isFinite(Number(row[2]))
    )
  );
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return cloneDefaults();
    const parsed = JSON.parse(saved);
    if (isValidData(parsed)) return parsed;
    setStatus("Os dados salvos não estão em um formato reconhecido. Os valores iniciais estão sendo exibidos.", true);
  } catch (error) {
    setStatus(`Não foi possível ler os dados salvos: ${error.message}`, true);
  }
  return cloneDefaults();
}

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle("status-message--error", isError);
}

function categoryTotal(key) {
  return data[key].reduce((sum, row) => sum + Number(row[1]) - Number(row[2]), 0);
}

function overallTotal() {
  return Number(data.tenho) + Number(data.moedas) + categoryTotal("receber");
}

function updateTotals() {
  const total = currency.format(overallTotal());
  elements.total.textContent = total;
  elements.entryTotal.textContent = total;
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    updateTotals();
    setStatus("");
    return true;
  } catch (error) {
    setStatus(`Não foi possível salvar neste navegador: ${error.message}`, true);
    return false;
  }
}

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createPanel(title, icon) {
  const panel = createElement("section", "panel");
  const heading = createElement("div", "section-heading");
  const titleGroup = document.createElement("div");
  titleGroup.append(createElement("span", "eyebrow", "PAINEL PESSOAL"));
  const h2 = createElement("h2", "", title);
  titleGroup.append(h2);
  heading.append(titleGroup, createElement("span", "section-heading__icon", icon));
  heading.lastChild.setAttribute("aria-hidden", "true");
  panel.append(heading);
  return panel;
}

function createMoneyInput(value, label, onChange, className = "field-input") {
  const input = createElement("input", className);
  input.type = "number";
  input.step = "0.01";
  input.value = String(value);
  input.setAttribute("aria-label", label);
  input.addEventListener("change", () => {
    const parsed = Number(input.value);
    onChange(Number.isFinite(parsed) ? parsed : 0);
  });
  return input;
}

function renderOverview() {
  const panel = createPanel("Visão geral", TABS[activeTab].icon);
  const grid = createElement("div", "summary-grid");
  const summary = [
    ["Tudo que tenho", Number(data.tenho) + Number(data.moedas), true],
    ["Falta receber", categoryTotal("receber")],
    ["Falta colocar no cofrinho", categoryTotal("colocar")],
    ["Falta pagar", categoryTotal("dividas")],
    ["A repor", categoryTotal("gastos")],
    ["Falta abater (jogos)", categoryTotal("jogos")]
  ];

  summary.forEach(([label, value, highlight]) => {
    const card = createElement("div", `summary-card${highlight ? " summary-card--highlight" : ""}`);
    card.append(
      createElement("span", "summary-card__label", label),
      createElement("strong", "summary-card__value", currency.format(value))
    );
    grid.append(card);
  });
  panel.append(grid);

  const balances = createElement("div", "balance-fields");
  [["tenho", "Tenho"], ["moedas", "Tenho em moedas"]].forEach(([key, label]) => {
    const field = createElement("label", "field-label", label);
    field.append(createMoneyInput(data[key], label, (value) => {
      data[key] = value;
      saveData();
      render();
    }));
    balances.append(field);
  });
  panel.append(balances);
  elements.content.replaceChildren(panel);
}

function updateRow(key, index, field, value) {
  data[key][index][field] = value;
  saveData();
  if (field !== 0) render();
}

function renderCategory(tab) {
  const panel = createPanel(tab.title, tab.icon);
  const total = createElement("p", "category-total", currency.format(categoryTotal(tab.key)));
  total.setAttribute("aria-live", "polite");
  panel.append(total);

  const list = createElement("div", "item-list");
  list.setAttribute("role", "list");
  const head = createElement("div", "item-head");
  head.setAttribute("aria-hidden", "true");
  ["Item", "Valor", "Abatido", ""].forEach((label) => head.append(createElement("span", "", label)));
  list.append(head);

  data[tab.key].forEach((row, index) => {
    const item = createElement("div", "item-row");
    item.setAttribute("role", "listitem");

    const name = createElement("input", "item-input item-input--name");
    name.type = "text";
    name.value = row[0];
    name.setAttribute("aria-label", `Nome do item ${index + 1}`);
    name.addEventListener("change", () => updateRow(tab.key, index, 0, name.value));

    const amount = createMoneyInput(row[1], `Valor de ${row[0]}`, (value) => updateRow(tab.key, index, 1, value), "item-input item-input--number");
    const paid = createMoneyInput(row[2], `Abatido de ${row[0]}`, (value) => updateRow(tab.key, index, 2, value), "item-input item-input--number");
    const remove = createElement("button", "icon-button", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Excluir ${row[0]}`);
    remove.addEventListener("click", () => {
      if (!window.confirm(`Excluir "${row[0]}"?`)) return;
      data[tab.key].splice(index, 1);
      saveData();
      render();
    });

    item.append(name, amount, paid, remove);
    list.append(item);
  });

  panel.append(list);
  const add = createElement("button", "button button--quiet add-button", "+ Novo item");
  add.type = "button";
  add.addEventListener("click", () => {
    data[tab.key].push(["Novo item", 0, 0]);
    saveData();
    render();
    const inputs = elements.content.querySelectorAll(".item-input--name");
    inputs[inputs.length - 1].focus();
  });
  panel.append(add);
  elements.content.replaceChildren(panel);
}

function renderGoals() {
  const panel = createPanel("Metas", TABS[activeTab].icon);
  const grid = createElement("div", "goal-grid");
  GOALS.forEach((goal) => {
    const card = createElement("div", "goal-card");
    const value = goal.currency ? currency.format(goal.value) : String(goal.value);
    card.append(
      createElement("span", "goal-card__label", goal.label),
      createElement("strong", "goal-card__value", [value, goal.unit].filter(Boolean).join(" "))
    );
    grid.append(card);
  });
  panel.append(grid);
  elements.content.replaceChildren(panel);
}

function renderTabs() {
  if (elements.tabs.childElementCount === 0) {
    const fragment = document.createDocumentFragment();
    TABS.forEach((tab, index) => {
      const button = createElement("button", "tab", tab.title);
      button.type = "button";
      button.id = `tab-${index}`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", "content");
      button.addEventListener("click", () => {
        activeTab = index;
        render();
      });
      button.addEventListener("keydown", (event) => {
        let nextIndex = index;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + TABS.length) % TABS.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = TABS.length - 1;
        else return;
        event.preventDefault();
        activeTab = nextIndex;
        render();
        elements.tabs.children[nextIndex].focus();
      });
      fragment.append(button);
    });
    elements.tabs.append(fragment);
  }

  Array.from(elements.tabs.children).forEach((button, index) => {
    button.setAttribute("aria-selected", String(index === activeTab));
    button.tabIndex = index === activeTab ? 0 : -1;
  });
}

function render() {
  renderTabs();
  const selectedTab = elements.tabs.querySelector('[aria-selected="true"]');
  elements.content.setAttribute("aria-labelledby", selectedTab.id);
  if (activeTab === 0) {
    renderOverview();
  } else if (activeTab === TABS.length - 1) {
    renderGoals();
  } else {
    renderCategory(TABS[activeTab]);
  }
  updateTotals();
}

function isValidBackup(value) {
  return isValidData(value);
}

function saveBackup() {
  let url;
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "backup-painel-do-vinny.json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Backup salvo. Guarde o arquivo em local seguro.");
  } catch (error) {
    if (url) URL.revokeObjectURL(url);
    setStatus(`Não foi possível salvar o backup: ${error.message}`, true);
  }
}

async function restoreBackup(file) {
  try {
    const parsed = JSON.parse(await file.text());
    if (!isValidBackup(parsed)) {
      throw new Error("A estrutura do arquivo não corresponde a um backup válido.");
    }
    data = parsed;
    if (saveData()) {
      render();
      setStatus("Backup restaurado.");
    }
  } catch (error) {
    setStatus(`Não foi possível restaurar o backup: ${error.message}`, true);
  } finally {
    elements.backupFile.value = "";
  }
}

document.getElementById("save-backup").addEventListener("click", saveBackup);
document.getElementById("restore-backup").addEventListener("click", () => elements.backupFile.click());
elements.backupFile.addEventListener("change", () => {
  const [file] = elements.backupFile.files;
  if (file) restoreBackup(file);
});

elements.entry.addEventListener("click", () => {
  elements.entry.classList.add("is-opening");
  const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 950;
  window.setTimeout(() => elements.entry.remove(), delay);
});

render();

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch((error) => {
    setStatus(`Não foi possível ativar o modo offline: ${error.message}`, true);
  });
}
