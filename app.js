"use strict";

const STORAGE_KEY = "vinnyy2";
const CATEGORIES = [
  { title: "Cofrinho", key: "colocar", icon: "◈" },
  { title: "A receber", key: "receber", icon: "↙" },
  { title: "Dívidas", key: "dividas", icon: "−" },
  { title: "Gastos", key: "gastos", icon: "◇" },
  { title: "Recuperar", key: "jogos", icon: "↗" }
];

const TABS = [
  { title: "Visão geral", icon: "⌂" },
  { title: "Mensal", key: "mensal", icon: "▦" },
  ...CATEGORIES,
  { title: "Metas", key: "metas", icon: "✧" },
  { title: "Agenda", key: "agenda", icon: "□" },
  { title: "Relatórios", key: "relatorios", icon: "▥" }
];

const DEFAULT_DATA = {
  tenho: 0,
  moedas: 0,
  colocar: [],
  receber: [],
  dividas: [],
  gastos: [],
  jogos: [],
  mensal: {
    receitas: [],
    fixas: [],
    variaveis: []
  },
  metas: [],
  agenda: [],
  banca: {
    limiteDiario: 0,
    metaLucro: 0,
    registros: []
  }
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

function mergeData(saved) {
  const base = cloneDefaults();
  if (!saved || typeof saved !== "object") return base;
  const merged = { ...base, ...saved };
  merged.mensal = { ...base.mensal, ...(saved.mensal || {}) };
  merged.banca = { ...base.banca, ...(saved.banca || {}) };
  for (const key of CATEGORIES.map((category) => category.key)) {
    if (!Array.isArray(saved[key])) merged[key] = base[key];
  }
  if (!Array.isArray(merged.metas)) merged.metas = base.metas;
  if (!Array.isArray(merged.agenda)) merged.agenda = base.agenda;
  if (!Array.isArray(merged.banca.registros)) merged.banca.registros = [];
  return merged;
}

function isValidData(value) {
  if (!value || typeof value !== "object") return false;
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
    if (saved === null) {
      localStorage.removeItem("vinnyy1");
      return cloneDefaults();
    }
    const parsed = JSON.parse(saved);
    if (isValidData(parsed)) return mergeData(parsed);
  } catch (error) {
    setStatus(`Não foi possível ler os dados salvos: ${error.message}`, true);
  }
  return cloneDefaults();
}

function setStatus(message, isError = false) {
  if (!elements.status) return;
  elements.status.textContent = message;
  elements.status.classList.toggle("status-message--error", isError);
}

function categoryTotal(key) {
  return data[key].reduce((sum, row) => {
    const amount = Math.max(Number(row[1]) || 0, 0);
    const paid = Math.max(Number(row[2]) || 0, 0);
    return sum + Math.max(amount - paid, 0);
  }, 0);
}

function monthlyTotal(section) {
  return (data.mensal[section] || []).reduce((sum, row) => sum + Math.max(Number(row[1]) || 0, 0), 0);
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
  titleGroup.append(createElement("h2", "", title));
  heading.append(titleGroup, createElement("span", "section-heading__icon", icon));
  heading.lastChild.setAttribute("aria-hidden", "true");
  panel.append(heading);
  return panel;
}

function parseMoneyInput(rawValue) {
  let value = String(rawValue).trim().replace(/R\$|\s|\u00a0/gi, "");
  if (!value) return 0;

  if (value.includes(",")) {
    value = value.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(value)) {
    value = value.replace(/\./g, "");
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

function createMoneyInput(value, label, onChange, className = "field-input") {
  const input = createElement("input", className);
  input.type = "text";
  input.inputMode = "decimal";
  input.value = value === 0 ? "0" : String(value).replace(".", ",");
  input.setAttribute("aria-label", label);
  input.setAttribute("placeholder", "0,00");

  const commit = () => {
    const parsed = parseMoneyInput(input.value);
    input.value = String(parsed).replace(".", ",");
    onChange(parsed);
  };

  input.addEventListener("change", commit);
  return input;
}

function createTextInput(value, label, onChange, className = "field-input") {
  const input = createElement("input", className);
  input.type = "text";
  input.value = value;
  input.setAttribute("aria-label", label);
  input.addEventListener("change", () => onChange(input.value));
  return input;
}

function renderOverview() {
  const panel = createPanel("Visão geral", "⌂");
  const receitas = monthlyTotal("receitas");
  const despesasFixas = monthlyTotal("fixas");
  const despesasVariaveis = monthlyTotal("variaveis");
  const despesas = despesasFixas + despesasVariaveis;
  const saldoDisponivel = Number(data.tenho) + Number(data.moedas);
  const saldoMensal = receitas - despesas;
  const saldoGuardado = categoryTotal("colocar");
  const saldoReceber = categoryTotal("receber");
  const chartGrid = createElement("div", "overview-charts");
  const cashFlow = createElement("section", "overview-chart");
  cashFlow.append(createElement("h3", "", "Fluxo do mês"));
  const cashFlowValues = [
    ["Receitas", receitas, "var(--gold)"],
    ["Despesas fixas", despesasFixas, "#829bc2"],
    ["Despesas variáveis", despesasVariaveis, "#c79191"]
  ];
  const cashFlowChart = createElement("div", "bar-chart");
  const cashFlowMax = Math.max(...cashFlowValues.map((item) => item[1]), 1);
  cashFlowValues.forEach(([label, value, color]) => {
    const row = createElement("div", "bar-row");
    const track = createElement("div", "bar-track");
    const bar = createElement("span");
    bar.style.width = `${value > 0 ? Math.max((value / cashFlowMax) * 100, 3) : 0}%`;
    bar.style.background = color;
    track.append(bar);
    row.append(
      createElement("span", "bar-row__label", label),
      track,
      createElement("strong", "bar-row__value", currency.format(value))
    );
    cashFlowChart.append(row);
  });
  cashFlow.append(cashFlowChart);
  if (cashFlowValues.every(([, value]) => value === 0)) {
    cashFlow.append(createElement("p", "muted chart-empty", "Adicione receitas e despesas para preencher o gráfico."));
  } else {
    cashFlow.append(createElement("p", "muted chart-caption", `Saldo do mês: ${currency.format(saldoMensal)}`));
  }

  const composition = createElement("section", "overview-chart");
  composition.append(createElement("h3", "", "Composição do patrimônio"));
  const assets = [
    ["Disponível", saldoDisponivel, "var(--gold)"],
    ["No cofrinho", saldoGuardado, "#829bc2"],
    ["A receber", saldoReceber, "#7fa98c"]
  ];
  const assetTotal = assets.reduce((sum, [, value]) => sum + value, 0);
  const donut = createElement("div", "asset-donut");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Composição do patrimônio: ${assets.map(([label, value]) => `${label}, ${currency.format(value)}`).join("; ")}`);
  const circumference = 2 * Math.PI * 39;
  const track = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  track.setAttribute("cx", "50");
  track.setAttribute("cy", "50");
  track.setAttribute("r", "39");
  track.setAttribute("fill", "none");
  track.setAttribute("stroke", "var(--line)");
  track.setAttribute("stroke-width", "12");
  svg.append(track);
  let offset = 0;
  assets.forEach(([, value, color]) => {
    if (assetTotal === 0 || value <= 0) return;
    const segment = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    const length = (value / assetTotal) * circumference;
    segment.setAttribute("cx", "50");
    segment.setAttribute("cy", "50");
    segment.setAttribute("r", "39");
    segment.setAttribute("fill", "none");
    segment.setAttribute("stroke", color);
    segment.setAttribute("stroke-width", "12");
    segment.setAttribute("class", "asset-segment");
    segment.setAttribute("stroke-dasharray", `0 ${circumference}`);
    segment.setAttribute("stroke-dashoffset", String(-offset));
    segment.setAttribute("transform", "rotate(-90 50 50)");
    svg.append(segment);
    requestAnimationFrame(() => {
      segment.setAttribute("stroke-dasharray", `${length} ${circumference - length}`);
    });
    offset += length;
  });
  const donutTotal = createElement("strong", "asset-donut__total", currency.format(assetTotal));
  donut.append(svg, donutTotal);
  const legend = createElement("div", "asset-legend");
  assets.forEach(([label, value, color]) => {
    const item = createElement("div", "asset-legend__item");
    const marker = createElement("span", "asset-legend__marker");
    marker.style.background = color;
    item.append(marker, createElement("span", "asset-legend__label", label), createElement("strong", "", currency.format(value)));
    legend.append(item);
  });
  composition.append(donut, legend);
  chartGrid.append(cashFlow, composition);

  const summaries = [
    ["A receber", saldoReceber],
    ["Dívidas restantes", categoryTotal("dividas")],
    ["No cofrinho", saldoGuardado],
    ["Resultado da banca", data.banca.registros.reduce((sum, row) => sum + Number(row.resultado || 0), 0)]
  ];
  const grid = createElement("div", "summary-grid");
  summaries.forEach(([label, value, highlight]) => {
    const card = createElement("div", `summary-card${highlight ? " summary-card--highlight" : ""}`);
    card.append(createElement("span", "summary-card__label", label), createElement("strong", "summary-card__value", currency.format(value)));
    grid.append(card);
  });
  const accountCard = createElement("div", "account-card");
  const accountHeading = createElement("div", "account-card__heading");
  accountHeading.append(
    createElement("span", "eyebrow", "CONTA PRINCIPAL"),
    createElement("span", "account-card__label", "Saldo disponível"),
    createElement("strong", "account-card__balance", currency.format(saldoDisponivel))
  );
  const balances = createElement("div", "balance-fields");
  balances.classList.add("account-card__fields");
  [["tenho", "Tenho"], ["moedas", "Tenho em moedas"]].forEach(([key, label]) => {
    const field = createElement("label", "field-label", label);
    field.append(createMoneyInput(data[key], label, (value) => {
      data[key] = value;
      saveData();
      render();
    }));
    balances.append(field);
  });
  accountCard.append(accountHeading, balances);
  panel.append(accountCard, grid, chartGrid);

  const upcoming = data.agenda
    .filter((item) => item.data && !item.concluido)
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, 5);
  if (upcoming.length) {
    const agenda = createElement("div", "notice-list");
    agenda.append(createElement("h3", "", "Próximos compromissos"));
    upcoming.forEach((item) => agenda.append(createElement("div", "notice-item", `${item.data.split("-").reverse().join("/")} — ${item.titulo}`)));
    panel.append(agenda);
  }
  elements.content.replaceChildren(panel);
}

function renderMonthly() {
  const panel = createPanel("Controle mensal", "▦");
  const grid = createElement("div", "monthly-grid");
  const sections = [
    ["receitas", "Receitas", "button--primary"],
    ["fixas", "Despesas fixas", "button--quiet"],
    ["variaveis", "Despesas variáveis", "button--quiet"]
  ];
  sections.forEach(([key, title, buttonStyle]) => {
    const card = createElement("section", "monthly-card");
    card.append(createElement("h3", "", title));
    data.mensal[key].forEach((row, index) => {
      const line = createElement("div", "form-row");
      line.append(
        createTextInput(row[0], `${title}: nome`, (value) => {
          data.mensal[key][index][0] = value;
          saveData();
        }),
        createMoneyInput(row[1], `${title}: valor`, (value) => {
          data.mensal[key][index][1] = value;
          saveData();
          render();
        })
      );
      card.append(line);
    });
    const add = createElement("button", `button ${buttonStyle}`, "+ Adicionar");
    add.type = "button";
    add.addEventListener("click", () => {
      data.mensal[key].push(["Novo item", 0]);
      saveData();
      render();
    });
    card.append(add);
    grid.append(card);
  });
  panel.append(grid);

  const receitas = monthlyTotal("receitas");
  const despesasFixas = monthlyTotal("fixas");
  const despesasVariaveis = monthlyTotal("variaveis");
  const despesas = despesasFixas + despesasVariaveis;
  const monthlyChart = createElement("div", "monthly-overview");
  [["Receitas", receitas, "var(--gold)"], ["Fixas", despesasFixas, "#829bc2"], ["Variáveis", despesasVariaveis, "#c79191"]].forEach(([label, value, color]) => {
    const card = createElement("div", "monthly-overview__item");
    const heading = createElement("div", "monthly-overview__heading");
    heading.append(createElement("span", "", label), createElement("strong", "", currency.format(value)));
    const track = createElement("div", "monthly-overview__track");
    const fill = createElement("span", "");
    fill.style.background = color;
    track.append(fill);
    card.append(heading, track);
    monthlyChart.append(card);
    const max = Math.max(receitas, despesasFixas, despesasVariaveis, 1);
    requestAnimationFrame(() => {
      fill.style.width = `${value > 0 ? Math.max((value / max) * 100, 5) : 0}%`;
    });
  });
  panel.append(monthlyChart);

  const balance = createElement("div", "balance-strip");
  balance.append(
    createElement("div", "", `Receitas: ${currency.format(receitas)}`),
    createElement("div", "", `Despesas: ${currency.format(despesas)}`),
    createElement("strong", "balance-strip__result", `Saldo: ${currency.format(receitas - despesas)}`)
  );
  panel.append(balance);
  elements.content.replaceChildren(panel);
}

function updateCategoryRow(key, index, field, value) {
  data[key][index][field] = value;
  saveData();
  if (field !== 0) render();
}

function renderCategory(tab) {
  const panel = createPanel(tab.title, tab.icon);
  const total = createElement("p", "category-total", currency.format(categoryTotal(tab.key)));
  panel.append(total);
  const list = createElement("div", "item-list");
  const head = createElement("div", "item-head");
  ["Item", "Valor", "Abatido", ""].forEach((label) => head.append(createElement("span", "", label)));
  list.append(head);

  data[tab.key].forEach((row, index) => {
    const item = createElement("div", "item-row");
    item.append(
      createTextInput(row[0], `Nome de ${tab.title}`, (value) => updateCategoryRow(tab.key, index, 0, value), "item-input item-input--name"),
      createMoneyInput(row[1], `Valor de ${row[0]}`, (value) => {
        const amount = Math.max(value, 0);
        row[2] = Math.min(row[2], amount);
        updateCategoryRow(tab.key, index, 1, amount);
      }, "item-input item-input--number"),
      createMoneyInput(row[2], `Abatido de ${row[0]}`, (value) => updateCategoryRow(tab.key, index, 2, Math.min(value, row[1])), "item-input item-input--number")
    );
    const remove = createElement("button", "icon-button", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Excluir ${row[0]}`);
    remove.addEventListener("click", () => {
      if (!window.confirm(`Excluir "${row[0]}"?`)) return;
      data[tab.key].splice(index, 1);
      saveData();
      render();
    });
    item.append(remove);
    list.append(item);
  });
  panel.append(list);
  const add = createElement("button", "button button--quiet add-button", "+ Novo item");
  add.type = "button";
  add.addEventListener("click", () => {
    data[tab.key].push(["Novo item", 0, 0]);
    saveData();
    render();
  });
  panel.append(add);
  elements.content.replaceChildren(panel);
}

function renderGoals() {
  const panel = createPanel("Metas financeiras", "✧");
  const grid = createElement("div", "goal-editor-grid");
  data.metas.forEach((meta, index) => {
    const card = createElement("article", "goal-editor");
    card.append(createElement("h3", "", meta.nome));
    const progress = meta.alvo > 0 ? Math.min((meta.guardado / meta.alvo) * 100, 100) : 0;
    card.append(createElement("div", "progress-label", `${currency.format(meta.guardado)} de ${currency.format(meta.alvo)} · ${progress.toFixed(0)}%`));
    const bar = createElement("div", "progress-bar");
    bar.append(createElement("span", "", ""));
    bar.firstChild.style.width = `${progress}%`;
    card.append(bar);

    const fields = createElement("div", "form-grid");
    const name = createTextInput(meta.nome, "Nome da meta", (value) => {
      meta.nome = value;
      saveData();
      render();
    });
    const target = createMoneyInput(meta.alvo, "Valor alvo", (value) => {
      meta.alvo = value;
      saveData();
      render();
    });
    const saved = createMoneyInput(meta.guardado, "Valor guardado", (value) => {
      meta.guardado = value;
      saveData();
      render();
    });
    fields.append(name, target, saved);
    card.append(fields);

    const remove = createElement("button", "button button--quiet", "Excluir meta");
    remove.type = "button";
    remove.addEventListener("click", () => {
      if (!window.confirm(`Excluir "${meta.nome}"?`)) return;
      data.metas.splice(index, 1);
      saveData();
      render();
    });
    card.append(remove);
    grid.append(card);
  });
  panel.append(grid);
  const add = createElement("button", "button button--primary add-button", "+ Nova meta");
  add.type = "button";
  add.addEventListener("click", () => {
    data.metas.push({ nome: "Nova meta", alvo: 0, guardado: 0, prazo: "" });
    saveData();
    render();
  });
  panel.append(add);
  elements.content.replaceChildren(panel);
}

function renderAgenda() {
  const panel = createPanel("Agenda financeira", "□");
  const list = createElement("div", "agenda-list");
  data.agenda.forEach((item, index) => {
    const row = createElement("div", `agenda-row${item.concluido ? " agenda-row--done" : ""}`);
    const check = createElement("input", "agenda-check");
    check.type = "checkbox";
    check.checked = item.concluido;
    check.setAttribute("aria-label", `Concluir ${item.titulo}`);
    check.addEventListener("change", () => {
      item.concluido = check.checked;
      saveData();
      render();
    });
    const title = createTextInput(item.titulo, "Título da tarefa", (value) => {
      item.titulo = value;
      saveData();
    }, "item-input agenda-title");
    const date = createElement("input", "field-input agenda-date");
    date.type = "date";
    date.value = item.data || "";
    date.setAttribute("aria-label", "Data da tarefa");
    date.addEventListener("change", () => {
      item.data = date.value;
      saveData();
      render();
    });
    const remove = createElement("button", "icon-button", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Excluir ${item.titulo}`);
    remove.addEventListener("click", () => {
      data.agenda.splice(index, 1);
      saveData();
      render();
    });
    row.append(check, title, date, remove);
    list.append(row);
  });
  panel.append(list);
  const add = createElement("button", "button button--quiet add-button", "+ Novo compromisso");
  add.type = "button";
  add.addEventListener("click", () => {
    data.agenda.push({ titulo: "Novo compromisso", data: "", concluido: false, tipo: "Financeiro" });
    saveData();
    render();
  });
  panel.append(add);
  elements.content.replaceChildren(panel);
}

function renderBank() {
  const panel = createPanel("Controle da banca", "↗");
  const settings = createElement("div", "balance-fields");
  [
    ["limiteDiario", "Limite diário de perda"],
    ["metaLucro", "Meta de lucro"]
  ].forEach(([key, label]) => {
    const field = createElement("label", "field-label", label);
    field.append(createMoneyInput(data.banca[key], label, (value) => {
      data.banca[key] = value;
      saveData();
      render();
    }));
    settings.append(field);
  });
  panel.append(settings);

  const result = data.banca.registros.reduce((sum, row) => sum + Number(row.resultado || 0), 0);
  panel.append(createElement("p", "category-total", `Resultado: ${currency.format(result)}`));
  const list = createElement("div", "bank-list");
  data.banca.registros.forEach((row, index) => {
    const card = createElement("div", "bank-row");
    card.append(
      createTextInput(row.jogo || "Jogo", "Jogo", (value) => {
        row.jogo = value;
        saveData();
      }, "item-input"),
      createMoneyInput(row.aposta || 0, "Aposta", (value) => {
        row.aposta = value;
        saveData();
        render();
      }, "item-input item-input--number"),
      createMoneyInput(row.resultado || 0, "Resultado", (value) => {
        row.resultado = value;
        saveData();
        render();
      }, "item-input item-input--number")
    );
    const remove = createElement("button", "icon-button", "×");
    remove.type = "button";
    remove.addEventListener("click", () => {
      data.banca.registros.splice(index, 1);
      saveData();
      render();
    });
    card.append(remove);
    list.append(card);
  });
  panel.append(list);
  const add = createElement("button", "button button--quiet add-button", "+ Registrar resultado");
  add.type = "button";
  add.addEventListener("click", () => {
    data.banca.registros.push({ jogo: "Novo jogo", aposta: 0, resultado: 0 });
    saveData();
    render();
  });
  panel.append(add);
  elements.content.replaceChildren(panel);
}

function renderReports() {
  const panel = createPanel("Relatórios", "▥");
  const receitas = monthlyTotal("receitas");
  const fixas = monthlyTotal("fixas");
  const variaveis = monthlyTotal("variaveis");
  const receber = categoryTotal("receber");
  const dividas = categoryTotal("dividas");
  const values = [
    ["Receitas", receitas, "var(--gold)"],
    ["Fixas", fixas, "#829bc2"],
    ["Variáveis", variaveis, "#c79191"],
    ["A receber", receber, "#7fa98c"],
    ["Dívidas", dividas, "#e1a064"]
  ];
  const chart = createElement("div", "bar-chart");
  const max = Math.max(...values.map((item) => item[1]), 1);
  values.forEach(([label, value, color]) => {
    const row = createElement("div", "bar-row");
    row.append(
      createElement("span", "bar-row__label", label),
      createElement("div", "bar-track"),
      createElement("strong", "bar-row__value", currency.format(value))
    );
    row.children[1].append(createElement("span", "", ""));
    row.children[1].firstChild.style.width = `${Math.max((value / max) * 100, value > 0 ? 3 : 0)}%`;
    row.children[1].firstChild.style.background = color;
    chart.append(row);
  });
  panel.append(chart);

  const patrimonio = Number(data.tenho) + Number(data.moedas) + categoryTotal("colocar") - categoryTotal("dividas");
  const insights = createElement("div", "summary-grid");
  [
    ["Patrimônio estimado", patrimonio],
    ["Saldo mensal", receitas - fixas - variaveis],
    ["Cobertura das metas", data.metas.reduce((sum, meta) => sum + meta.guardado, 0)],
    ["Resultado da banca", data.banca.registros.reduce((sum, row) => sum + Number(row.resultado || 0), 0)]
  ].forEach(([label, value]) => {
    const card = createElement("div", "summary-card");
    card.append(createElement("span", "summary-card__label", label), createElement("strong", "summary-card__value", currency.format(value)));
    insights.append(card);
  });
  panel.append(insights);
  const exportButton = createElement("button", "button button--quiet add-button", "Exportar relatório CSV");
  exportButton.type = "button";
  exportButton.addEventListener("click", exportReport);
  panel.append(exportButton);
  elements.content.replaceChildren(panel);
}

function exportReport() {
  const rows = [
    ["Categoria", "Valor"],
    ["Receitas", monthlyTotal("receitas")],
    ["Despesas fixas", monthlyTotal("fixas")],
    ["Despesas variáveis", monthlyTotal("variaveis")],
    ["A receber", categoryTotal("receber")],
    ["Dívidas", categoryTotal("dividas")],
    ["Banca", data.banca.registros.reduce((sum, row) => sum + Number(row.resultado || 0), 0)]
  ];
  const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "relatorio-painel-vinny.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus("Relatório exportado.");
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
  const tab = TABS[activeTab];
  elements.content.setAttribute("aria-labelledby", `tab-${activeTab}`);
  if (activeTab === 0) renderOverview();
  else if (tab.key === "mensal") renderMonthly();
  else if (tab.key === "metas") renderGoals();
  else if (tab.key === "agenda") renderAgenda();
  else if (tab.key === "relatorios") renderReports();
  else if (tab.title === "Recuperar") renderBank();
  else renderCategory(tab);
  updateTotals();
}

function saveBackup() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "backup-painel-do-vinny.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus("Backup salvo. Guarde o arquivo em local seguro.");
}

async function restoreBackup(file) {
  try {
    const parsed = JSON.parse(await file.text());
    if (!isValidData(parsed)) throw new Error("A estrutura do arquivo não corresponde a um backup válido.");
    data = mergeData(parsed);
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
  setTimeout(() => elements.entry.remove(), delay);
});

render();

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch((error) => setStatus(`Não foi possível ativar o modo offline: ${error.message}`, true));
}
