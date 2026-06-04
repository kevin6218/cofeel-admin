/* ═══════════════════════════════════════════════════
   COFeel 凱飛 — 每日報告頁注入腳本 v2
   在 index.html </body> 前加：
   <script src="report.js" defer></script>
═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  const SALES_KEY    = 'cf_sales';
  const COSTS_KEY    = 'cf_fixed_costs';
  const FIXED_RENT   = 18000; // 租金固定每月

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
     1. Sidebar 注入「每日報告」按鈕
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

      <!-- 固定費用設定 -->
      <div class="r-section" style="background:#fff8f0;border:2px solid #e8b860;margin-bottom:18px">
        <h2 style="color:#7a4f1e!important">⚙️ 月度固定費用設定</h2>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;align-items:end">
          <div>
            <label style="font-size:11px;font-weight:700;color:var(--text-muted);display:block;margin-bottom:6px">🏠 租金（固定）</label>
            <div style="font-size:22px;font-weight:900;color:#7a4f1e">18,000 元</div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:2px">每月固定支出</div>
          </div>
          <div>
            <label for="r-salary" style="font-size:11px;font-weight:700;color:var(--text-muted);display:block;margin-bottom:6px">👤 本月人事薪資</label>
            <div style="display:flex;gap:6px;align-items:center">
              <input id="r-salary" type="number" min="0" step="1000" placeholder="本月金額"
                style="flex:1;padding:8px 10px;border:2px solid #d4b070;border-radius:6px;font-size:14px;font-weight:700;color:#1a0e00;background:#fff">
              <span style="font-size:12px;color:var(--text-muted)">元</span>
            </div>
          </div>
          <div>
            <label for="r-utilities" style="font-size:11px;font-weight:700;color:var(--text-muted);display:block;margin-bottom:6px">💡 本月水電費</label>
            <div style="display:flex;gap:6px;align-items:center">
              <input id="r-utilities" type="number" min="0" step="100" placeholder="本月金額"
                style="flex:1;padding:8px 10px;border:2px solid #d4b070;border-radius:6px;font-size:14px;font-weight:700;color:#1a0e00;background:#fff">
              <span style="font-size:12px;color:var(--text-muted)">元</span>
            </div>
          </div>
        </div>
        <div style="margin-top:12px;display:flex;gap:10px;align-items:center">
          <button onclick="window.saveCosts()"
            style="padding:8px 18px;background:#7a4f1e;color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:800;cursor:pointer">
            💾 儲存費用設定
          </button>
          <span id="r-cost-saved" style="font-size:11px;color:#2e7d32;display:none">✅ 已儲存</span>
        </div>
      </div>

      <div id="r-alerts"></div>

      <!-- KPI 4格 -->
      <div class="r-kpi-grid" id="r-kpis">
        <div class="r-kpi r-hot">
          <div class="r-kpi-label">今日營業額</div>
          <div class="r-kpi-value" id="r-today-total">—</div>
          <div class="r-kpi-sub" id="r-today-sub">—</div>
        </div>
        <div class="r-kpi r-green">
          <div class="r-kpi-label">本月累計</div>
          <div class="r-kpi-value" id="r-month-total">—</div>
          <div class="r-kpi-sub" id="r-month-sub">—</div>
        </div>
        <div class="r-kpi r-warn" id="r-kpi-cost-card">
          <div class="r-kpi-label">本月固定支出</div>
          <div class="r-kpi-value" id="r-cost-total">—</div>
          <div class="r-kpi-sub" id="r-cost-sub">—</div>
        </div>
        <div class="r-kpi r-profit" id="r-kpi-profit-card">
          <div class="r-kpi-label">本月預估淨利</div>
          <div class="r-kpi-value" id="r-profit">—</div>
          <div class="r-kpi-sub" id="r-profit-sub">—</div>
        </div>
      </div>

      <!-- 損益分析 -->
      <div class="r-section" id="r-profit-section">
        <h2>💰 本月損益分析</h2>
        <div id="r-profit-detail">—</div>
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
     3. 攔截 showPage — 修正切換 bug
  ───────────────────────────────── */
  function patchShowPage() {
    const original = window.showPage;
    window.showPage = function (pageId) {
      // ★ 關鍵修復：先把報告頁隱藏，不管目標是哪個頁面
      const rp = document.getElementById('page-report');
      if (rp) rp.style.display = 'none';

      // 移除所有 nav-btn active
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

      if (pageId === 'report') {
        // 隱藏所有 .page
        document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
        if (rp) rp.style.display = 'block';
        const nb = document.getElementById('nav-btn-report');
        if (nb) nb.classList.add('active');
        loadCosts();   // 先讀費用設定
        renderReport();
      } else {
        original.call(this, pageId);
      }
    };

    window.renderReport = renderReport;
    window.saveCosts   = saveCosts;
  }

  /* ─────────────────────────────────
     4. 費用設定（localStorage）
  ───────────────────────────────── */
  function loadCosts() {
    const c = JSON.parse(localStorage.getItem(COSTS_KEY) || '{}');
    const si = document.getElementById('r-salary');
    const ui = document.getElementById('r-utilities');
    if (si && c.salary)    si.value = c.salary;
    if (ui && c.utilities) ui.value = c.utilities;
  }

  function saveCosts() {
    const salary    = parseInt(document.getElementById('r-salary')?.value)    || 0;
    const utilities = parseInt(document.getElementById('r-utilities')?.value) || 0;
    localStorage.setItem(COSTS_KEY, JSON.stringify({ salary, utilities, savedAt: new Date().toISOString() }));
    const badge = document.getElementById('r-cost-saved');
    if (badge) { badge.style.display = 'inline'; setTimeout(() => badge.style.display = 'none', 2000); }
    renderReport(); // 重新渲染
  }

  function getCosts() {
    const c = JSON.parse(localStorage.getItem(COSTS_KEY) || '{}');
    return {
      rent:      FIXED_RENT,
      salary:    parseInt(c.salary)    || 0,
      utilities: parseInt(c.utilities) || 0,
    };
  }

  /* ─────────────────────────────────
     5. 資料分析
  ───────────────────────────────── */
  function getSales() { return JSON.parse(localStorage.getItem(SALES_KEY) || '[]'); }
  function today()    { return new Date().toISOString().slice(0,10); }
  function daysAgo(n) { const d=new Date(); d.setDate(d.getDate()-n); return d.toISOString().slice(0,10); }
  function fmt(n)     { return Number(n).toLocaleString('zh-TW') + ' 元'; }
  function monthKey(ds){ return ds.slice(0,7); }
  function payLabel(p){ return {cash:'現金',line:'Line Pay',jko:'全盈+Pay',transfer:'匯款'}[p]||p; }

  function analyze(sales) {
    const td = today();
    const thisM = monthKey(td);
    const d30 = daysAgo(30);

    const todaySales = sales.filter(s => s.date === td);
    const monthSales = sales.filter(s => s.date.startsWith(thisM));
    const weekSales  = sales.filter(s => s.date >= daysAgo(7));
    const recentSales= sales.filter(s => s.date >= d30);

    // Monthly map (last 6 months)
    const mMap = {};
    sales.forEach(s => {
      const m = monthKey(s.date);
      if (!mMap[m]) mMap[m] = { t:0, c:0 };
      mMap[m].t += s.amount; mMap[m].c++;
    });
    const months6 = Object.entries(mMap).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);

    // Weekly (this month)
    const wMap = {W1:{t:0,c:0},W2:{t:0,c:0},W3:{t:0,c:0},W4:{t:0,c:0},W5:{t:0,c:0}};
    monthSales.forEach(s => {
      const w = 'W'+Math.min(5, Math.ceil(new Date(s.date).getDate()/7));
      wMap[w].t += s.amount; wMap[w].c++;
    });

    // Payment breakdown (this month)
    const payMap = {};
    monthSales.forEach(s => { payMap[s.pay] = (payMap[s.pay]||0)+s.amount; });

    // Top products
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

    // Tag counts
    const tagCounts = {};
    recentSales.forEach(s => (s.tags||[]).forEach(t => tagCounts[t]=(tagCounts[t]||0)+1));

    // Alerts
    const alerts = [];
    todaySales.forEach(s => {
      if ((s.note||'').includes('忘了給贈品'))
        alerts.push({type:'danger',icon:'⚠️',title:'【立即處理】忘記給贈品',body:`${s.products}・${fmt(s.amount)} — 下次補送`});
      if ((s.products||'').includes('喀麥隆')||(s.note||'').includes('喀麥隆'))
        alerts.push({type:'warn',icon:'🔔',title:'喀麥隆今日被點名，確認庫存',body:`${s.products}｜${s.note||''}`});
    });
    if (!todaySales.length)
      alerts.push({type:'info',icon:'📭',title:'今日尚無銷售記錄',body:'請先至銷售記錄頁新增。'});
    else {
      const allRepeat = todaySales.every(s=>(s.tags||[]).some(t=>/回購|熟客/.test(t))||(/(回購|熟客)/).test(s.note||''));
      if (allRepeat) alerts.push({type:'success',icon:'🔥',title:`今日開門紅！${todaySales.length} 筆全回購客`,body:`客單價 ${fmt(Math.round(todaySales.reduce((a,s)=>a+s.amount,0)/todaySales.length))}`});
    }

    return {todaySales,monthSales,weekSales,recentSales,months6,wMap,payMap,topProds,topCust,tagCounts,alerts,td,thisM};
  }

  /* ─────────────────────────────────
     6. 渲染
  ───────────────────────────────── */
  function renderReport() {
    const sales = getSales();
    const d     = analyze(sales);
    const costs = getCosts();
    const el    = id => document.getElementById(id);

    el('r-date').textContent = `${d.td} · 永安店 · ${sales.length.toLocaleString()} 筆歷史記錄`;

    // Alerts
    el('r-alerts').innerHTML = d.alerts.map(a =>
      `<div class="r-alert ${a.type}"><span style="font-size:16px;flex-shrink:0">${a.icon}</span><div><strong>${a.title}</strong>${a.body}</div></div>`
    ).join('');

    // Totals
    const todayTotal = d.todaySales.reduce((a,s)=>a+s.amount,0);
    const monthTotal = d.monthSales.reduce((a,s)=>a+s.amount,0);
    const totalCosts = costs.rent + costs.salary + costs.utilities;
    const netProfit  = monthTotal - totalCosts;
    const daysInMonth= new Date(new Date().getFullYear(), new Date().getMonth()+1, 0).getDate();
    const daysPassed = new Date().getDate();
    const dailyAvg   = daysPassed ? Math.round(monthTotal/daysPassed) : 0;
    const projectedRevenue = Math.round(dailyAvg * daysInMonth);
    const projectedProfit  = projectedRevenue - totalCosts;
    const breakEven  = totalCosts && dailyAvg ? Math.ceil(totalCosts/dailyAvg) : 0;

    el('r-today-total').textContent = fmt(todayTotal);
    el('r-today-sub').textContent   = `${d.todaySales.length} 筆`;

    el('r-month-total').textContent = fmt(monthTotal);
    el('r-month-sub').innerHTML     = `${d.monthSales.length}筆・日均${fmt(dailyAvg)}`;

    el('r-cost-total').textContent  = fmt(totalCosts);
    el('r-cost-sub').innerHTML      = `租${fmt(costs.rent)}・薪${fmt(costs.salary)}・水電${fmt(costs.utilities)}`;

    const profitColor = netProfit >= 0 ? '#2e7d32' : '#c62828';
    el('r-profit').style.color = profitColor;
    el('r-profit').textContent = (netProfit >= 0 ? '+' : '') + fmt(netProfit);
    el('r-profit-sub').innerHTML = breakEven
      ? `損益平衡需 <strong>${breakEven} 天</strong>（已過${daysPassed}天）`
      : '請填入薪資和水電';

    // Profit Detail
    el('r-profit-detail').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div>
          <table style="font-size:12px">
            <tr><td style="padding:5px 0;color:var(--text-muted)">本月營業額</td><td style="text-align:right;font-weight:800;color:#2e7d32">${fmt(monthTotal)}</td></tr>
            <tr><td style="padding:5px 0;color:var(--text-muted)">　└ 現金</td><td style="text-align:right">${fmt(d.payMap.cash||0)}</td></tr>
            <tr><td style="padding:5px 0;color:var(--text-muted)">　└ Line Pay</td><td style="text-align:right">${fmt(d.payMap.line||0)}</td></tr>
            <tr><td style="padding:5px 0;color:var(--text-muted)">　└ 全盈+Pay</td><td style="text-align:right">${fmt(d.payMap.jko||0)}</td></tr>
            <tr style="border-top:2px solid #d4b070"><td style="padding:6px 0;color:#c62828;font-weight:700">(-) 租金</td><td style="text-align:right;color:#c62828;font-weight:700">-${fmt(costs.rent)}</td></tr>
            <tr><td style="padding:5px 0;color:#c62828;font-weight:700">(-) 人事薪資</td><td style="text-align:right;color:#c62828;font-weight:700">${costs.salary ? '-'+fmt(costs.salary) : '<span style="color:var(--text-muted)">未填</span>'}</td></tr>
            <tr><td style="padding:5px 0;color:#c62828;font-weight:700">(-) 水電費</td><td style="text-align:right;color:#c62828;font-weight:700">${costs.utilities ? '-'+fmt(costs.utilities) : '<span style="color:var(--text-muted)">未填</span>'}</td></tr>
            <tr style="border-top:3px solid #7a4f1e">
              <td style="padding:8px 0;font-weight:900;font-size:14px;color:${profitColor}">本月淨利</td>
              <td style="text-align:right;font-weight:900;font-size:16px;color:${profitColor}">${netProfit>=0?'+':''}${fmt(netProfit)}</td>
            </tr>
          </table>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <div style="background:${breakEven && daysPassed >= breakEven ? '#e8f5e9' : '#fff8f0'};border:1px solid ${breakEven && daysPassed >= breakEven ? '#a5d6a7' : '#d4b070'};border-radius:8px;padding:12px">
            <div style="font-size:11px;color:var(--text-muted);font-weight:700">損益平衡日</div>
            <div style="font-size:24px;font-weight:900;color:${breakEven && daysPassed >= breakEven ? '#2e7d32' : '#7a4f1e'}">${breakEven || '—'} 日</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:3px">${breakEven && daysPassed >= breakEven ? '✅ 已過損益點！' : breakEven ? `還差 ${breakEven-daysPassed} 天` : '請填入費用'}</div>
          </div>
          <div style="background:#f8f5ef;border:1px solid #d4b070;border-radius:8px;padding:12px">
            <div style="font-size:11px;color:var(--text-muted);font-weight:700">月底預估淨利</div>
            <div style="font-size:20px;font-weight:900;color:${projectedProfit>=0?'#2e7d32':'#c62828'}">${projectedProfit>=0?'+':''}${fmt(projectedProfit)}</div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:3px">日均×${daysInMonth}天 - 固定費用</div>
          </div>
          <div style="background:#f8f5ef;border:1px solid #d4b070;border-radius:8px;padding:12px">
            <div style="font-size:11px;color:var(--text-muted);font-weight:700">淨利率（本月實際）</div>
            <div style="font-size:20px;font-weight:900;color:#7a4f1e">${monthTotal ? Math.round(netProfit/monthTotal*100) : 0}%</div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:3px">淨利 ÷ 營業額</div>
          </div>
        </div>
      </div>
    `;

    renderTodayTable(d,el);
    renderTrend(d,el);
    renderWeeks(d,el);
    renderProducts(d,el);
    renderCustomers(d,el);
    renderRestock(d,el);
    renderChecklist(d,el);
  }

  /* ── Today Table ── */
  function renderTodayTable(d,el) {
    if (!d.todaySales.length) { el('r-today-table').innerHTML='<p style="color:var(--text-muted);font-size:12px;padding:8px 0">今日尚無記錄</p>'; return; }
    const rows = d.todaySales.map((s,i)=>{
      const tags=(s.tags||[]).map(t=>`<span style="font-size:10px;padding:1px 7px;border-radius:8px;background:#e8f5e9;color:#2e7d32;font-weight:700">${t}</span>`).join(' ');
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
      const isBest=v.t===maxV, isCurr=m===d.thisM;
      const cls=isCurr?'curr':isBest?'best':'';
      const label=m.slice(5).replace(/^0/,'')+' 月';
      const amtStr=v.t>=10000?(v.t/10000).toFixed(1)+'萬':v.t.toLocaleString();
      return `<div class="r-tmonth"><div class="r-tbar ${cls}" style="height:${h}px"><span class="r-tval">${amtStr}</span></div><div class="r-tlabel">${label}${isBest?' 🏆':''}</div><div class="r-tamt">${v.c}筆</div></div>`;
    }).join('');
    const totals=months.map(m=>m[1].t);
    const avg=Math.round(totals.reduce((a,b)=>a+b,0)/totals.length);
    const max=Math.max(...totals);
    const last2=months.slice(-2);
    const growth=last2.length===2?Math.round((last2[1][1].t-last2[0][1].t)/(last2[0][1].t||1)*100):0;
    el('r-trend-stats').innerHTML=`
      <div class="r-stat"><div class="r-stat-label">月均</div><div class="r-stat-val">${(avg/10000).toFixed(1)}萬</div></div>
      <div class="r-stat"><div class="r-stat-label">最高月</div><div class="r-stat-val">${(max/10000).toFixed(1)}萬</div></div>
      <div class="r-stat"><div class="r-stat-label">月增率</div><div class="r-stat-val" style="color:${growth>=0?'var(--green)':'var(--red)'}">${growth>=0?'↑':'↓'}${Math.abs(growth)}%</div></div>`;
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
    const payColors={cash:'#7a4f1e',line:'#2e7d32',jko:'#1565c0',transfer:'#7b1fa2'};
    el('r-pay').innerHTML=Object.entries(d.payMap).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{
      const pct=Math.round(v/payTotal*100);
      return `<div class="r-pay-line"><div class="r-pay-name">${payLabel(k)}</div><div class="r-pay-bar"><div class="r-pay-fill" style="width:${pct}%;background:${payColors[k]||'#7a4f1e'}"></div></div><div class="r-pay-pct">${pct}%</div></div>`;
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
      <div class="r-stat"><div class="r-stat-label">回購客(30天)</div><div class="r-stat-val" style="color:var(--green)">${tc['回購客']||0}</div></div>
      <div class="r-stat"><div class="r-stat-label">新客(30天)</div><div class="r-stat-val" style="color:#1565c0">${tc['新客']||0}</div></div>
      <div class="r-stat"><div class="r-stat-label">磨粉需求</div><div class="r-stat-val" style="color:#e65100">${tc['磨粉']||0}</div></div>`;
  }

  /* ── Restock ── */
  function renderRestock(d,el) {
    const top3=d.topProds.slice(0,3).map(([n])=>n);
    el('r-restock').innerHTML=`
      <div class="r-rec urgent"><div class="r-rec-icon">🔔</div><div><div class="r-rec-title">喀麥隆 — 今日客戶點名</div><div class="r-rec-body">葉老師 B2B 固定採購（0956-126108），今日熟客指名。請確認庫存。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">🥇</div><div><div class="r-rec-title">${top3[0]||'耶加雪菲'} — 長期 No.1，永遠不能斷貨</div><div class="r-rec-body">每天多筆，建議維持 2 週以上庫存。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">🥈</div><div><div class="r-rec-title">${top3[1]||'宏都拉斯'} — 入門款，週末備足</div><div class="r-rec-body">磨粉回購穩定，週末銷量約平日 1.5 倍。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">💰</div><div><div class="r-rec-title">${top3[2]||'藝妓'} — 高單價主力</div><div class="r-rec-body">各系列皆有死忠客，最高毛利品項。</div></div></div>`;
  }

  /* ── Checklist ── */
  function renderChecklist(d,el) {
    const allNotes=d.todaySales.map(s=>s.note||'').join(' ');
    const checks=[];
    if(allNotes.includes('忘了給贈品')) checks.push({type:'urgent',s:'【立即】',t:'補給今日回購客的贈品'});
    if(d.todaySales.some(s=>(s.products||'').includes('喀麥隆')||(s.note||'').includes('喀麥隆'))) checks.push({type:'warn',s:'【今日】',t:'確認喀麥隆庫存量'});
    checks.push({type:'warn',s:'【本週】',t:'聯繫蔡先生談合作 ernie7799@hotmail.com'});
    checks.push({type:'',s:'【本週】',t:'確認5月支出帳目是否漏記'});
    checks.push({type:'',s:'【本月】',t:'追蹤葉老師下次採購（0956-126108）'});
    checks.push({type:'',s:'【本月】',t:'規劃最高回購客 VIP 里程碑禮遇'});
    el('r-checks').innerHTML=checks.map(c=>
      `<div class="r-check ${c.type}" onclick="this.querySelector('.r-check-box').classList.toggle('done')" style="cursor:pointer">
        <div class="r-check-box"></div>
        <div class="r-check-text"><strong>${c.s}</strong>${c.t}</div>
      </div>`
    ).join('');
    el('r-ops').innerHTML=`
      <div class="r-rec info"><div class="r-rec-icon">📬</div><div><div class="r-rec-title">蔡先生潛在 B2B</div><div class="r-rec-body">ernie7799@hotmail.com · 5月初表示有意談批發合作，本週跟進。</div></div></div>
      <div class="r-rec"><div class="r-rec-icon">🌱</div><div><div class="r-rec-title">新客轉化 — 初購組合包</div><div class="r-rec-body">新客以濾掛切入，建議設計耶加+宏都各100克組合引導回購。</div></div></div>`;
  }

})();
