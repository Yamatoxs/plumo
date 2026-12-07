(() => {
  "use strict";

  const STORAGE_KEY = "plumo.local.v1";
  const $ = (selector, root = document) => root.querySelector(selector);
  const app = $("#app");
  const modalRoot = $("#modal-root");
  const toastNode = $("#toast");
  const colors = ["#1f7a58", "#df9078", "#d7a944", "#718fb4", "#aa87c8", "#729d9a", "#bb766f", "#85957b"];
  const emojis = ["🥑", "🍲", "🚲", "🛒", "🎟️", "✦", "⌂", "+", "🐾", "☕", "📚", "✈️"];
  const monthNames = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const ui = { tab: "home", month: monthKey(new Date()), filters: { category: "all", type: "all", query: "" }, installPrompt: null, volatile: false };
  let toastTimer;

  function id(prefix = "id") {
    return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`;
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function localISO(date = new Date()) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }
  function monthKey(date) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`; }
  function monthDate(key) { const [year, month] = key.split("-").map(Number); return new Date(year, month - 1, 1); }
  function shiftMonth(key, amount) { const date = monthDate(key); date.setMonth(date.getMonth() + amount); return monthKey(date); }
  function daysInMonth(key) { const d = monthDate(key); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }
  function monthLabel(key) { const d = monthDate(key); return `${monthNames[d.getMonth()]} ${d.getFullYear()}`; }
  function shortMonthLabel(key) { const d = monthDate(key); return d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""); }
  function dateLabel(iso) { const [year, month, day] = iso.split("-").map(Number); return new Date(year, month - 1, day).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", ""); }
  function money(value) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0); }
  function escapeHTML(value = "") { return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }
  function parseMoney(value) {
    let text = String(value ?? "").trim().replace(/[^\d,.-]/g, "");
    if (!text) return NaN;
    if (text.includes(",")) text = text.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, "");
    const parsed = Number(text);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : NaN;
  }
  function category(idValue) { return state.categories.find((item) => item.id === idValue) || state.categories[0]; }
  function dateFromOffset(daysBack) { const d = new Date(); d.setDate(d.getDate() - Math.min(daysBack, Math.max(0, d.getDate() - 1))); return localISO(d); }
  function sampleTransaction(categoryId, title, amount, daysBack, fixed = false, recurringId = null) {
    return { id: id("tx"), categoryId, title, amount, date: dateFromOffset(daysBack), fixed, recurringId, demo: true, createdAt: Date.now() - daysBack * 86400000 };
  }
  function previousMonthDate(day) { const d = new Date(); d.setMonth(d.getMonth() - 1, 1); d.setDate(Math.min(day, daysInMonth(monthKey(d)))); return localISO(d); }
  function baseState() {
    const cats = [
      ["food", "Alimentação", "🥑", colors[0], 800], ["delivery", "Delivery", "🍲", colors[1], 320],
      ["transport", "Transporte", "🚲", colors[3], 400], ["market", "Mercado", "🛒", colors[2], 900],
      ["leisure", "Lazer", "🎟️", colors[4], 450], ["subs", "Assinaturas", "✦", colors[5], 180],
      ["home", "Moradia", "⌂", colors[6], 1800], ["health", "Saúde", "+", colors[7], 300]
    ].map(([idValue, name, icon, color, budget]) => ({ id: `cat-${idValue}`, name, icon, color, budget, demo: true }));
    const recurrences = [
      { id: "rec-rent", name: "Aluguel", amount: 1850, categoryId: "cat-home", dueDay: 5, automatic: true, active: true, demo: true },
      { id: "rec-internet", name: "Internet", amount: 129.9, categoryId: "cat-home", dueDay: 10, automatic: true, active: true, demo: true },
      { id: "rec-music", name: "Plano de música", amount: 34.9, categoryId: "cat-subs", dueDay: 15, automatic: false, active: true, demo: true }
    ];
    const transactions = [
      sampleTransaction("cat-home", "Aluguel", 1850, 2, true, "rec-rent"),
      sampleTransaction("cat-market", "Compras da semana", 500, 4), sampleTransaction("cat-market", "Feira do bairro", 372, 1),
      sampleTransaction("cat-delivery", "Jantar em casa", 149, 5), sampleTransaction("cat-delivery", "Almoço", 159, 2), sampleTransaction("cat-delivery", "Café", 112, 0),
      sampleTransaction("cat-food", "Restaurante", 280, 3), sampleTransaction("cat-food", "Padaria", 208, 0),
      sampleTransaction("cat-transport", "Aplicativo de corrida", 95, 6), sampleTransaction("cat-transport", "Metrô", 120, 2),
      sampleTransaction("cat-leisure", "Cinema", 160, 3), sampleTransaction("cat-leisure", "Livraria", 88, 0),
      sampleTransaction("cat-subs", "Plano de música", 34.9, 4, true), sampleTransaction("cat-subs", "Armazenamento", 74.9, 1, true),
      sampleTransaction("cat-health", "Farmácia", 75, 2)
    ];
    const lastMonth = [
      ["cat-home", "Aluguel", 1850, 5], ["cat-food", "Restaurante", 310, 8], ["cat-delivery", "Delivery", 275, 12],
      ["cat-market", "Mercado", 792, 16], ["cat-transport", "Transporte", 248, 21], ["cat-leisure", "Cinema", 112, 24], ["cat-subs", "Assinaturas", 109.8, 26]
    ].map(([categoryId, title, amount, day], index) => ({ id: `demo-prev-${index}`, categoryId, title, amount, date: previousMonthDate(day), fixed: categoryId === "cat-home" || categoryId === "cat-subs", recurringId: null, demo: true, createdAt: Date.now() - (30 + day) * 86400000 }));
    return { version: 1, monthlyLimit: 6500, categories: cats, recurring: recurrences, transactions: [...transactions, ...lastMonth] };
  }
  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number); const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }
  function validateState(raw) {
    if (!raw || !Array.isArray(raw.categories) || !Array.isArray(raw.transactions) || !Array.isArray(raw.recurring)) throw new Error("Esse arquivo não parece um backup do Plumo.");
    const categories = raw.categories.map((c) => {
      if (!c || typeof c.name !== "string" || !c.name.trim() || !Number.isFinite(Number(c.budget)) || Number(c.budget) < 0) throw new Error("Confira os nomes e limites das categorias no arquivo.");
      return { id: String(c.id || id("cat")), name: c.name.trim().slice(0, 40), icon: emojis.includes(c.icon) ? c.icon : "✦", color: colors.includes(c.color) ? c.color : colors[0], budget: Number(c.budget), demo: Boolean(c.demo) };
    });
    if (!categories.length || new Set(categories.map((c) => c.id)).size !== categories.length) throw new Error("O backup precisa ter categorias únicas.");
    const categoryIds = new Set(categories.map((c) => c.id));
    const transactions = raw.transactions.map((tx) => {
      if (!tx || !Number.isFinite(Number(tx.amount)) || Number(tx.amount) <= 0 || !validDate(tx.date) || !categoryIds.has(tx.categoryId)) throw new Error("Há um lançamento inválido ou sem categoria no arquivo.");
      return { id: String(tx.id || id("tx")), categoryId: tx.categoryId, title: String(tx.title || "Gasto").slice(0, 80), amount: Number(tx.amount), date: tx.date, fixed: Boolean(tx.fixed), recurringId: tx.recurringId ? String(tx.recurringId) : null, demo: Boolean(tx.demo), createdAt: Number(tx.createdAt) || Date.now() };
    });
    const recurring = raw.recurring.map((r) => {
      if (!r || typeof r.name !== "string" || !Number.isFinite(Number(r.amount)) || Number(r.amount) <= 0 || !categoryIds.has(r.categoryId) || !Number.isInteger(Number(r.dueDay)) || Number(r.dueDay) < 1 || Number(r.dueDay) > 31) throw new Error("Há uma despesa recorrente inválida no arquivo.");
      return { id: String(r.id || id("rec")), name: r.name.slice(0, 60), amount: Number(r.amount), categoryId: r.categoryId, dueDay: Number(r.dueDay), automatic: Boolean(r.automatic), active: r.active !== false, demo: Boolean(r.demo) };
    });
    const monthlyLimit = Number(raw.monthlyLimit);
    if (!Number.isFinite(monthlyLimit) || monthlyLimit < 0) throw new Error("O limite mensal do arquivo é inválido.");
    return { version: 1, monthlyLimit, categories, transactions, recurring };
  }
  function loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return validateState(JSON.parse(stored));
    } catch (error) { console.warn("Não foi possível ler os dados locais do Plumo.", error); }
    const fresh = baseState();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch { ui.volatile = true; }
    return fresh;
  }
  let state = loadState();
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); ui.volatile = false; return true; }
    catch { ui.volatile = true; toast("O navegador não conseguiu guardar os dados neste dispositivo."); return false; }
  }
  function runAutomaticRecurring() {
    const today = new Date(); const currentMonth = monthKey(today); let changed = false;
    state.recurring.filter((r) => r.active && r.automatic && r.dueDay <= today.getDate()).forEach((r) => {
      const alreadyLaunched = state.transactions.some((tx) => tx.recurringId === r.id && tx.date.slice(0, 7) === currentMonth);
      if (alreadyLaunched) return;
      const dueDay = Math.min(r.dueDay, daysInMonth(currentMonth));
      state.transactions.push({ id: id("tx"), categoryId: r.categoryId, title: r.name, amount: r.amount, date: `${currentMonth}-${pad(dueDay)}`, fixed: true, recurringId: r.id, demo: Boolean(r.demo), createdAt: Date.now() });
      changed = true;
    });
    if (changed) persist();
  }
  runAutomaticRecurring();

  function icon(name, size = 18) {
    const paths = {
      home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-6h-4v6H4a1 1 0 0 1-1-1z"/><path d="M9 21v-6h6v6"/>',
      chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/><path d="M17 6h4v4"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8Z"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
      edit: '<path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
      trash: '<path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/>',
      search: '<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4.5 4.5"/>',
      download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3"/>',
      upload: '<path d="M12 15V3m0 0L8 7m4-4 4 4M5 17v3h14v-3"/>',
      close: '<path d="m6 6 12 12M18 6 6 18"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      file: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7M8 15h8m-8 3h8"/>',
      arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.chart}</svg>`;
  }
  function toast(message) {
    toastNode.textContent = message; toastNode.classList.add("show"); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastNode.classList.remove("show"), 2500);
  }
  function txForMonth(key) { return state.transactions.filter((tx) => tx.date.slice(0, 7) === key).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt); }
  function categoryTotals(key) {
    const totals = Object.fromEntries(state.categories.map((c) => [c.id, 0]));
    txForMonth(key).forEach((tx) => { totals[tx.categoryId] = (totals[tx.categoryId] || 0) + tx.amount; });
    return totals;
  }
  function totalForMonth(key) { return txForMonth(key).reduce((sum, tx) => sum + tx.amount, 0); }
  function pctStatus(percent) { return percent > 100 ? "over" : percent >= 80 ? "warn" : "good"; }
  function statusLabel(percent) { return percent > 100 ? "Acima do limite" : percent >= 80 ? "Perto do limite" : "Dentro do limite"; }
  function categoryBadge(cat, small = false) {
    const safe = cat || { name: "Categoria", icon: "✦", color: colors[0] };
    return `<span class="category-badge${small ? " small" : ""}" style="--icon-bg:${safe.color}20;--icon-color:${safe.color}" aria-hidden="true">${escapeHTML(safe.icon)}</span>`;
  }
  function topline() {
    return `<header class="topline"><a class="brand" href="#" aria-label="Plumo, início" data-action="tab" data-tab="home"><img class="brand-mark" src="./icon.svg" alt=""/><span>plumo</span></a><span class="offline-pill">${ui.volatile ? "Só nesta sessão" : "Seus dados no dispositivo"}</span></header>`;
  }
  function monthSwitch() {
    return `<div class="month-switch"><button class="icon-button" data-action="month" data-offset="-1" aria-label="Mês anterior">${icon("left", 16)}</button><strong>${escapeHTML(monthLabel(ui.month))}</strong><button class="icon-button" data-action="month" data-offset="1" aria-label="Próximo mês">${icon("right", 16)}</button></div>`;
  }
  function sectionHeading(title, sub = "", action = "") {
    return `<div class="section-heading"><div><h2>${escapeHTML(title)}</h2>${sub ? `<p>${escapeHTML(sub)}</p>` : ""}</div>${action}</div>`;
  }
  function transactionRow(tx, canEdit = false) {
    const cat = category(tx.categoryId); const fixed = tx.fixed ? `<span class="fixed-tag">Fixo</span>` : "";
    return `<div class="transaction-row">${categoryBadge(cat)}<div class="transaction-copy"><span class="transaction-name">${escapeHTML(tx.title || cat.name)}</span><span class="transaction-meta">${escapeHTML(dateLabel(tx.date))}${fixed}</span></div><span class="transaction-amount">${money(tx.amount)}</span>${canEdit ? `<button class="row-edit" data-action="edit-transaction" data-id="${escapeHTML(tx.id)}" aria-label="Editar ${escapeHTML(tx.title || cat.name)}">${icon("edit", 15)}</button>` : ""}</div>`;
  }
  function renderHome() {
    const spent = totalForMonth(ui.month); const remaining = state.monthlyLimit - spent; const totals = categoryTotals(ui.month);
    const now = new Date(); const todayMonth = monthKey(now); const remainingDays = ui.month === todayMonth ? Math.max(1, daysInMonth(ui.month) - now.getDate() + 1) : ui.month < todayMonth ? 1 : daysInMonth(ui.month);
    const alerts = state.categories.map((c) => {
      const value = totals[c.id] || 0;
      return { category: c, spent: value, pct: c.budget > 0 ? value / c.budget * 100 : value > 0 ? Infinity : 0 };
    }).filter((x) => x.pct >= 80).sort((a, b) => b.pct - a.pct);
    const latest = txForMonth(ui.month).slice(0, 5);
    const dailyNote = ui.month === todayMonth
      ? `Ritmo de hoje: até <strong>${money(Math.max(0, remaining) / remainingDays)}</strong> por dia disponível`
      : `${ui.month < todayMonth ? "Fechamento" : "Planejamento"} do mês: <strong>${money(remaining)}</strong> disponível`;
    return `${monthSwitch()}<article class="hero-card"><p class="eyebrow">Gastos do mês</p><p class="hero-amount">${money(spent)}</p><div class="hero-sub">de <strong>${money(state.monthlyLimit)}</strong> planejados</div><div class="hero-divider"></div><div class="hero-stats"><div><span class="hero-stat-label">Ainda disponível</span><strong class="hero-stat-value" style="color:${remaining < 0 ? "#ffb3a9" : "#fff"}">${money(remaining)}</strong></div><div><span class="hero-stat-label">Orçamento usado</span><strong class="hero-stat-value">${state.monthlyLimit ? Math.round(spent / state.monthlyLimit * 100) : spent ? "∞" : 0}%</strong></div></div><p class="daily-note">${dailyNote}</p></article>
      ${sectionHeading("De olho no limite", "Categorias a partir de 80% do orçamento")}
      <div class="alert-list">${alerts.length ? alerts.slice(0, 4).map(({ category: cat, spent: value, pct }) => {
        const status = pctStatus(pct); const percent = Number.isFinite(pct) ? `${Math.round(pct)}%` : "Sem limite";
        return `<article class="alert-card card">${categoryBadge(cat)}<div><span class="alert-name">${escapeHTML(cat.name)}</span><span class="alert-meta">${escapeHTML(statusLabel(pct))} · ${money(cat.budget)}</span></div><div class="alert-right"><span class="alert-pct status-${status}">${percent}</span><span class="alert-spent">${money(value)}</span></div><div class="progress-track"><div class="progress-fill ${status}" style="width:${Math.min(100, pct)}%"></div></div></article>`;
      }).join("") : `<div class="card neutral-note">Tudo equilibrado por aqui. Nenhuma categoria chegou a 80% do limite.</div>`}</div>
      ${sectionHeading("Últimos lançamentos", "Os gastos mais recentes", `<button class="text-button" data-action="tab" data-tab="analysis">Ver histórico ${icon("arrow", 13)}</button>`)}
      <div class="card transaction-list">${latest.length ? latest.map((tx) => transactionRow(tx)).join("") : `<div class="empty-state"><strong>Nenhum gasto neste mês</strong><span>Toque no botão + para registrar seu primeiro lançamento.</span></div>`}</div>`;
  }
  function donutStyle(totals) {
    const entries = state.categories.map((c) => ({ c, value: totals[c.id] || 0 })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
    const total = entries.reduce((sum, item) => sum + item.value, 0);
    if (!total) return { entries, total, style: "background:#e8ede8" };
    let cursor = 0;
    const stops = entries.map(({ c, value }) => { const start = cursor; cursor += value / total * 100; return `${c.color} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`; });
    return { entries, total, style: `background:conic-gradient(${stops.join(",")})` };
  }
  function renderAnalysis() {
    const totals = categoryTotals(ui.month); const donut = donutStyle(totals); const previousKey = shiftMonth(ui.month, -1); const previous = categoryTotals(previousKey);
    const allCategories = state.categories.map((c) => ({ c, value: totals[c.id] || 0 })).sort((a, b) => b.value - a.value);
    const now = new Date(); const currentMonth = monthKey(now); const elapsed = ui.month < currentMonth ? 100 : ui.month > currentMonth ? 0 : Math.round(now.getDate() / daysInMonth(ui.month) * 100);
    const spentPct = state.monthlyLimit ? Math.round(totalForMonth(ui.month) / state.monthlyLimit * 100) : (totalForMonth(ui.month) ? 100 : 0);
    const rhythm = ui.month === currentMonth ? (spentPct > elapsed + 8 ? "Os gastos estão avançando mais rápido que os dias do mês." : "Seu ritmo de gastos está acompanhando o calendário.") : ui.month < currentMonth ? "Veja como o mês terminou em relação ao orçamento." : "Este mês ainda não começou.";
    const filtered = txForMonth(ui.month).filter((tx) => {
      const search = ui.filters.query.trim().toLocaleLowerCase("pt-BR");
      const matchesSearch = !search || `${tx.title} ${category(tx.categoryId).name}`.toLocaleLowerCase("pt-BR").includes(search);
      return matchesSearch && (ui.filters.category === "all" || tx.categoryId === ui.filters.category) && (ui.filters.type === "all" || (ui.filters.type === "fixed" ? tx.fixed : !tx.fixed));
    });
    return `${monthSwitch()}<div class="analysis-intro"><div><h1>Seu raio-x</h1><p>Um pouco mais de clareza para o seu mês.</p></div></div>
      ${sectionHeading("Para onde foi", `${money(donut.total)} em ${donut.entries.length} categorias`)}
      <article class="card donut-layout"><div class="donut" style="${donut.style}"><div class="donut-hole"><strong>${money(donut.total)}</strong><span>total do mês</span></div></div><div class="legend">${donut.entries.length ? donut.entries.slice(0, 5).map(({ c, value }) => `<div class="legend-item"><i class="legend-dot" style="background:${c.color}"></i><span class="legend-name">${escapeHTML(c.name)}</span><strong class="legend-value">${Math.round(value / donut.total * 100)}%</strong></div>`).join("") : `<span class="legend-name">Sem gastos por enquanto</span>`}</div></article>
      ${sectionHeading("Ritmo do mês", "Dias decorridos x orçamento consumido")}
      <article class="card analysis-card"><div class="rhythm-header"><strong>${spentPct > elapsed + 8 && ui.month === currentMonth ? "Atenção ao ritmo" : "Seu mês em perspectiva"}</strong><span>${spentPct}% do orçamento</span></div><div class="rhythm-bars"><div class="rhythm-row"><span>Mês decorrido</span><div class="rhythm-track"><i style="width:${elapsed}%"></i></div><b>${elapsed}%</b></div><div class="rhythm-row"><span>Já utilizado</span><div class="rhythm-track spent"><i style="width:${Math.min(100, spentPct)}%"></i></div><b>${spentPct}%</b></div></div><p class="rhythm-caption">${escapeHTML(rhythm)}</p></article>
      ${sectionHeading("Mês contra mês", `Gastos por categoria · ${escapeHTML(shortMonthLabel(previousKey))} vs. ${escapeHTML(shortMonthLabel(ui.month))}`)}
      <article class="card analysis-card compare-list">${allCategories.map(({ c, value }) => {
        const old = previous[c.id] || 0; const delta = old ? Math.round((value - old) / old * 100) : value ? null : 0;
        const deltaText = delta === null ? "novo" : delta === 0 ? "igual" : `${delta > 0 ? "+" : ""}${delta}%`;
        return `<div class="compare-row"><div class="compare-left">${categoryBadge(c)}<div class="setting-copy"><strong>${escapeHTML(c.name)}</strong><span>${money(value)} neste mês</span></div></div><div class="compare-values"><strong>${money(old)} <span class="delta ${delta > 0 ? "up" : "down"}">${escapeHTML(deltaText)}</span></strong><small>mês anterior</small></div></div>`;
      }).join("")}</article>
      ${sectionHeading("Histórico completo", `${filtered.length} ${filtered.length === 1 ? "lançamento" : "lançamentos"}`)}
      <form class="filters" id="history-filters"><div class="search-row"><label class="sr-only" for="history-search">Buscar lançamento</label><input class="input" id="history-search" name="query" value="${escapeHTML(ui.filters.query)}" placeholder="Buscar lançamento"/><button class="button secondary" type="submit">Buscar</button></div><label class="sr-only" for="filter-category">Filtrar categoria</label><select class="select" id="filter-category" name="category"><option value="all">Todas as categorias</option>${state.categories.map((c) => `<option value="${escapeHTML(c.id)}" ${ui.filters.category === c.id ? "selected" : ""}>${escapeHTML(c.name)}</option>`).join("")}</select><label class="sr-only" for="filter-type">Filtrar tipo</label><select class="select" id="filter-type" name="type"><option value="all" ${ui.filters.type === "all" ? "selected" : ""}>Todos os tipos</option><option value="fixed" ${ui.filters.type === "fixed" ? "selected" : ""}>Gastos fixos</option><option value="variable" ${ui.filters.type === "variable" ? "selected" : ""}>Gastos variáveis</option></select></form>
      <p class="history-count">${filtered.length} ${filtered.length === 1 ? "resultado" : "resultados"}</p><div class="card history-list">${filtered.length ? filtered.map((tx) => transactionRow(tx, true)).join("") : `<div class="empty-state"><strong>Nenhum lançamento encontrado</strong><span>Ajuste a busca ou os filtros para ver outros gastos.</span></div>`}</div>`;
  }
  function renderCategorySettings() {
    return state.categories.map((c) => `<div class="category-setting">${categoryBadge(c)}<div class="setting-copy"><strong>${escapeHTML(c.name)}</strong><span>Limite ${money(c.budget)} / mês</span></div><button class="small-action" data-action="edit-category" data-id="${escapeHTML(c.id)}" aria-label="Editar ${escapeHTML(c.name)}">${icon("edit", 15)}</button><button class="small-action" data-action="delete-category" data-id="${escapeHTML(c.id)}" aria-label="Excluir ${escapeHTML(c.name)}">${icon("trash", 15)}</button></div>`).join("");
  }
  function renderRecurringSettings() {
    return state.recurring.map((r) => {
      const cat = category(r.categoryId); const launched = state.transactions.some((tx) => tx.recurringId === r.id && tx.date.slice(0, 7) === ui.month);
      return `<div class="recurring-setting">${categoryBadge(cat)}<div class="setting-copy"><strong>${escapeHTML(r.name)}</strong><span class="recurring-detail">${escapeHTML(cat.name)} · todo dia ${r.dueDay} · ${money(r.amount)}</span>${r.automatic ? `<span class="auto-tag">Automático</span>` : ""}</div><div class="recurring-actions">${launched ? `<span class="recurring-status">Lançado</span>` : `<button class="button secondary" data-action="launch-recurring" data-id="${escapeHTML(r.id)}">Lançar no mês</button>`}<div><button class="small-action" data-action="edit-recurring" data-id="${escapeHTML(r.id)}" aria-label="Editar ${escapeHTML(r.name)}">${icon("edit", 15)}</button><button class="small-action" data-action="delete-recurring" data-id="${escapeHTML(r.id)}" aria-label="Excluir ${escapeHTML(r.name)}">${icon("trash", 15)}</button></div></div></div>`;
    }).join("");
  }
  function renderSettings() {
    return `<div class="settings-title"><h1>Ajustes</h1><p>Deixe seu orçamento com a sua cara.</p></div>
      <article class="card settings-card"><div class="settings-card-head"><div><h2>Limite geral</h2><p>Seu teto de gastos para o mês.</p></div></div><form class="limit-form" id="limit-form"><div class="field"><label for="monthly-limit">Orçamento mensal</label><input class="input" id="monthly-limit" name="limit" inputmode="decimal" value="${escapeHTML(state.monthlyLimit.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}"/></div><button class="button" type="submit">Salvar</button></form></article>
      <article class="card settings-card"><div class="settings-card-head"><div><h2>Categorias e limites</h2><p>Veja e ajuste cada parte do seu orçamento.</p></div><button class="icon-button" data-action="add-category" aria-label="Nova categoria">${icon("plus", 16)}</button></div><div class="category-settings-list">${renderCategorySettings()}</div></article>
      <article class="card settings-card"><div class="settings-card-head"><div><h2>Gastos recorrentes</h2><p>Lance contas fixas uma vez ou automaticamente.</p></div><button class="icon-button" data-action="add-recurring" aria-label="Nova despesa recorrente">${icon("plus", 16)}</button></div><div class="recurring-list">${state.recurring.length ? renderRecurringSettings() : `<div class="neutral-note">Nenhum gasto recorrente cadastrado.</div>`}</div></article>
      <article class="card settings-card"><div class="settings-card-head"><div><h2>Backup dos seus dados</h2><p>Seus dados ficam só neste dispositivo.</p></div></div><div class="backup-actions"><button class="button secondary" data-action="export-json">${icon("download", 15)} Exportar JSON</button><button class="button secondary" data-action="export-csv">${icon("file", 15)} Exportar CSV</button><button class="button ghost" data-action="import-json">${icon("upload", 15)} Importar JSON</button><button class="button ghost" data-action="install">Instalar Plumo</button><input class="sr-only" id="import-file" type="file" accept="application/json,.json"/></div><p class="backup-note">O backup JSON inclui categorias, limites, lançamentos e despesas recorrentes. Você pode restaurá-lo em outro navegador.</p></article>
      <div class="settings-foot"><span>Plumo · funciona offline</span><button class="danger-link" data-action="clear-demo">Limpar dados de exemplo</button></div>`;
  }
  function bottomNav() {
    return `<nav class="bottom-nav" aria-label="Navegação principal"><div class="nav-grid"><button class="nav-item ${ui.tab === "home" ? "active" : ""}" data-action="tab" data-tab="home" aria-current="${ui.tab === "home" ? "page" : "false"}">${icon("home", 19)}<span>Início</span></button><button class="nav-item ${ui.tab === "analysis" ? "active" : ""}" data-action="tab" data-tab="analysis" aria-current="${ui.tab === "analysis" ? "page" : "false"}">${icon("chart", 19)}<span>Análises</span></button><button class="nav-add" data-action="new-expense" aria-label="Adicionar gasto">${icon("plus", 21)}</button><button class="nav-item ${ui.tab === "settings" ? "active" : ""}" data-action="tab" data-tab="settings" aria-current="${ui.tab === "settings" ? "page" : "false"}">${icon("settings", 19)}<span>Ajustes</span></button></div></nav>`;
  }
  function render() {
    const content = ui.tab === "home" ? renderHome() : ui.tab === "analysis" ? renderAnalysis() : renderSettings();
    app.innerHTML = `<div class="app-frame"><main class="screen">${topline()}${content}</main>${bottomNav()}</div>`;
  }

  function modalShell(title, subtitle, body) {
    modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-grab" aria-hidden="true"></div><header class="modal-head"><div><h2 id="modal-title">${escapeHTML(title)}</h2><p>${escapeHTML(subtitle)}</p></div><button class="close-button" data-action="close-modal" aria-label="Fechar">${icon("close", 15)}</button></header>${body}</section></div>`;
  }
  function openExpenseModal(transactionId = "") {
    const tx = transactionId ? state.transactions.find((item) => item.id === transactionId) : null;
    const selected = tx?.categoryId || state.categories[0]?.id || "";
    const amount = tx ? tx.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "";
    const today = localISO();
    modalShell(tx ? "Editar lançamento" : "Novo gasto", tx ? "Ajuste os detalhes do seu gasto." : "Registre em poucos toques.", `<form id="expense-form" class="form-grid" novalidate><input type="hidden" name="id" value="${escapeHTML(tx?.id || "")}"/><input type="hidden" name="categoryId" value="${escapeHTML(selected)}"/><div class="field"><label for="expense-amount">Qual foi o valor?</label><div class="amount-field"><span class="currency-prefix">R$</span><input class="input" id="expense-amount" name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${escapeHTML(amount)}" required/></div></div><div class="field"><span class="field-label">Escolha uma categoria</span><div class="category-picks">${state.categories.map((c) => `<button class="category-pick ${c.id === selected ? "selected" : ""}" type="button" data-action="choose-expense-category" data-id="${escapeHTML(c.id)}">${categoryBadge(c)}<span>${escapeHTML(c.name)}</span></button>`).join("")}</div></div><div class="field"><label for="expense-title">Onde ou com o quê? <span style="font-weight:400;color:var(--muted)">· opcional</span></label><input class="input" id="expense-title" name="title" maxlength="80" placeholder="Ex.: café depois do almoço" value="${escapeHTML(tx?.title || "")}"/></div><div class="split-fields"><div class="field"><label for="expense-date">Data</label><input class="input" id="expense-date" name="date" type="date" value="${escapeHTML(tx?.date || today)}" required/></div><label class="toggle-row" for="expense-fixed"><span><strong>Gasto fixo</strong><span>Conta recorrente</span></span><input id="expense-fixed" name="fixed" type="checkbox" ${tx?.fixed ? "checked" : ""}/></label></div><div class="modal-error" id="expense-error" role="alert"></div><div class="form-actions"><button class="button secondary" type="button" data-action="close-modal">Cancelar</button><button class="button" type="submit">${tx ? "Salvar alterações" : "Salvar gasto"}</button></div>${tx ? `<button class="button danger" type="button" data-action="delete-transaction" data-id="${escapeHTML(tx.id)}">${icon("trash", 14)} Excluir lançamento</button>` : ""}</form>`);
    requestAnimationFrame(() => $("#expense-amount")?.focus());
  }
  function openCategoryModal(categoryId = "") {
    const cat = categoryId ? state.categories.find((item) => item.id === categoryId) : null;
    const selectedColor = cat?.color || colors[0]; const selectedEmoji = cat?.icon || emojis[0];
    modalShell(cat ? "Editar categoria" : "Nova categoria", "Organize seus gastos e defina um limite mensal.", `<form id="category-form" class="form-grid" novalidate><input type="hidden" name="id" value="${escapeHTML(cat?.id || "")}"/><input type="hidden" name="color" value="${escapeHTML(selectedColor)}"/><input type="hidden" name="icon" value="${escapeHTML(selectedEmoji)}"/><div class="field"><label for="category-name">Nome</label><input class="input" id="category-name" name="name" maxlength="40" placeholder="Ex.: Pets" value="${escapeHTML(cat?.name || "")}" required/></div><div class="field"><span class="field-label">Ícone</span><div class="emoji-row">${emojis.map((emoji) => `<button class="emoji-choice ${emoji === selectedEmoji ? "selected" : ""}" type="button" data-action="choose-category-emoji" data-value="${escapeHTML(emoji)}">${escapeHTML(emoji)}</button>`).join("")}</div></div><div class="field"><span class="field-label">Cor</span><div class="palette-row">${colors.map((color) => `<button class="color-choice ${color === selectedColor ? "selected" : ""}" type="button" style="background:${color}" data-action="choose-category-color" data-value="${color}" aria-label="Selecionar cor"></button>`).join("")}</div></div><div class="field"><label for="category-budget">Limite mensal</label><input class="input" id="category-budget" name="budget" inputmode="decimal" placeholder="0,00" value="${cat ? escapeHTML(cat.budget.toLocaleString("pt-BR", { minimumFractionDigits: 2 })) : ""}" required/></div><div class="modal-error" id="category-error" role="alert"></div><div class="form-actions"><button class="button secondary" type="button" data-action="close-modal">Cancelar</button><button class="button" type="submit">${cat ? "Salvar categoria" : "Criar categoria"}</button></div></form>`);
    requestAnimationFrame(() => $("#category-name")?.focus());
  }
  function openRecurringModal(recurringId = "") {
    const recurring = recurringId ? state.recurring.find((item) => item.id === recurringId) : null;
    const selected = recurring?.categoryId || state.categories[0]?.id || "";
    const amount = recurring ? recurring.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "";
    modalShell(recurring ? "Editar gasto recorrente" : "Novo gasto recorrente", "Aluguel, internet, assinaturas e outros fixos.", `<form id="recurring-form" class="form-grid" novalidate><input type="hidden" name="id" value="${escapeHTML(recurring?.id || "")}"/><div class="field"><label for="recurring-name">Nome</label><input class="input" id="recurring-name" name="name" maxlength="60" placeholder="Ex.: Internet" value="${escapeHTML(recurring?.name || "")}" required/></div><div class="split-fields"><div class="field"><label for="recurring-amount">Valor</label><input class="input" id="recurring-amount" name="amount" inputmode="decimal" placeholder="0,00" value="${escapeHTML(amount)}" required/></div><div class="field"><label for="recurring-day">Vencimento</label><input class="input" id="recurring-day" name="dueDay" type="number" min="1" max="31" value="${escapeHTML(recurring?.dueDay || 10)}" required/></div></div><div class="field"><label for="recurring-category">Categoria</label><select class="select" id="recurring-category" name="categoryId">${state.categories.map((c) => `<option value="${escapeHTML(c.id)}" ${c.id === selected ? "selected" : ""}>${escapeHTML(c.name)}</option>`).join("")}</select></div><label class="toggle-row" for="recurring-auto"><span><strong>Lançar automaticamente</strong><span>Ao abrir o app após o vencimento</span></span><input id="recurring-auto" name="automatic" type="checkbox" ${recurring?.automatic ? "checked" : ""}/></label><div class="modal-error" id="recurring-error" role="alert"></div><div class="form-actions"><button class="button secondary" type="button" data-action="close-modal">Cancelar</button><button class="button" type="submit">${recurring ? "Salvar alterações" : "Criar recorrência"}</button></div></form>`);
    requestAnimationFrame(() => $("#recurring-name")?.focus());
  }
  function closeModal() { modalRoot.innerHTML = ""; }
  function showFormError(idValue, message) { const node = $(`#${idValue}`); if (!node) return; node.textContent = message; node.classList.add("show"); }
  function saveExpense(form) {
    const data = new FormData(form); const amount = parseMoney(data.get("amount")); const categoryId = String(data.get("categoryId") || ""); const date = String(data.get("date") || "");
    if (!Number.isFinite(amount) || amount <= 0) return showFormError("expense-error", "Digite um valor maior que zero.");
    if (!state.categories.some((c) => c.id === categoryId)) return showFormError("expense-error", "Escolha uma categoria válida.");
    if (!validDate(date)) return showFormError("expense-error", "Escolha uma data válida.");
    const old = data.get("id") ? state.transactions.find((tx) => tx.id === data.get("id")) : null;
    const cat = category(categoryId); const title = String(data.get("title") || "").trim().slice(0, 80) || cat.name;
    const next = { id: old?.id || id("tx"), categoryId, title, amount, date, fixed: data.get("fixed") === "on", recurringId: old?.recurringId || null, demo: false, createdAt: old?.createdAt || Date.now() };
    if (old) state.transactions = state.transactions.map((tx) => tx.id === old.id ? next : tx); else state.transactions.push(next);
    persist(); closeModal(); render(); toast(old ? "Lançamento atualizado." : "Gasto salvo.");
  }
  function saveCategory(form) {
    const data = new FormData(form); const name = String(data.get("name") || "").trim(); const budget = parseMoney(data.get("budget")); const categoryId = String(data.get("id") || "");
    if (!name) return showFormError("category-error", "Dê um nome para a categoria.");
    if (!Number.isFinite(budget) || budget < 0) return showFormError("category-error", "Digite um limite válido.");
    if (state.categories.some((c) => c.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR") && c.id !== categoryId)) return showFormError("category-error", "Já existe uma categoria com esse nome.");
    const old = state.categories.find((c) => c.id === categoryId); const next = { id: old?.id || id("cat"), name: name.slice(0, 40), budget, icon: emojis.includes(data.get("icon")) ? data.get("icon") : "✦", color: colors.includes(data.get("color")) ? data.get("color") : colors[0], demo: false };
    if (old) state.categories = state.categories.map((c) => c.id === old.id ? next : c); else state.categories.push(next);
    persist(); closeModal(); render(); toast(old ? "Categoria atualizada." : "Categoria criada.");
  }
  function saveRecurring(form) {
    const data = new FormData(form); const name = String(data.get("name") || "").trim(); const amount = parseMoney(data.get("amount")); const dueDay = Number(data.get("dueDay")); const categoryId = String(data.get("categoryId") || "");
    if (!name || !Number.isFinite(amount) || amount <= 0 || !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31 || !state.categories.some((c) => c.id === categoryId)) return showFormError("recurring-error", "Confira o nome, o valor, a data e a categoria.");
    const old = state.recurring.find((r) => r.id === data.get("id")); const next = { id: old?.id || id("rec"), name: name.slice(0, 60), amount, dueDay, categoryId, automatic: data.get("automatic") === "on", active: true, demo: false };
    if (old) state.recurring = state.recurring.map((r) => r.id === old.id ? next : r); else state.recurring.push(next);
    persist(); runAutomaticRecurring(); closeModal(); render(); toast(old ? "Despesa recorrente atualizada." : "Despesa recorrente criada.");
  }
  function launchRecurring(recurringId) {
    const recurring = state.recurring.find((r) => r.id === recurringId); if (!recurring) return;
    if (state.transactions.some((tx) => tx.recurringId === recurring.id && tx.date.slice(0, 7) === ui.month)) return toast("Esse gasto já foi lançado neste mês.");
    const day = Math.min(recurring.dueDay, daysInMonth(ui.month));
    state.transactions.push({ id: id("tx"), categoryId: recurring.categoryId, title: recurring.name, amount: recurring.amount, date: `${ui.month}-${pad(day)}`, fixed: true, recurringId: recurring.id, demo: false, createdAt: Date.now() });
    persist(); render(); toast(`“${recurring.name}” lançado em ${monthLabel(ui.month)}.`);
  }
  function deleteTransaction(transactionId) {
    const tx = state.transactions.find((item) => item.id === transactionId); if (!tx) return;
    if (!confirm(`Excluir “${tx.title}” de ${money(tx.amount)}?`)) return;
    state.transactions = state.transactions.filter((item) => item.id !== transactionId); persist(); closeModal(); render(); toast("Lançamento excluído.");
  }
  function exportFile(filename, content, type) {
    const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 500);
  }
  function exportJSON() {
    const backup = { app: "Plumo", version: 1, exportedAt: new Date().toISOString(), data: state };
    exportFile(`plumo-backup-${localISO()}.json`, JSON.stringify(backup, null, 2), "application/json;charset=utf-8"); toast("Backup JSON exportado.");
  }
  function csvCell(value) { return `"${String(value ?? "").replace(/"/g, '""')}"`; }
  function exportCSV() {
    const rows = [["Data", "Descrição", "Categoria", "Tipo", "Valor (R$)"], ...state.transactions.slice().sort((a, b) => a.date.localeCompare(b.date)).map((tx) => [tx.date, tx.title, category(tx.categoryId).name, tx.fixed ? "Fixo" : "Variável", tx.amount.toFixed(2).replace(".", ",")])];
    const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n");
    exportFile(`plumo-lancamentos-${localISO()}.csv`, csv, "text/csv;charset=utf-8"); toast("Planilha CSV exportada.");
  }
  function importJSON(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => toast("Não foi possível ler esse arquivo.");
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result)); const replacement = validateState(raw?.data || raw);
        if (!confirm(`Importar ${replacement.transactions.length} lançamentos e substituir os dados atuais deste dispositivo?`)) return;
        state = replacement; persist(); closeModal(); render(); toast("Backup restaurado com sucesso.");
      } catch (error) { toast(error instanceof Error ? error.message : "Não foi possível importar esse arquivo."); }
    };
    reader.readAsText(file);
  }
  function installApp() {
    if (ui.installPrompt) {
      const prompt = ui.installPrompt; ui.installPrompt = null;
      prompt.prompt(); prompt.userChoice.then((choice) => toast(choice.outcome === "accepted" ? "Plumo instalado." : "Você pode instalar o Plumo quando quiser."));
    } else if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) toast("O Plumo já está instalado.");
    else toast("No celular, use Compartilhar e depois Adicionar à Tela de Início.");
  }
  function onClick(event) {
    const button = event.target.closest("[data-action]"); if (!button) return;
    const action = button.dataset.action;
    if (action === "backdrop-close" && event.target === button) return closeModal();
    if (action === "close-modal") return closeModal();
    if (action === "tab") { event.preventDefault(); ui.tab = button.dataset.tab; render(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (action === "month") { ui.month = shiftMonth(ui.month, Number(button.dataset.offset)); render(); return; }
    if (action === "new-expense") return openExpenseModal();
    if (action === "edit-transaction") return openExpenseModal(button.dataset.id);
    if (action === "choose-expense-category") {
      const form = $("#expense-form"); if (!form) return;
      form.querySelector('[name="categoryId"]').value = button.dataset.id;
      form.querySelectorAll(".category-pick").forEach((pick) => pick.classList.toggle("selected", pick.dataset.id === button.dataset.id)); return;
    }
    if (action === "add-category") return openCategoryModal();
    if (action === "edit-category") return openCategoryModal(button.dataset.id);
    if (action === "choose-category-emoji") {
      const form = $("#category-form"); if (!form) return;
      form.querySelector('[name="icon"]').value = button.dataset.value;
      form.querySelectorAll(".emoji-choice").forEach((item) => item.classList.toggle("selected", item.dataset.value === button.dataset.value)); return;
    }
    if (action === "choose-category-color") {
      const form = $("#category-form"); if (!form) return;
      form.querySelector('[name="color"]').value = button.dataset.value;
      form.querySelectorAll(".color-choice").forEach((item) => item.classList.toggle("selected", item.dataset.value === button.dataset.value)); return;
    }
    if (action === "delete-category") {
      if (state.categories.length <= 1) return toast("Mantenha pelo menos uma categoria.");
      const old = category(button.dataset.id); if (!confirm(`Excluir “${old.name}”? Os gastos já registrados serão movidos para outra categoria.`)) return;
      const replacement = state.categories.find((c) => c.id !== old.id); state.categories = state.categories.filter((c) => c.id !== old.id);
      state.transactions = state.transactions.map((tx) => tx.categoryId === old.id ? { ...tx, categoryId: replacement.id } : tx);
      state.recurring = state.recurring.map((r) => r.categoryId === old.id ? { ...r, categoryId: replacement.id } : r);
      persist(); render(); toast("Categoria excluída."); return;
    }
    if (action === "add-recurring") return openRecurringModal();
    if (action === "edit-recurring") return openRecurringModal(button.dataset.id);
    if (action === "launch-recurring") return launchRecurring(button.dataset.id);
    if (action === "delete-recurring") {
      const recurring = state.recurring.find((r) => r.id === button.dataset.id); if (!recurring) return;
      if (!confirm(`Excluir a recorrência “${recurring.name}”? Lançamentos anteriores serão mantidos.`)) return;
      state.recurring = state.recurring.filter((r) => r.id !== recurring.id); state.transactions = state.transactions.map((tx) => tx.recurringId === recurring.id ? { ...tx, recurringId: null } : tx);
      persist(); render(); toast("Gasto recorrente removido."); return;
    }
    if (action === "delete-transaction") return deleteTransaction(button.dataset.id);
    if (action === "export-json") return exportJSON();
    if (action === "export-csv") return exportCSV();
    if (action === "import-json") return $("#import-file")?.click();
    if (action === "install") return installApp();
    if (action === "clear-demo") {
      const count = state.transactions.filter((tx) => tx.demo).length;
      if (!count && !state.recurring.some((r) => r.demo)) return toast("Os dados de exemplo já foram removidos.");
      if (!confirm("Remover lançamentos e gastos recorrentes de exemplo? Suas categorias e limites serão mantidos.")) return;
      state.transactions = state.transactions.filter((tx) => !tx.demo); state.recurring = state.recurring.filter((r) => !r.demo);
      persist(); render(); toast("Dados de exemplo removidos."); return;
    }
  }
  function onSubmit(event) {
    const form = event.target;
    const formName = form.getAttribute("id");
    if (formName === "expense-form") { event.preventDefault(); saveExpense(form); }
    else if (formName === "category-form") { event.preventDefault(); saveCategory(form); }
    else if (formName === "recurring-form") { event.preventDefault(); saveRecurring(form); }
    else if (formName === "limit-form") {
      event.preventDefault(); const value = parseMoney(new FormData(form).get("limit"));
      if (!Number.isFinite(value) || value < 0) return toast("Digite um limite mensal válido.");
      state.monthlyLimit = value; persist(); render(); toast("Limite mensal atualizado.");
    } else if (formName === "history-filters") {
      event.preventDefault(); const data = new FormData(form); ui.filters = { query: String(data.get("query") || ""), category: String(data.get("category") || "all"), type: String(data.get("type") || "all") }; render();
    }
  }
  function onChange(event) {
    if (event.target.id === "import-file") { importJSON(event.target.files?.[0]); event.target.value = ""; return; }
    if (event.target.id === "filter-category" || event.target.id === "filter-type") {
      ui.filters[event.target.name] = event.target.value; const form = event.target.form;
      if (form) ui.filters.query = String(new FormData(form).get("query") || ""); render();
    }
  }
  document.addEventListener("click", onClick);
  document.addEventListener("submit", onSubmit);
  document.addEventListener("change", onChange);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && modalRoot.firstElementChild) closeModal(); });
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); ui.installPrompt = event; });
  window.addEventListener("appinstalled", () => { ui.installPrompt = null; toast("Plumo instalado."); });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch((error) => console.warn("Service worker indisponível", error)));
  }
  render();
})();
