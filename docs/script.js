// Shared helpers + per-page renderers. No build step: fetches JSON/CSV/Markdown at
// runtime and renders client-side.

function fmtPct(n) {
  if (n === null || n === undefined) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

function gainClass(n) {
  if (n === null || n === undefined) return "";
  return n >= 0 ? "gain" : "loss";
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// Renders a constrained inline markdown subset: **bold** and [text](url).
function mdInline(str) {
  let html = escapeHtml(str);
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>");
  return html;
}

// Minimal CSV parser handling quoted fields with embedded commas.
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const header = rows.shift();
  return rows.map((r) => Object.fromEntries(header.map((h, idx) => [h, r[idx]])));
}

async function fetchJSON(path) {
  const res = await fetch(path);
  return res.json();
}

async function fetchText(path) {
  const res = await fetch(path);
  return res.text();
}

// Show "CV (PDF)" links only once docs/cv.pdf has been added.
async function revealCvLinks() {
  const links = document.querySelectorAll(".cv-link");
  if (!links.length) return;
  try {
    const res = await fetch("cv.pdf", { method: "HEAD" });
    if (res.ok) links.forEach((el) => { el.hidden = false; });
  } catch (e) { /* stay hidden */ }
}
document.addEventListener("DOMContentLoaded", revealCvLinks);

// ---------- Home page ----------

async function renderHomePage() {
  const fmtSigned = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;
  try {
    const p = await fetchJSON("data/portfolio.json");
    const oneYear = p.performance && p.performance.periods.find((x) => x.years === 1);
    if (oneYear) {
      const acwi = oneYear.benchmarks.find((b) => b.label.startsWith("MSCI ACWI"));
      document.getElementById("note-return").innerHTML =
        `${fmtSigned(oneYear.return_pct)}${acwi && acwi.return_pct !== null ? ` <small>vs ACWI ${fmtSigned(acwi.return_pct)}</small>` : ""}`;
    }
    const top = [...p.holdings].sort((a, b) => b.pct_of_portfolio - a.pct_of_portfolio).slice(0, 3);
    document.getElementById("note-top").innerHTML =
      top.map((h) => `- ${escapeHtml(h.name)} ${h.pct_of_portfolio.toFixed(1)}%`).join("<br>");
    document.getElementById("note-foot").textContent =
      `Figures as of ${p.generated_at.slice(0, 10).split("-").reverse().join(".")} · weights in % of invested portfolio`;
  } catch (e) { /* leave placeholders */ }
  try {
    const books = parseCSV(await fetchText("data/reading.csv"))
      .filter((b) => (b.status || "").trim().toLowerCase() === "reading");
    if (books.length) {
      document.getElementById("note-reading").textContent =
        books.map((b) => `${b.title.trim()}, ${b.author.trim()}`).join(" · ");
    }
  } catch (e) { /* leave placeholder */ }
  try {
    const latest = (await loadChangelog())[0];
    if (latest) {
      document.getElementById("note-changelog").innerHTML =
        `${latest.date.split("-").reverse().join(".")}: ${escapeHtml(latest.change)} <a href="changelog.html">All updates →</a>`;
    }
  } catch (e) { /* leave placeholder */ }
}

// ---------- Code & Projects page ----------

const GITHUB_USER = "andreh0v";
const EXCLUDED_REPOS = new Set(["OEKA201SandboxJIH"]);

function iconFor(type) {
  return type === "dir" ? "📁" : "📄";
}

async function fetchGitHubJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return res.json();
}

// Lazily fetches and renders one directory level of a repo's file tree into `container`.
async function loadTreeLevel(container, owner, repo, path) {
  container.innerHTML = '<div class="tree-loading">Loading…</div>';
  let entries;
  try {
    entries = await fetchGitHubJSON(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}`
    );
  } catch (e) {
    container.innerHTML = '<div class="tree-empty">Could not load contents.</div>';
    return;
  }
  entries.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1));
  if (!entries.length) {
    container.innerHTML = '<div class="tree-empty">Empty directory.</div>';
    return;
  }
  container.innerHTML = "";
  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = `tree-entry ${entry.type === "dir" ? "dir" : "file"}`;
    if (entry.type === "dir") {
      row.innerHTML = `<span>${iconFor("dir")}</span><span>${escapeHtml(entry.name)}/</span>`;
      const children = document.createElement("div");
      children.className = "tree-children";
      children.style.display = "none";
      let loaded = false;
      row.addEventListener("click", async () => {
        const open = children.style.display !== "none";
        children.style.display = open ? "none" : "block";
        if (!open && !loaded) {
          loaded = true;
          await loadTreeLevel(children, owner, repo, entry.path);
        }
      });
      container.appendChild(row);
      container.appendChild(children);
    } else {
      row.innerHTML = `<span>${iconFor("file")}</span><a href="${entry.html_url}" target="_blank" rel="noopener">${escapeHtml(entry.name)}</a>`;
      container.appendChild(row);
    }
  }
}

async function renderProjectsPage() {
  const container = document.getElementById("repo-list");
  let repos;
  try {
    repos = await fetchGitHubJSON(
      `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`
    );
  } catch (e) {
    container.innerHTML = '<p class="section-note">Could not load repositories from GitHub right now.</p>';
    return;
  }

  repos = repos.filter((r) => !EXCLUDED_REPOS.has(r.name));

  container.innerHTML = "";
  for (const repo of repos) {
    const card = document.createElement("div");
    card.className = "repo-card";

    const header = document.createElement("div");
    header.className = "repo-header";
    header.innerHTML = `
      <div>
        <div class="repo-name">${escapeHtml(repo.name)}${repo.fork ? '<span class="fork-badge">fork</span>' : ""}</div>
        ${repo.description ? `<div class="repo-desc">${escapeHtml(repo.description)}</div>` : ""}
      </div>
      <div class="repo-meta">${repo.language ? escapeHtml(repo.language) + " · " : ""}${repo.stargazers_count > 0 ? `★ ${repo.stargazers_count} · ` : ""}<a href="${repo.html_url}" target="_blank" rel="noopener">GitHub ↗</a></div>
    `;

    const tree = document.createElement("div");
    tree.className = "repo-tree";
    let loaded = false;
    header.addEventListener("click", async (e) => {
      if (e.target.closest("a")) return; // let the GitHub link navigate normally
      tree.classList.toggle("open");
      if (tree.classList.contains("open") && !loaded) {
        loaded = true;
        await loadTreeLevel(tree, GITHUB_USER, repo.name, "");
      }
    });

    card.appendChild(header);
    card.appendChild(tree);
    container.appendChild(card);
  }
}


async function renderNews() {
  const root = document.getElementById("news-root");
  if (!root) return;
  let data;
  try { data = await fetchJSON("data/news.json"); } catch (e) { return; }
  const fmtDate = (iso) => iso.split("-").reverse().join(".");
  root.innerHTML = data.holdings.map((h) => `
    <details class="news-holding">
      <summary><strong>${escapeHtml(h.name)}</strong>
        <span class="news-count">${h.items.length ? `${h.items.length} headline${h.items.length === 1 ? "" : "s"}` : "no recent news"}</span>
        ${h.material ? '<span class="badge">material</span>' : ""}</summary>
      <ul class="news-list">${h.items.map((i) => `
        <li>${i.material ? '<span class="badge">material</span> ' : ""}<a href="${escapeHtml(i.link)}" target="_blank" rel="noopener">${escapeHtml(i.title)}</a>
          <span class="news-meta">${escapeHtml(i.source)} · ${fmtDate(i.published)}</span></li>`).join("")}</ul>
    </details>`).join("");
}

// Colours from the stylesheet, so charts follow light/dark mode.
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function themeCharts() {
  if (window.Chart) {
    Chart.defaults.color = cssVar("--ink-soft");
    Chart.defaults.borderColor = cssVar("--line");
    Chart.defaults.font.family = cssVar("--mono");
  }
}

// ---------- Portfolio page ----------

async function renderPortfolioPage() {
  themeCharts();
  renderNews();
  const portfolio = await fetchJSON("data/portfolio.json");
  const history = await fetchJSON("data/history.json");

  document.getElementById("summary-row").innerHTML = `
    <div class="summary-cell"><div class="label">Holdings</div><div class="value">${portfolio.holdings.length}</div></div>
    <div class="summary-cell"><div class="label">Blended unrealized return</div><div class="value ${gainClass(portfolio.blended_unrealized_return_pct)}">${fmtPct(portfolio.blended_unrealized_return_pct)}</div></div>
    <div class="summary-cell"><div class="label">Blended realized return</div><div class="value ${gainClass(portfolio.realized_gains.blended_return_pct)}">${fmtPct(portfolio.realized_gains.blended_return_pct)}</div></div>
  `;


  const exp = portfolio.exposure;
  if (exp) {
    const bars = (rows) => rows.map((r) => `
      <div class="exp-row"><span class="exp-label">${escapeHtml(r.label)}</span>
        <span class="exp-bar"><span style="width:${r.pct}%"></span></span>
        <span class="exp-pct">${r.pct.toFixed(1)}%</span></div>`).join("");
    document.getElementById("exp-asset").innerHTML = bars(exp.asset_class);
    document.getElementById("exp-region").innerHTML = bars(exp.region);
    document.getElementById("exp-sector").innerHTML = bars(exp.sector);
    document.getElementById("exposure-section").style.display = "block";
  }

  const perf = portfolio.performance;
  if (perf && perf.periods.length) {
    // One row per series (portfolio, then each benchmark); one column per period,
    // plus volatility and Sharpe over the longest period.
    const periods = [...perf.periods].sort((a, b) => a.years - b.years);
    const longest = periods[periods.length - 1];
    const series = [{ label: "My portfolio", get: (p) => p, mine: true },
      ...longest.benchmarks.map((b, i) => ({ label: b.label, get: (p) => p.benchmarks[i] }))];
    const periodHead = (p) => p.years === 1 ? "1y return" : `${p.years}y CAGR`;
    const fmtNum = (v, d = 2) => (v === null || v === undefined ? "—" : v.toFixed(d));
    document.querySelector("#growth-table thead").innerHTML = `<tr><th></th>
      ${periods.map((p) => `<th class="num">${periodHead(p)}</th>`).join("")}
      <th class="num">Volatility (${longest.years}y)</th><th class="num">Sharpe (${longest.years}y)</th></tr>`;
    document.querySelector("#growth-table tbody").innerHTML = series.map((s) => {
      const L = s.get(longest);
      const cell = (v, html) => `<td class="num${s.mine ? " strong" : ""}">${html}</td>`;
      return `<tr${s.mine ? ' class="mine"' : ""}><td>${escapeHtml(s.label)}</td>
        ${periods.map((p) => { const x = s.get(p); const v = p.years === 1 ? x.return_pct : x.cagr_pct;
          return `<td class="num ${gainClass(v)}">${fmtPct(v)}</td>`; }).join("")}
        ${cell(L.volatility_pct, L.volatility_pct === null || L.volatility_pct === undefined ? "—" : `${L.volatility_pct.toFixed(1)}%`)}
        ${cell(L.sharpe, fmtNum(L.sharpe))}</tr>`;
    }).join("");
    document.getElementById("growth-note").textContent =
      `Up to ${perf.as_of.split("-").reverse().join(".")}. My figures are Nordnet's time-weighted returns and ` +
      "volatility for the Nordnet accounts (including high-yield funds and uninvested cash; not BSU, the savings " +
      "account or the fund at DNB), so deposits and withdrawals don't distort them. Benchmarks are total-return " +
      "indices over the same windows, in NOK. Sharpe = (CAGR − risk-free rate) / volatility, with the risk-free rate " +
      "the average 3-month Norwegian government bill yield over each period (" +
      periods.map((p) => `${p.years}y: ${p.risk_free_pct.toFixed(2)}%`).join(", ") + "). " +
      "Sharpe treats ups and downs alike, so it can understate the crash risk in high-yield bonds.";
    const src = document.createElement("a");
    src.href = perf.risk_free_source_url; src.target = "_blank"; src.rel = "noopener";
    src.textContent = "Source: Norges Bank";
    document.getElementById("growth-note").append(" ", src, ".");
    document.getElementById("growth-section").style.display = "block";
  }

  // Composition: "Direct holdings" (what I own) or "Look-through" (funds opened up into the
  // companies they hold), optionally without cash. Both lists come ready-made from
  // portfolio.json; excluding cash just drops the cash rows and rescales the rest to 100%.
  const compPalette = ["#1f4d3f", "#7f9c8f", "#a3702c", "#4a5164", "#c2b280", "#8a2e2e", "#5b7a99", "#9fae7e", "#c9a66b", "#6b8e7f"];
  const compState = { view: "direct", excludeCash: false };
  let compChart = null;
  const compItems = () => {
    let items = compState.view === "lookthrough" && portfolio.lookthrough ? portfolio.lookthrough : portfolio.composition;
    if (compState.excludeCash) {
      items = items.filter((c) => c.kind !== "cash");
      const total = items.reduce((s, c) => s + c.pct, 0);
      items = items.map((c) => ({ ...c, pct: c.pct / total * 100,
        direct_pct: c.direct_pct === undefined ? undefined : c.direct_pct / total * 100,
        via_funds_pct: c.via_funds_pct === undefined ? undefined : c.via_funds_pct / total * 100 }));
    }
    return items;
  };
  const renderComposition = () => {
    const items = compItems();
    if (compChart) compChart.destroy();
    compChart = new Chart(document.getElementById("composition-chart"), {
      type: "doughnut",
      data: {
        labels: items.map((c) => c.label),
        datasets: [{
          data: items.map((c) => c.pct),
          backgroundColor: items.map((_, i) => compPalette[i % compPalette.length]),
          borderColor: cssVar("--paper-raised"),
          borderWidth: 2,
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.parsed.toFixed(1)}%` } },
        },
      },
    });
    const split = (c) => c.kind === "company" && c.via_funds_pct > 0.005
      ? `<span class="comp-split">${c.direct_pct > 0.005 ? `${c.direct_pct.toFixed(1)}% direct + ` : ""}${c.via_funds_pct.toFixed(1)}% via funds</span>` : "";
    document.querySelector("#composition-table thead th").textContent =
      compState.view === "lookthrough" ? "Company or group" : "Holding";
    document.querySelector("#composition-table tbody").innerHTML = items.map((c) => `
      <tr>
        <td>${escapeHtml(c.label)}${split(c)}</td>
        <td class="num">${c.pct.toFixed(1)}%</td>
      </tr>`).join("");
    document.getElementById("composition-note").textContent = (compState.view === "lookthrough"
      ? "Funds opened up: each equity fund's top 10 holdings (Yahoo Finance / Morningstar, can be a few months old) " +
        "are added to the shares I own directly. Top 10 companies shown, since only each fund's top 10 is known. " +
        "Share classes of one company (Alphabet A and C) are counted together. High-yield funds and cash are unchanged."
      : "All holdings plus cash and savings. Positions under 2% are grouped.") +
      (compState.excludeCash ? " Cash excluded; the rest rescaled to 100%." : "");
  };
  document.querySelectorAll(".comp-controls .toggle button").forEach((btn) => btn.addEventListener("click", () => {
    compState.view = btn.dataset.view;
    btn.parentElement.dataset.active = btn.dataset.view;   // CSS slides the thumb
    document.querySelectorAll(".comp-controls .toggle button").forEach((b) => b.classList.toggle("active", b === btn));
    renderComposition();
  }));
  document.getElementById("comp-exclude-cash").addEventListener("change", (e) => {
    compState.excludeCash = e.target.checked;
    renderComposition();
  });
  if (!portfolio.lookthrough) document.querySelector(".comp-controls .toggle").hidden = true;
  renderComposition();

  new Chart(document.getElementById("value-chart"), {
    type: "line",
    data: {
      labels: history.map((h) => h.date),
      datasets: [{
        label: "Blended unrealized return",
        data: history.map((h) => h.unrealized_return_pct),
        borderColor: cssVar("--accent"),
        backgroundColor: cssVar("--accent-soft"),
        fill: true,
        tension: 0.15,
        pointRadius: 0,
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { ticks: { callback: (v) => `${Number(v).toFixed(1)}%` } },
      },
    },
  });

  const fmtDate = (iso) => iso.split("-").reverse().join(".");
  const accounts = [...portfolio.account_order];
  for (const h of portfolio.holdings) if (!accounts.includes(h.account)) accounts.push(h.account);
  const tbody = document.querySelector("#holdings-table tbody");
  tbody.innerHTML = accounts.map((account) => {
    const rows = portfolio.holdings.filter((h) => h.account === account);
    if (!rows.length) return "";
    const share = rows.reduce((s, h) => s + h.pct_of_portfolio, 0);
    return `
      <tr class="account-row"><td>${escapeHtml(account)}</td><td class="num">${share.toFixed(1)}%</td><td></td><td></td></tr>
      ${rows.map((h) => `
        <tr>
          <td>${escapeHtml(h.name)}${h.as_of ? `<span class="badge">last updated ${fmtDate(h.as_of)}</span>` : ""}</td>
          <td class="num">${h.pct_of_portfolio.toFixed(1)}%</td>
          <td class="num ${gainClass(h.unrealized_gain_pct)}">${fmtPct(h.unrealized_gain_pct)}</td>
          <td class="num ${gainClass(h.one_year_return_pct)}">${h.one_year_return_pct === null || h.one_year_return_pct === undefined ? "—" : fmtPct(h.one_year_return_pct)}</td>
        </tr>`).join("")}`;
  }).join("");

  const paletteBase = ["#1f4d3f", "#7f9c8f", "#a3702c", "#4a5164", "#c2b280", "#8a2e2e", "#5b7a99", "#9fae7e"];
  new Chart(document.getElementById("allocation-chart"), {
    type: "doughnut",
    data: {
      labels: portfolio.holdings.map((h) => h.name),
      datasets: [{
        data: portfolio.holdings.map((h) => h.pct_of_portfolio || 0),
        backgroundColor: portfolio.holdings.map((_, i) => paletteBase[i % paletteBase.length]),
        borderColor: cssVar("--paper-raised"),
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
        tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.parsed.toFixed(1)}%` } },
      },
    },
  });

  const cashTbody = document.querySelector("#cash-table tbody");
  cashTbody.innerHTML = portfolio.cash_accounts.filter((c) => c.interest_rate_pct !== null).map((c) => `
    <tr>
      <td>${escapeHtml(c.account)}${c.is_bsu ? '<span class="badge">BSU</span>' : ""}</td>
      <td class="num">${c.interest_rate_pct === null ? "—" : `${c.interest_rate_pct}%`}</td>
      <td>${c.tax_deductible ? "Yes" : "No"}</td>
    </tr>
  `).join("");

  const bsu = portfolio.bsu_tax_benefit;
  if (bsu && bsu.applicable) {
    document.getElementById("bsu-note").style.display = "block";
    document.getElementById("bsu-note").innerHTML = `
      <strong>BSU tax benefit</strong><br>${escapeHtml(bsu.note)}
    `;
  }
  // General example (never my own balance): how much the 10% deduction adds to the
  // return each year for someone depositing the maximum, shrinking as the balance grows.
  const ex = portfolio.bsu_example;
  if (ex && ex.rows.length) {
    // Footnote markers for years where the 300,000 NOK limit cuts the deposit.
    const mark = (r) => (r.deposit === "partial" ? "*" : r.deposit === "none" ? "**" : "");
    const partial = ex.rows.find((r) => r.deposit === "partial");
    const none = ex.rows.find((r) => r.deposit === "none");
    const el = document.getElementById("bsu-example");
    el.style.display = "block";
    el.innerHTML = `
      <h3>How the BSU tax benefit fades: an example</h3>
      <p class="section-note">A saver depositing the maximum 27,500 NOK at the start of each year at ${ex.interest_rate_pct}%
        interest. Return = (interest + tax deduction) / balance. The deduction is a fixed 2,750 NOK a year, so it matters
        less as the balance grows, and it stops when deposits stop (300,000 NOK limit, or after the year you turn 33).
        Interest is taxed at 22%; the deduction isn't.</p>
      <div class="table-scroll"><table class="bsu-table">
        <thead><tr><th>Year</th>${ex.rows.map((r) => `<th class="num">${r.year}${mark(r)}</th>`).join("")}</tr></thead>
        <tbody>
          <tr><td>Return incl. tax benefit</td>${ex.rows.map((r) => `<td class="num">${r.return_pct.toFixed(1)}%</td>`).join("")}</tr>
          <tr><td>After 22% tax on interest</td>${ex.rows.map((r) => `<td class="num">${r.return_after_tax_pct.toFixed(1)}%</td>`).join("")}</tr>
        </tbody></table></div>
      <p class="section-note">${partial ? `* Year ${partial.year}: only part of the 27,500 NOK fits under the 300,000 NOK
        limit, so the tax benefit is smaller. ` : ""}${none ? `** Year ${none.year} onwards: no more deposits, so no tax
        benefit; the return is just the interest. ` : ""}This assumes interest counts towards the 300,000 NOK limit. If only
        deposits count, the full benefit lasts one to two years longer (deposits would reach the limit in year 11).</p>`;
  }

  document.getElementById("realized-row").innerHTML = portfolio.realized_gains.by_ticker.map((r) => `
    <div class="summary-cell">
      <div class="label">${escapeHtml(r.name)}</div>
      <div class="value ${gainClass(r.realized_return_pct)}" style="font-size:1.15rem;">${fmtPct(r.realized_return_pct)}</div>
      ${r.period_held ? `<div class="section-note" style="margin:4px 0 0;">${escapeHtml(r.period_held)}</div>` : ""}
      ${r.still_held ? `<div class="section-note" style="margin:2px 0 0;">Still in portfolio · ${r.pct_of_position_sold}% of position sold</div>` : ""}
      ${r.why_sold ? `<div class="why-sold">“${escapeHtml(r.why_sold)}”</div>` : ""}
    </div>
  `).join("") || '<div class="summary-cell"><div class="label">No realized sales yet</div></div>';
}

// ---------- Academics page ----------

async function renderAcademicsPage() {
  const csvText = await fetchText("data/grades.csv");
  const rows = parseCSV(csvText);

  const totalEcts = rows.reduce((sum, r) => sum + (parseFloat(r.credits_ects) || 0), 0);
  document.getElementById("total-ects").textContent = `${rows.length} courses · ${totalEcts} ECTS total`;

  const categories = new Map();
  for (const r of rows) {
    if (!categories.has(r.category)) categories.set(r.category, []);
    categories.get(r.category).push(r);
  }

  // Study abroad last, everything else in encounter order
  const order = [...categories.keys()].sort((a, b) => {
    const abroad = (c) => /abroad/i.test(c) ? 1 : 0;
    return abroad(a) - abroad(b);
  });

  const container = document.getElementById("course-groups");
  container.innerHTML = order.map((cat) => {
    const items = categories.get(cat);
    const ects = items.reduce((s, r) => s + (parseFloat(r.credits_ects) || 0), 0);
    const rowsHtml = items.map((r) => `
      <tr>
        <td>${escapeHtml(r.course_code)}</td>
        <td>${escapeHtml(r.course_name)}</td>
        <td>${escapeHtml(r.semester)}</td>
        <td class="num">${escapeHtml(r.credits_ects)}</td>
        <td class="num">${escapeHtml(r.grade)}</td>
      </tr>
    `).join("");
    return `
      <div class="category-group">
        <div class="category-title">${escapeHtml(cat)} <span class="ects-total">— ${ects} ECTS</span></div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Code</th><th>Course</th><th>Semester</th><th class="num">ECTS</th><th class="num">Grade</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }).join("");
}

// ---------- Experience page ----------

function parseExperienceMarkdown(md) {
  const lines = md.split("\n");
  let contact = "";
  const sections = [];
  let current = null;
  let currentItem = null;

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (line.startsWith("# ")) continue;
    if (line.startsWith("Contact:")) { contact = line; continue; }
    if (line.startsWith("(")) continue;
    if (line.startsWith("## ")) {
      current = { title: line.slice(3).trim(), items: [] };
      sections.push(current);
      currentItem = null;
      continue;
    }
    if (!current) continue;
    if (/^- /.test(line)) {
      currentItem = { header: line.slice(2).trim(), details: [] };
      current.items.push(currentItem);
    } else if (/^\s+- \+/.test(line)) {
      // "- +Summary" starts a fold-down; following "> " lines are its paragraphs
      if (currentItem) currentItem.details.push({ type: "bullet", fold: true, text: line.trim().slice(3).trim(), paragraphs: [""] });
    } else if (/^\s+>/.test(line)) {
      const last = currentItem && currentItem.details[currentItem.details.length - 1];
      if (last && last.fold) {
        const text = line.trim().replace(/^>\s?/, "");
        if (text) last.paragraphs[last.paragraphs.length - 1] += (last.paragraphs[last.paragraphs.length - 1] ? " " : "") + text;
        else last.paragraphs.push("");
      }
    } else if (/^\s+- /.test(line)) {
      if (currentItem) currentItem.details.push({ type: "bullet", text: line.trim().slice(2).trim() });
    } else if (/^\s+\S/.test(line)) {
      if (currentItem) currentItem.details.push({ type: "text", text: line.trim() });
    }
  }
  return { contact, sections };
}

async function renderExperiencePage() {
  const md = await fetchText("data/experience.md");
  const { contact, sections } = parseExperienceMarkdown(md);

  document.getElementById("contact-line").innerHTML = mdInline(contact.replace(/^Contact:\s*/, ""));

  const root = document.getElementById("experience-root");
  root.innerHTML = sections.map((section) => {
    const isSkills = /skills/i.test(section.title);
    const itemsHtml = section.items.map((item) => {
      const headerHtml = mdInline(item.header);
      if (isSkills) {
        return `<div class="timeline-item" style="border:none; padding:6px 0;">${headerHtml}</div>`;
      }
      // "**Role**, dates, place": role in the heading font, the rest as a meta line
      const split = item.header.match(/^\*\*(.+?)\*\*,?\s*(.*)$/);
      const roleHtml = split ? mdInline(split[1]) : headerHtml;
      // Indented text lines: the first is the date/place line (unless the header
      // already has one); any further lines are a description paragraph.
      const textLines = item.details.filter((d) => d.type === "text").map((d) => d.text);
      const metaLines = split && split[2] ? [split[2]] : textLines.slice(0, 1);
      const descLines = split && split[2] ? textLines : textLines.slice(1);
      const bulletDetails = item.details.filter((d) => d.type === "bullet");
      return `
        <div class="timeline-item">
          <div class="role">${roleHtml}</div>
          ${metaLines.map((t) => `<div class="meta">${mdInline(t)}</div>`).join("")}
          ${descLines.length ? `<p class="item-desc">${mdInline(descLines.join(" "))}</p>` : ""}
          ${bulletDetails.length ? `<ul>${bulletDetails.map((d) => d.fold
            ? `<li class="fold-item"><details class="fold"><summary>${mdInline(d.text)}</summary>${d.paragraphs.filter(Boolean).map((p) => `<p>${mdInline(p)}</p>`).join("")}</details></li>`
            : `<li>${mdInline(d.text)}</li>`).join("")}</ul>` : ""}
        </div>
      `;
    }).join("");
    return `
      <div class="timeline-section">
        <h2>${escapeHtml(section.title)}</h2>
        ${itemsHtml}
      </div>
    `;
  }).join("");
}

// ---------- Reading page ----------

async function renderReadingPage() {
  const root = document.getElementById("reading-root");
  const books = parseCSV(await fetchText("data/reading.csv"))
    .map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, (v || "").trim()])))
    .filter((b) => b.title);
  if (!books.length) {
    root.innerHTML = '<p class="section-note">No books added yet.</p>';
    return;
  }
  const stars = (r) => {
    const n = Math.max(0, Math.min(5, parseInt(r, 10) || 0));
    return n ? "★".repeat(n) + "☆".repeat(5 - n) : "";
  };
  const item = (b) => `
    <div class="timeline-item">
      <div class="role">${escapeHtml(b.title)}</div>
      <div class="meta">${escapeHtml(b.author || "")}${b.date_finished && b.status.toLowerCase() !== "reading" ? ` · finished ${escapeHtml(b.date_finished)}` : ""}${b.rating ? ` · ${stars(b.rating)}` : ""}</div>
      ${b.takeaway ? `<div>${escapeHtml(b.takeaway)}</div>` : ""}
    </div>`;
  const reading = books.filter((b) => (b.status || "").toLowerCase() === "reading");
  const finished = books.filter((b) => (b.status || "").toLowerCase() !== "reading")
    .sort((a, b) => (b.date_finished || "").localeCompare(a.date_finished || ""));
  root.innerHTML = [
    reading.length ? `<div class="timeline-section"><h2>Currently reading</h2>${reading.map(item).join("")}</div>` : "",
    finished.length ? `<div class="timeline-section"><h2>Good reads</h2>${finished.map(item).join("")}</div>` : "",
  ].join("");
}

// ---------- Changelog page ----------

async function loadChangelog() {
  return parseCSV(await fetchText("data/changelog.csv"))
    .map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, (v || "").trim()])))
    .filter((r) => r.date && r.change)
    .sort((a, b) => b.date.localeCompare(a.date));
}

async function renderChangelogPage() {
  const root = document.getElementById("changelog-root");
  const fmtDate = (iso) => iso.split("-").reverse().join(".");
  const rows = await loadChangelog();
  const byDate = {};
  rows.forEach((r) => { (byDate[r.date] = byDate[r.date] || []).push(r); });
  root.innerHTML = Object.keys(byDate).map((d) => `
    <div class="changelog-day">
      <div class="post-date">${fmtDate(d)}</div>
      <ul>${byDate[d].map((r) => `<li>${r.page ? `<span class="badge">${escapeHtml(r.page)}</span> ` : ""}${escapeHtml(r.change)}</li>`).join("")}</ul>
    </div>`).join("");
}

// ---------- Research page ----------

async function renderResearchPage() {
  const root = document.getElementById("research-root");
  let index;
  try { index = await fetchJSON("data/research.json"); } catch (e) { index = { writeups: [] }; }
  const fmtDate = (iso) => (iso || "").split("-").reverse().join(".");
  const link = (w) => `research.html?w=${encodeURIComponent(w.file)}`;
  const file = new URLSearchParams(location.search).get("w");
  const entry = index.writeups.find((w) => w.file === file);

  if (entry) {
    const isNote = entry.type === "note";
    const md = await fetchText(`research/${encodeURIComponent(entry.file)}`);
    const html = window.DOMPurify ? DOMPurify.sanitize(marked.parse(md)) : escapeHtml(md);
    const meta = isNote
      ? `${fmtDate(entry.date)}`
      : `${escapeHtml(entry.company)} (${escapeHtml(entry.ticker)}) · ${fmtDate(entry.date)} ·
        my research puts fair value at <strong>${escapeHtml(entry.fair_value)} ${escapeHtml(entry.currency)}</strong>
        (price when written: ${escapeHtml(entry.price_at_writing)} ${escapeHtml(entry.currency)}; ${escapeHtml(entry.method)})`;
    document.title = `${entry.title} — Fredrik-André Hov Bertelsen`;
    root.innerHTML = `
      <p class="section-note"><a href="research.html">← All posts</a></p>
      <h2>${escapeHtml(entry.title)}${entry.owned ? '<span class="badge">owned</span>' : ""}</h2>
      <p class="research-meta">${meta}</p>
      <article class="research-body">${html}</article>`;
    if (isNote) document.querySelector(".research-disclaimer").hidden = true;
    return;
  }

  const research = index.writeups.filter((w) => w.type !== "note");
  const notes = index.writeups.filter((w) => w.type === "note");
  if (!index.writeups.length) {
    root.innerHTML = '<p>The first posts are coming in early 2027.</p>';
    return;
  }
  let out = "";
  if (research.length) {
    out += `<h2>Equity research</h2><div class="table-scroll"><table>
    <thead><tr><th>Date</th><th>Company</th><th class="num">My fair value</th><th class="num">Price when written</th><th>Method</th></tr></thead>
    <tbody>${research.map((w) => `<tr>
      <td class="num" style="text-align:left">${fmtDate(w.date)}</td>
      <td><a href="${link(w)}">${escapeHtml(w.company)}</a>${w.owned ? '<span class="badge">owned</span>' : ""}</td>
      <td class="num">${escapeHtml(w.fair_value)} ${escapeHtml(w.currency)}</td>
      <td class="num">${escapeHtml(w.price_at_writing)} ${escapeHtml(w.currency)}</td>
      <td>${escapeHtml(w.method)}</td></tr>`).join("")}</tbody></table></div>`;
  }
  if (notes.length) {
    out += `<h2>Notes</h2><ul class="post-list">${notes.map((w) => `<li>
      <span class="post-date">${fmtDate(w.date)}</span>
      <a href="${link(w)}">${escapeHtml(w.title)}</a>
      ${w.summary ? `<span class="post-summary">${escapeHtml(w.summary)}</span>` : ""}</li>`).join("")}</ul>`;
  }
  if (!research.length) document.querySelector(".research-disclaimer").hidden = true;
  root.innerHTML = out;
}

// Add "Research" to the menu on every page once at least one post is published.
async function revealResearchNav() {
  const nav = document.querySelector(".site-nav");
  if (!nav || nav.querySelector('a[href="research.html"]')) return;
  try {
    const index = await fetchJSON("data/research.json");
    if (!index.writeups || !index.writeups.length) return;
    const a = document.createElement("a");
    a.href = "research.html";
    a.textContent = "Research";
    nav.appendChild(a);
  } catch (e) { /* no posts yet */ }
}
document.addEventListener("DOMContentLoaded", revealResearchNav);
