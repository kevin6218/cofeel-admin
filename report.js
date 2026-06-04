/* ═══════════════════════════════════════════════════
   COFeel 凱飛 — 每日報告頁注入腳本 v3
   在 index.html </body> 前加：
   <script src="report.js" defer></script>
═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  const SALES_KEY  = 'cf_sales';
  const COSTS_KEY  = 'cf_fixed_costs'; // 格式：{ "2026-06": {salary,utilities,marketing}, ... }
  const FIXED_RENT = 18000;

  // 目前「損益分析」選中的月份（預設本月）
  let _selectedPLMonth = new Date().toISOString().slice(0, 7);

  /* ── 等 DOM 就緒 ── */
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    injectNavButton();
    injectPageHTML();
    patchShowPage();
  });

  /* ─────────────────────────────────
     1. Sidebar 注入按鈕
  ───────────────────────────────── */
  function injectNavButton() {
    if (document.getElementById('nav-btn-report')) return;
    const section = document.querySelector('.sidebar .nav-section');
    if (!section) return;
    const btn = document.createElement('button');
    btn.className = 'nav-btn';
    btn.id = 'nav-btn-report';
    btn.setAttribute('onclick', "showPage('report')");
    btn.innerHTML = '<span class="nav-icon">📋</span>每日報告';
    section.appendChild(btn);
  }

  /* ─────────────────────────────────
     2. 注入報告頁 HTML
  ───────────────────────────────── */
  function injectPageHTML() {
    if (document.getElementById('page-report')) return;
    const app = document.getElementById('app');
    if (!app) return;

    const div = document.createElement('div');
    div.id = 'page-report';
    div.className = 'page';
    div.style.display = 'none';
    div.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4px">
        <div class="page-title">📋 每日銷售報告</div>
        <button class="r-refresh-btn" onclick="window.renderReport()">🔄 重新整理</button>
      </div>
      <div id="r-date" style="font-size:12px;color:var(--text-muted);margin-bottom:18px">—</div>

      <div id="r-alerts"></div>

      <!-- ★ 損益分析（含月份選擇）★ -->
      <div class="r-section" style="border:2px solid #b8a070;margin-bottom:18px">
        <h2>💰 月度損益分析</h2>

        <!-- 月份選擇 -->
        <div style="margin-bottom:16px">
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:8px">選擇月份</div>
          <div id="r-month-tabs" style="display:flex;flex-wrap:wrap;gap:6px"></div>
        </div>

        <!-- 費用輸入區 -->
        <div style="background:#fff8f0;border:1px solid #d4b070;border-radius:8px;padding:14px;margin-bottom:16px">
          <div style="font-size:11px;font-weight:800;color:#5c3610;margin-bottom:10px">
            ⚙️ <span id="r-cost-month-label">本月</span>固定費用設定
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;align-items:end">
            <div>
              <div style="font-size:10px;font-weight:700;color:var(--text-muted);margin-bottom:5px">🏠 租金（固定）</div>
              <div style="font-size:20px;font-weight:900;color:#5c3610">18,000 元</div>
              <div style="font-size:10px;color:var(--text-muted)">每月固定</div>
            </div>
            <div>
              <label for="r-salary" style="font-size:10px;font-weight:700;color:var(--text-muted);display:block;margin-bottom:5px">👤 人事薪資</label>
              <div style="display:flex;gap:4px;align-items:center">
                <input id="r-salary" type="number" min="0" step="1000" placeholder="0"
                  style="flex:1;padding:7px 9px;border:2px solid #c8a060;border-radius:6px;font-size:14px;font-weight:700;color:#0a0500;background:#fff;width:100%">
                <span style="font-size:11px;color:var(--text-muted);flex-shrink:0">元</span>
              </div>
            </div>
            <div>
              <label for="r-utilities" style="font-size:10px;font-weight:700;color:var(--text-muted);display:block;margin-bottom:5px">💡 水電費</label>
              <div style="display:flex;gap:4px;align-items:center">
                <input id="r-utilities" type="number" min="0" step="100" placeholder="0"
                  style="flex:1;padding:7px 9px;border:2px solid #c8a060;border-radius:6px;font-size:14px;font-weight:700;color:#0a0500;background:#fff;width:100%">
                <span style="font-size:11px;color:var(--text-muted);flex-shrink:0">元</span>
              </div>
            </div>
            <div>
              <label for="r-marketing" style="font-size:10px;font-weight:700;color:var(--text-muted);display:block;margin-bottom:5px">📣 行銷廣告費</label>
              <div style="display:flex;gap:4px;align-items:center">
                <input id="r-marketing" type="number" min="0" step="100" placeholder="0"
                  style="flex:1;padding:7px 9px;border:2px solid #c8a060;border-radius:6px;font-size:14px;font-weight:700;color:#0a0500;background:#fff;width:100%">
                <span style="font-size:11px;color:var(--text-muted);flex-shrink:0">元</span>
              </div>
            </div>
          </div>
          <div style="margin-top:10px;display:flex;gap:10px;align-items:center">
            <button onclick="window.saveCosts()"
              style="padding:7px 16px;background:#4a2800;color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:800;cursor:pointer;letter-spacing:0.5px">
              💾 儲存這個月的費用
            </button>
            <span id="r-cost-saved" style="font-size:11px;color:#145214;font-weight:700;display:none">✅ 已儲存</span>
          </div>
        </div>

        <!-- 損益結果 -->
        <div id="r-profit-detail">—</div>

        <!-- KPI 4格 -->
        <div class="r-kpi-grid" style="margin-top:16px">
          <div class="r-kpi r-hot">
            <div class="r-kpi-label">選月營業額</div>
            <div class="r-kpi-value" id="r-pl-revenue">—</div>
            <div class="r-kpi-sub" id="r-pl-revenue-sub">—</div>
          </div>
          <div class="r-kpi r-warn">
            <div class="r-kpi-label">固定支出合計</div>
            <div class="r-kpi-value" id="r-pl-costs">—</div>
            <div class="r-kpi-sub" id="r-pl-costs-sub">—</div>
          </div>
          <div class="r-kpi r-profit" id="r-pl-profit-card">
            <div class="r-kpi-label">淨利</div>
            <div class="r-kpi-value" id="r-pl-profit">—</div>
            <div class="r-kpi-sub" id="r-pl-profit-sub">—</div>
          </div>
          <div class="r-kpi">
            <div class="r-kpi-label">損益平衡日</div>
            <div class="r-kpi-value" id="r-pl-breakeven">—</div>
            <div class="r-kpi-sub" id="r-pl-breakeven-sub">—</div>
          </div>
        </div>
      </div>

      <!-- 今日 KPI（固定本月）-->
      <div class="r-kpi-grid" id="r-kpis" style="margin-bottom:18px">
        <div class="r-kpi r-hot">
          <div class="r-kpi-label">今日營業額</div>
          <div class="r-kpi-value" id="r-today-total">—</div>
          <div class="r-kpi-sub" id="r-today-sub">—</div>
        </div>
        <div class="r-kpi">
          <div class="r-kpi-label">今日客單價</div>
          <div class="r-kpi-value" id="r-today-avg">—</div>
          <div class="r-kpi-sub" id="r-today-avg-sub">—</div>
        </div>
        <div class="r-kpi r-green">
          <div class="r-kpi-label">本月累計</div>
          <div class="r-kpi-value" id="r-month-total">—</div>
          <div class="r-kpi-sub" id="r-month-sub">—</div>
        </div>
        <div class="r-kpi">
          <div class="r-kpi-label">近 7 天</div>
          <div class="r-kpi-value" id="r-week-total">—</div>
          <div class="r-kpi-sub" id="r-week-sub">—</div>
        </div>
      </div>

      <!-- 今日明細 -->
      <div class="r-section">
        <h2>📋 今日銷售明細</h2>
        <div id="r-today-table">—</div>
      </div>

      <!-- 趨勢 + 週銷量 -->
      <div class="r-two">
        <div class="r-section">
          <h2>📈 近 6 個月趨勢</h2>
          <div class="r-trend-wrap" id="r-trend">—</div>
          <div class="r-stat-row" id="r-trend-stats"></div>
        </div>
        <div class="r-section">
          <h2>📅 本月週銷量</h2>
          <div class="r-week-grid" id="r-weeks">—</div>
          <div style="margin-top:14px">
            <div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-bottom:8px">支付方式佔比</div>
            <div class="r-pay-row" id="r-pay">—</div>
          </div>
        </div>
      </div>

      <!-- 熱銷 + 回購客 -->
      <div class="r-two">
        <div class="r-section">
          <h2>🏆 熱銷豆料 TOP 10</h2>
          <div id="r-products">—</div>
        </div>
        <div class="r-section">
          <h2>🔁 回購客戶排行</h2>
          <div id="r-customers">—</div>
          <div class="r-stat-row" id="r-cust-stats"></div>
        </div>
      </div>

      <!-- 補貨建議 -->
      <div class="r-section">
        <h2>📦 補貨建議</h2>
        <div id="r-restock">—</div>
      </div>

      <!-- 執行清單 -->
      <div class="r-section">
        <h2>🎯 今日執行清單</h2>
        <div class="r-checklist" id="r-checks">—</div>
        <div id="r-ops" style="margin-top:12px">—</div>
      </div>
    `;
    app.appendChild(div);
  }

  /* ─────────────────────────────────
     3. 攔截 showPage（修 bug）
  ───────────────────────────────── */
  function patchShowPage() {
    const original = window.showPage;
    window.showPage = function (pageId) {
      // ★ 先把報告頁隱藏，不論目標是哪頁
      const rp = document.getElementById('page-report');
      if (rp) rp.style.display = 'none';

      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

      if (pageId === 'report') {
        document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
        if (rp) rp.style.display = 'block';
        const nb = document.getElementById('nav-btn-report');
        if (nb) nb.classList.add('active');
        renderReport();
      } else {
        original.call(this, pageId);
      }
    };

    window.renderReport = renderReport;
    window.saveCosts    = saveCosts;
    window.selectPLMonth = selectPLMonth;
  }

  /* ─────────────────────────────────
     4. 費用（每月獨立儲存）
  ───────────────────────────────── */
  function getAllCosts() {
    return JSON.parse(localStorage.getItem(COSTS_KEY) || '{}');
  }

  function getMonthCosts(m) {
    const all = getAllCosts();
    return { salary: 0, utilities: 0, marketing: 0, ...(all[m] || {}) };
  }

  function loadCostsToUI(m) {
    const c = getMonthCosts(m);
    const si = document.getElementById('r-salary');
    const ui = document.getElementById('r-utilities');
    const mi = document.getElementById('r-marketing');
    if (si) si.value = c.salary    || '';
    if (ui) ui.value = c.utilities || '';
    if (mi) mi.value = c.marketing || '';
    const label = document.getElementById('r-cost-month-label');
    if (label) label.textContent = m === today().slice(0,7) ? '本月' : m;
  }

  function saveCosts() {
    const salary    = parseInt(document.getElementById('r-salary')?.value)    || 0;
    const utilities = parseInt(document.getElementById('r-utilities')?.value) || 0;
    const marketing = parseInt(document.getElementById('r-marketing')?.value) || 0;
    const all = getAllCosts();
    all[_selectedPLMonth] = { salary, utilities, marketing, savedAt: new Date().toISOString() };
    localStorage.setItem(COSTS_KEY, JSON.stringify(all));
    const badge = document.getElementById('r-cost-saved');
    if (badge) { badge.style.display = 'inline'; setTimeout(() => badge.style.display = 'none', 2000); }
    renderPL(getSales()); // 只重算損益
  }

  function selectPLMonth(m) {
    _selectedPLMonth = m;
    // 更新 tab 樣式
    document.querySelectorAll('.r-pl-tab').forEach(t => {
      t.style.background = t.dataset.m === m ? '#4a2800' : '';
      t.style.color      = t.dataset.m === m ? '#fff' : '';
      t.style.borderColor= t.dataset.m === m ? '#4a2800' : '#c8b070';
      t.style.fontWeight = t.dataset.m === m ? '800' : '600';
    });
    loadCostsToUI(m);
    renderPL(getSales());
  }

  /* ─────────────────────────────────
     5. 工具函式
  ───────────────────────────────── */
  function getSales() { return JSON.parse(localStorage.getItem(SALES_KEY) || '[]'); }
  function today()    { return new Date().toISOString().slice(0,10); }
  function daysAgo(n) { const d=new Date(); d.setDate(d.getDate()-n); return d.toISOString().slice(0,10); }
  function fmt(n)     { return Number(n).toLocaleString('zh-TW') + ' 元'; }
  function monthKey(ds){ return ds.slice(0,7); }
  function payLabel(p){ return {cash:'現金',line:'Line Pay',jko:'全盈+Pay',transfer:'匯款'}[p]||p; }

  function daysInMonth(ym) {
    const [y,m] = ym.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }

  function analyze(sales) {
    const td = today();
    const thisM = monthKey(td);
    const d30 = daysAgo(30);

    const todaySales = sales.filter(s => s.date === td);
    const monthSales = sales.filter(s => s.date.startsWith(thisM));
    const weekSales  = sales.filter(s => s.date >= daysAgo(7));
    const recentSales= sales.filter(s => s.date >= d30);

    // Monthly map
    const mMap = {};
    sales.forEach(s => {
      const m = monthKey(s.date);
      if (!mMap[m]) mMap[m] = { t:0, c:0 };
      mMap[m].t += s.amount; mMap[m].c++;
    });
    const months6 = Object.entries(mMap).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);

    // Weekly
    const wMap = {W1:{t:0,c:0},W2:{t:0,c:0},W3:{t:0,c:0},W4:{t:0,c:0},W5:{t:0,c:0}};
    monthSales.forEach(s => {
      const w = 'W'+Math.min(5, Math.ceil(new Date(s.date).getDate()/7));
      wMap[w].t += s.amount; wMap[w].c++;
    });

    // Payment (this month)
    const payMap = {};
    monthSales.forEach(s => { payMap[s.pay] = (payMap[s.pay]||0)+s.amount; });

    // Products
    const prodMap = {};
    sales.forEach(s => {
      if (!s.products) return;
      s.products.split(/[、,，]/).forEach(p => {
        const name = p.trim().split(/[\s\d@*+.]/)[0];
        if (name.length>=2 && name.length<=7) prodMap[name]=(prodMap[name]||0)+1;
      });
    });
    const topProds = Object.entries(prodMap).sort((a,b)=>b[1]-a[1]).slice(0,10);

    // Repeat customers
    const custMap = {};
    sales.forEach(s => {
      if (!s.note) return;
      const m = s.note.match(/(.{2,10}?)(\d+)次回購/);
      if (m) { const n=m[1].trim(), c=+m[2]; if(c>(custMap[n]||0)) custMap[n]=c; }
    });
    const topCust = Object.entries(custMap).sort((a,b)=>b[1]-a[1]).slice(0,8);

    // Tags
    const tagCounts = {};
    recentSales.forEach(s => (s.tags||[]).forEach(t => tagCounts[t]=(tagCounts[t]||0)+1));

    // Alerts
    const alerts = [];
    todaySales.forEach(s => {
      if ((s.note||'').includes('忘了給贈品'))
        alerts.push({type:'danger',icon:'⚠️',title:'【立即處理】忘記給贈品',body:`${s.products}・${fmt(s.amount)}`});
      if ((s.products||'').includes('喀麥隆')||(s.note||'').includes('喀麥隆'))
        alerts.push({type:'warn',icon:'🔔',title:'喀麥隆今日被點名，確認庫存',body:`${s.products}｜${s.note||''}`});
    });
    if (!todaySales.length)
      alerts.push({type:'info',icon:'📭',title:'今日尚無銷售記錄',body:'請先至銷售記錄頁新增。'});
    else {
      const allRepeat=todaySales.every(s=>(s.tags||[]).some(t=>/回購|熟客/.test(t))||(/(回購|熟客)/).test(s.note||''));
      if (allRepeat) alerts.push({type:'success',icon:'🔥',title:`今日開門紅！${todaySales.length} 筆全回購客`,body:`客單價 ${fmt(Math.round(todaySales.reduce((a,s)=>a+s.amount,0)/todaySales.length))}`});
    }

    return {todaySales,monthSales,weekSales,recentSales,months6,mMap,wMap,payMap,topProds,topCust,tagCounts,alerts,td,thisM};
  }

  /* ─────────────────────────────────
     6. 渲染 — 主入口
  ───────────────────────────────── */
  function renderReport() {
    const sales = getSales();
    const d     = analyze(sales);
    const el    = id => document.getElementById(id);

    el('r-date').textContent = `${d.td} · 永安店 · ${sales.length.toLocaleString()} 筆歷史記錄`;

    // Alerts
    el('r-alerts').innerHTML = d.alerts.map(a =>
      `<div class="r-alert ${a.type}"><span style="font-size:16px;flex-shrink:0">${a.icon}</span><div><strong>${a.title}</strong>${a.body}</div></div>`
    ).join('');

    // 月份 tabs for P&L（取所有有資料的月份）
    const allMonths = Object.keys(d.mMap).sort().slice(-12); // 最近12個月
    const tabsEl = el('r-month-tabs');
    if (tabsEl) {
      tabsEl.innerHTML = allMonths.map(m => {
        const label = m.slice(5).replace(/^0/,'') + '月';
        const isSelected = m === _selectedPLMonth;
        return `<button class="r-pl-tab" data-m="${m}" onclick="window.selectPLMonth('${m}')"
          style="padding:5px 12px;border-radius:20px;border:1.5px solid #c8b070;font-size:12px;font-weight:600;cursor:pointer;
          background:${isSelected?'#4a2800':''};color:${isSelected?'#fff':''};font-weight:${isSelected?'800':'600'}">${label}</button>`;
      }).join('');
    }

    // 載入費用到 UI 並渲染損益
    loadCostsToUI(_selectedPLMonth);
    renderPL(sales, d);

    // Today KPIs
    const todayTotal = d.todaySales.reduce((a,s)=>a+s.amount,0);
    const todayCount = d.todaySales.length;
    const todayAvg   = todayCount ? Math.round(todayTotal/todayCount) : 0;
    const monthTotal = d.monthSales.reduce((a,s)=>a+s.amount,0);
    const weekTotal  = d.weekSales.reduce((a,s)=>a+s.amount,0);
    const w7Avg      = d.weekSales.length ? Math.round(weekTotal/d.weekSales.length) : 0;
    const diff       = todayAvg - w7Avg;

    el('r-today-total').textContent = fmt(todayTotal);
    el('r-today-sub').textContent   = `${todayCount} 筆`;
    el('r-today-avg').textContent   = fmt(todayAvg);
    el('r-today-avg-sub').innerHTML = w7Avg ? `vs 近7天均 ${fmt(w7Avg)} <span style="color:${diff>=0?'#145214':'#8b0000'};font-weight:700">${diff>=0?'↑':'↓'}${Math.abs(Math.round((diff/(w7Avg||1))*100))}%</span>` : '—';

    const last2m = d.months6.slice(-2);
    const mom    = last2m.length===2 ? Math.round((last2m[1][1].t-last2m[0][1].t)/(last2m[0][1].t||1)*100) : 0;
    el('r-month-total').textContent = fmt(monthTotal);
    el('r-month-sub').innerHTML     = `${d.monthSales.length}筆 <span style="color:${mom>=0?'#145214':'#8b0000'};font-weight:700">${mom>=0?'↑':'↓'}${Math.abs(mom)}% 月比</span>`;
    el('r-week-total').textContent  = fmt(weekTotal);
    el('r-week-sub').textContent    = `${d.weekSales.length} 筆 · 近7天`;

    renderTodayTable(d,el);
    renderTrend(d,el);
    renderWeeks(d,el);
    renderProducts(d,el);
    renderCustomers(d,el);
    renderRestock(d,el);
    renderChecklist(d,el);
  }

  /* ─────────────────────────────────
     7. 損益分析渲染
  ───────────────────────────────── */
  function renderPL(sales, d_cache) {
    const el = id => document.getElementById(id);
    const m  = _selectedPLMonth;
    const c  = getMonthCosts(m);

    // 計算選月營業額
    const mSales     = sales.filter(s => s.date.startsWith(m));
    const revenue    = mSales.reduce((a,s)=>a+s.amount,0);
    const totalCosts = FIXED_RENT + c.salary + c.utilities + c.marketing;
    const netProfit  = revenue - totalCosts;

    // 計算損益平衡日
    const dim      = daysInMonth(m);
    const isThisM  = m === today().slice(0,7);
    const daysPassed = isThisM ? new Date().getDate() : dim; // 歷史月份視為整月
    const dailyAvg = daysPassed ? Math.round(revenue/daysPassed) : 0;
    const breakEven = totalCosts && dailyAvg ? Math.ceil(totalCosts/dailyAvg) : 0;
    const projectedRevenue = isThisM ? Math.round(dailyAvg * dim) : revenue;
    const projectedProfit  = projectedRevenue - totalCosts;
    const netRate  = revenue ? Math.round(netProfit/revenue*100) : 0;

    // 月份 label
    const isCurrentMonth = isThisM;
    const mLabel = isCurrentMonth ? '本月' : m;

    // 付款明細 for this month
    const payMap = {};
    mSales.forEach(s => { payMap[s.pay] = (payMap[s.pay]||0)+s.amount; });

    const profitColor = netProfit >= 0 ? '#145214' : '#8b0000';

    // Detail table
    if (el('r-profit-detail')) el('r-profit-detail').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div>
          <table style="font-size:12px;width:100%">
            <tr style="border-bottom:1px solid #e8d5b0">
              <td style="padding:6px 4px;color:var(--text-muted);font-weight:700" colspan="2">📅 ${mLabel} 收入（${mSales.length} 筆）</td>
            </tr>
            <tr><td style="padding:5px 4px;color:var(--text-muted)">　現金</td><td style="text-align:right;font-weight:700">${fmt(payMap.cash||0)}</td></tr>
            <tr><td style="padding:5px 4px;color:var(--text-muted)">　Line Pay</td><td style="text-align:right;font-weight:700">${fmt(payMap.line||0)}</td></tr>
            <tr><td style="padding:5px 4px;color:var(--text-muted)">　全盈+Pay</td><td style="text-align:right;font-weight:700">${fmt(payMap.jko||0)}</td></tr>
            <tr><td style="padding:5px 4px;color:var(--text-muted)">　其他</td><td style="text-align:right;font-weight:700">${fmt((payMap.transfer||0)+(payMap.other||0))}</td></tr>
            <tr style="border-top:2px solid #c8b070;background:#fffbf0">
              <td style="padding:7px 4px;font-weight:800;color:#145214">營業額合計</td>
              <td style="text-align:right;font-weight:900;font-size:15px;color:#145214">${fmt(revenue)}</td>
            </tr>
            <tr style="border-top:1px solid #e8d5b0">
              <td style="padding:6px 4px;color:#8b0000;font-weight:700" colspan="2">📤 支出明細</td>
            </tr>
            <tr><td style="padding:5px 4px;color:#8b0000">　🏠 租金</td><td style="text-align:right;color:#8b0000;font-weight:700">-${fmt(FIXED_RENT)}</td></tr>
            <tr style="background:${c.salary?'':'#fff8f8'}">
              <td style="padding:5px 4px;color:#8b0000">　👤 人事薪資</td>
              <td style="text-align:right;color:#8b0000;font-weight:700">${c.salary ? '-'+fmt(c.salary) : '<span style="color:#c8a060">未填</span>'}</td>
            </tr>
            <tr style="background:${c.utilities?'':'#fff8f8'}">
              <td style="padding:5px 4px;color:#8b0000">　💡 水電費</td>
              <td style="text-align:right;color:#8b0000;font-weight:700">${c.utilities ? '-'+fmt(c.utilities) : '<span style="color:#c8a060">未填</span>'}</td>
            </tr>
            <tr style="background:${c.marketing?'':'#fff8f8'}">
              <td style="padding:5px 4px;color:#8b0000">　📣 行銷廣告費</td>
              <td style="text-align:right;color:#8b0000;font-weight:700">${c.marketing ? '-'+fmt(c.marketing) : '<span style="color:#c8a060">未填</span>'}</td>
            </tr>
            <tr style="border-top:3px solid #4a2800;background:#fff8f0">
              <td style="padding:8px 4px;font-weight:900;font-size:14px;color:${profitColor}">💰 淨利</td>
              <td style="text-align:right;font-weight:900;font-size:18px;color:${profitColor}">${netProfit>=0?'+':''}${fmt(netProfit)}</td>
            </tr>
          </table>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <div style="background:${breakEven && daysPassed>=breakEven?'#e8f5e9':'#fff8f0'};border:1.5px solid ${breakEven && daysPassed>=breakEven?'#a5d6a7':'#c8b070'};border-radius:8px;padding:12px">
            <div style="font-size:10px;color:var(--text-muted);font-weight:700">📊 損益平衡日</div>
            <div style="font-size:28px;font-weight:900;color:${breakEven && daysPassed>=breakEven?'#145214':'#4a2800'}">${breakEven || '—'} 日</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:3px">${
              !breakEven ? '請填入費用後計算' :
              isCurrentMonth ?
                (daysPassed>=breakEven ? `✅ 已過損益點！（第${daysPassed}天）` : `⏳ 還差 ${breakEven-daysPassed} 天（目前第${daysPassed}天）`) :
                (dim>=breakEven ? `✅ ${m} 當月有過損益點` : `❌ ${m} 當月未過損益點`)
            }</div>
          </div>
          <div style="background:#f8f5ef;border:1.5px solid #c8b070;border-radius:8px;padding:12px">
            <div style="font-size:10px;color:var(--text-muted);font-weight:700">${isCurrentMonth?'📈 月底預估淨利':'📋 當月實際淨利'}</div>
            <div style="font-size:22px;font-weight:900;color:${projectedProfit>=0?'#145214':'#8b0000'}">${projectedProfit>=0?'+':''}${fmt(projectedProfit)}</div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:3px">${isCurrentMonth?`日均 ${fmt(dailyAvg)} × ${dim}天 - 固定費用`:`完整 ${dim} 天 - 固定費用`}</div>
          </div>
          <div style="background:#f8f5ef;border:1.5px solid #c8b070;border-radius:8px;padding:12px">
            <div style="font-size:10px;color:var(--text-muted);font-weight:700">📉 淨利率</div>
            <div style="font-size:22px;font-weight:900;color:${netRate>=0?'#145214':'#8b0000'}">${netRate}%</div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:3px">淨利 ÷ 營業額</div>
          </div>
        </div>
      </div>`;

    // KPI 4格更新
    if (el('r-pl-revenue'))  { el('r-pl-revenue').textContent  = fmt(revenue);  el('r-pl-revenue-sub').textContent = `${mSales.length} 筆・日均 ${fmt(dailyAvg)}`; }
    if (el('r-pl-costs'))    { el('r-pl-costs').textContent    = fmt(totalCosts); el('r-pl-costs-sub').innerHTML = `租${fmt(FIXED_RENT)}・薪${fmt(c.salary)}・水電${fmt(c.utilities)}・廣告${fmt(c.marketing)}`; }
    if (el('r-pl-profit'))   {
      el('r-pl-profit').textContent = (netProfit>=0?'+':'')+fmt(netProfit);
      el('r-pl-profit').style.color = profitColor;
      el('r-pl-profit-sub').innerHTML = `淨利率 <strong>${netRate}%</strong>`;
    }
    if (el('r-pl-breakeven'))  { el('r-pl-breakeven').textContent = breakEven ? breakEven+'日' : '—'; el('r-pl-breakeven-sub').textContent = breakEven ? (isCurrentMonth ? `目前第${daysPassed}天` : `共${dim}天`) : '填費用後計算'; }
  }

  /* ── Today Table ── */
  function renderTodayTable(d,el) {
    if (!d.todaySales.length) { el('r-today-table').innerHTML='<p style="color:var(--text-muted);font-size:12px;padding:8px 0">今日尚無記錄</p>'; return; }
    const rows=d.todaySales.map((s,i)=>{
      const tags=(s.tags||[]).map(t=>`<span style="font-size:10px;padding:1px 7px;border-radius:8px;background:#e8f5e9;color:#1b5e20;font-weight:700">${t}</span>`).join(' ');
      return `<tr><td>${i+1}</td><td style="font-weight:700">${s.products||'—'}</td><td>${payLabel(s.pay)}</td><td>${tags||'—'}</td><td style="font-size:11px;color:var(--text-muted);max-width:180px">${s.note||'—'}</td><td class="r-amt">${s.amount.toLocaleString()}</td></tr>`;
    }).join('');
    const total=d.todaySales.reduce((a,s)=>a+s.amount,0);
    el('r-today-table').innerHTML=`<table><thead><tr><th>#</th><th>商品</th><th>付款</th><th>標籤</th><th>備註</th><th style="text-align:right">金額</th></tr></thead><tbody>${rows}<tr class="r-total"><td colspan="5" style="padding:8px;font-weight:900">今日合計</td><td class="r-amt" style="font-size:15px">${total.toLocaleString()} 元</td></tr></tbody></table>`;
  }

  /* ── Trend ── */
  function renderTrend(d,el) {
    const months=d.months6; if(!months.length) return;
    const maxV=Math.max(...months.map(m=>m[1].t),1);
    el('r-trend').innerHTML=months.map(([m,v])=>{
      const h=Math.max(6,Math.round(v.t/maxV*100));
      const isBest=v.t===maxV,isCurr=m===d.thisM;
      const cls=isCurr?'curr':isBest?'best':'';
      const amtStr=v.t>=10000?(v.t/10000).toFixed(1)+'萬':v.t.toLocaleString();
      return `<div class="r-tmonth"><div class="r-tbar ${cls}" style="height:${h}px"><span class="r-tval">${amtStr}</span></div><div class="r-tlabel">${m.slice(5).replace(/^0/,'')}月${isBest?' 🏆':''}</div><div class="r-tamt">${v.c}筆</div></div>`;
    }).join('');
    const totals=months.map(m=>m[1].t);
    const avg=Math.round(totals.reduce((a,b)=>a+b,0)/totals.length);
    const max=Math.max(...totals);
    const last2=months.slice(-2);
    const growth=last2.length===2?Math.round((last2[1][1].t-last2[0][1].t)/(last2[0][1].t||1)*100):0;
    el('r-trend-stats').innerHTML=`
      <div class="r-stat"><div class="r-stat-label">月均</div><div class="r-stat-val">${(avg/10000).toFixed(1)}萬</div></div>
      <div class="r-stat"><div class="r-stat-label">最高月</div><div class="r-stat-val">${(max/10000).toFixed(1)}萬</div></div>
      <div class="r-stat"><div class="r-stat-label">月增率</div><div class="r-stat-val" style="color:${growth>=0?'#145214':'#8b0000'}">${growth>=0?'↑':'↓'}${Math.abs(growth)}%</div></div>`;
  }

  /* ── Weeks ── */
  function renderWeeks(d,el) {
    const currW=Math.min(5,Math.ceil(new Date(d.td).getDate()/7));
    el('r-weeks').innerHTML=Object.entries(d.wMap).filter(([,v])=>v.t>0).map(([w,v])=>{
      const wNum=+w[1],isCurr=wNum===currW;
      const s1=(wNum-1)*7+1,e1=Math.min(wNum*7,31);
      return `<div class="r-week ${isCurr?'curr':''}"><div class="r-week-name">${w}（${s1}-${e1}日）${isCurr?'◀':''}</div><div class="r-week-amt">${v.t.toLocaleString()} 元</div><div class="r-week-cnt">${v.c}筆・均${v.c?Math.round(v.t/v.c).toLocaleString():0}元</div></div>`;
    }).join('')||'<p style="color:var(--text-muted);font-size:12px">本月尚無資料</p>';
    const payTotal=Object.values(d.payMap).reduce((a,b)=>a+b,0)||1;
    const payColors={cash:'#4a2800',line:'#145214',jko:'#0d47a1',transfer:'#4a148c'};
    el('r-pay').innerHTML=Object.entries(d.payMap).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{
      const pct=Math.round(v/payTotal*100);
      return `<div class="r-pay-line"><div class="r-pay-name">${payLabel(k)}</div><div class="r-pay-bar"><div class="r-pay-fill" style="width:${pct}%;background:${payColors[k]||'#4a2800'}"></div></div><div class="r-pay-pct">${pct}%</div></div>`;
    }).join('')||'—';
  }

  /* ── Products ── */
  function renderProducts(d,el) {
    const max=d.topProds[0]?.[1]||1;
    el('r-products').innerHTML=d.topProds.map(([name,cnt],i)=>{
      const pct=Math.round(cnt/max*100);
      return `<div class="r-prod-item"><div class="r-rank ${i<3?'top':''}">${i+1}</div><div style="flex:1"><div class="r-pname">${name}</div><div class="r-pbar"><div class="r-pbar-fill" style="width:${pct}%"></div></div></div><div class="r-pcount">${cnt}筆</div></div>`;
    }).join('')||'—';
  }

  /* ── Customers ── */
  function renderCustomers(d,el) {
    el('r-customers').innerHTML=d.topCust.map(([name,cnt],i)=>
      `<div class="r-cust-item ${i<2?'vip':''}"><div class="r-cust-count">${cnt}</div><div><div class="r-cust-name">${i===0?'👑 ':''}${name}</div><div class="r-cust-pref">${cnt}次回購</div></div></div>`
    ).join('')||'<p style="color:var(--text-muted);font-size:12px">無回購記錄</p>';
    const tc=d.tagCounts;
    el('r-cust-stats').innerHTML=`
      <div class="r-stat"><div class="r-stat-label">回購客(30天)</div><div class="r-stat-val" style="color:#145214">${tc['回購客']||0}</div></div>
      <div class="r-stat"><div class="r-stat-label">新客(30天)</div><div class="r-stat-val" style="color:#0d47a1">${tc['新客']||0}</div></div>
      <div class="r-stat"><div class="r-stat-label">磨粉需求</div><div class="r-stat-val" style="color:#e65100">${tc['磨粉']||0}</div></div>`;
  }

  /* ── Restock ── */
  function renderRestock(d,el) {
    const top3=d.topProds.slice(0,3).map(([n])=>n);
    el('r-restock').innerHTML=`
      <div class="r-rec urgent"><div class="r-rec-icon">🔔</div><div><div class="r-rec-title">喀麥隆 — 今日客戶點名</div><div class="r-rec-body">葉老師 B2B 固定採購（0956-126108）。請確認庫存。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">🥇</div><div><div class="r-rec-title">${top3[0]||'耶加雪菲'} — 長期 No.1，永遠不能斷貨</div><div class="r-rec-body">每天多筆，建議維持 2 週以上庫存。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">🥈</div><div><div class="r-rec-title">${top3[1]||'宏都拉斯'} — 週末備足</div><div class="r-rec-body">週末銷量約平日 1.5 倍，週五前確認庫存。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">💰</div><div><div class="r-rec-title">${top3[2]||'藝妓'} — 高單價主力</div><div class="r-rec-body">各系列皆有死忠客，最高毛利品項。</div></div></div>`;
  }

  /* ── Checklist ── */
  function renderChecklist(d,el) {
    const allNotes=d.todaySales.map(s=>s.note||'').join(' ');
    const checks=[];
    if(allNotes.includes('忘了給贈品')) checks.push({type:'urgent',s:'【立即】',t:'補給今日回購客的贈品'});
    if(d.todaySales.some(s=>(s.products||'').includes('喀麥隆')||(s.note||'').includes('喀麥隆'))) checks.push({type:'warn',s:'【今日】',t:'確認喀麥隆庫存量'});
    checks.push({type:'warn',s:'【本週】',t:'聯繫蔡先生談合作 ernie7799@hotmail.com'});
    checks.push({type:'',s:'【本週】',t:'補登本月水電費與人事薪資'});
    checks.push({type:'',s:'【本月】',t:'追蹤葉老師下次採購（0956-126108）'});
    checks.push({type:'',s:'【本月】',t:'規劃最高回購客 VIP 里程碑禮遇'});
    el('r-checks').innerHTML=checks.map(c=>
      `<div class="r-check ${c.type}" onclick="this.querySelector('.r-check-box').classList.toggle('done')" style="cursor:pointer">
        <div class="r-check-box"></div><div class="r-check-text"><strong>${c.s}</strong>${c.t}</div>
      </div>`
    ).join('');
    el('r-ops').innerHTML=`
      <div class="r-rec info"><div class="r-rec-icon">📬</div><div><div class="r-rec-title">蔡先生潛在 B2B 合作</div><div class="r-rec-body">ernie7799@hotmail.com · 5月初表示有意談批發合作。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">🌱</div><div><div class="r-rec-title">新客轉化 — 初購組合包</div><div class="r-rec-body">新客以濾掛切入，建議設計耶加+宏都各100克組合。</div></div></div>`;
  }

})();
