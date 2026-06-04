/* ═══════════════════════════════════════════════════
   COFeel 凱飛 — 每日報告頁注入腳本
   上傳到 repo 後，在 index.html </body> 前加：
   <script src="report.js" defer></script>
═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  const SALES_KEY = 'cf_sales';

  /* ── 等待 DOM 就緒 ── */
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    injectNavButton();
    injectPageHTML();
    // 攔截 showPage，讓 'report' 也能運作
    patchShowPage();
  });

  /* ─────────────────────────────────────
     1. 在 sidebar 插入「每日報告」按鈕
  ───────────────────────────────────── */
  function injectNavButton() {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    // 找到「總覽」section，在最後加入按鈕
    const sections = sidebar.querySelectorAll('.nav-section');
    const overviewSection = sections[0]; // 第一個 section = 總覽
    if (!overviewSection) return;

    const btn = document.createElement('button');
    btn.className = 'nav-btn';
    btn.id = 'nav-btn-report';
    btn.setAttribute('onclick', "showPage('report')");
    btn.innerHTML = '<span class="nav-icon">📋</span>每日報告';
    overviewSection.appendChild(btn);
  }

  /* ─────────────────────────────────────
     2. 注入報告頁 HTML
  ───────────────────────────────────── */
  function injectPageHTML() {
    const app = document.getElementById('app');
    if (!app) return;
    if (document.getElementById('page-report')) return; // 已注入

    const div = document.createElement('div');
    div.id = 'page-report';
    div.className = 'page';
    div.style.display = 'none';
    div.innerHTML = `
      <div class="page-title" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <span>📋 每日銷售報告</span>
        <button class="r-refresh-btn" onclick="renderReport()">🔄 重新整理</button>
      </div>
      <div class="page-sub" id="r-date" style="font-size:12px; color:var(--text-muted); margin-bottom:20px;">—</div>

      <div id="r-alerts"></div>

      <div class="r-kpi-grid" id="r-kpis">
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

      <div class="r-section">
        <h2>📋 今日銷售明細</h2>
        <div id="r-today-table">—</div>
      </div>

      <div class="r-two">
        <div class="r-section">
          <h2>📈 近 6 個月趨勢</h2>
          <div class="r-trend-wrap" id="r-trend">—</div>
          <div class="r-stat-row" id="r-trend-stats"></div>
        </div>
        <div class="r-section">
          <h2>📅 本月週銷量</h2>
          <div class="r-week-grid" id="r-weeks">—</div>
          <div style="margin-top:14px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:700; margin-bottom:8px;">支付方式佔比</div>
            <div class="r-pay-row" id="r-pay">—</div>
          </div>
        </div>
      </div>

      <div class="r-two">
        <div class="r-section">
          <h2>🏆 熱銷豆料 TOP 10（累計頻率）</h2>
          <div id="r-products">—</div>
        </div>
        <div class="r-section">
          <h2>🔁 回購客戶排行</h2>
          <div id="r-customers">—</div>
          <div class="r-stat-row" id="r-cust-stats"></div>
        </div>
      </div>

      <div class="r-section">
        <h2>📦 補貨建議</h2>
        <div id="r-restock">—</div>
      </div>

      <div class="r-section">
        <h2>🎯 今日執行清單</h2>
        <div class="r-checklist" id="r-checks">—</div>
        <div id="r-ops" style="margin-top:14px;">—</div>
      </div>
    `;
    app.appendChild(div);
  }

  /* ─────────────────────────────────────
     3. 攔截 showPage，加入 report 邏輯
  ───────────────────────────────────── */
  function patchShowPage() {
    const original = window.showPage;
    window.showPage = function (pageId) {
      // 移除所有 nav-btn active
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

      if (pageId === 'report') {
        // 隱藏所有其他 page
        document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
        const rp = document.getElementById('page-report');
        if (rp) rp.style.display = 'block';
        const nb = document.getElementById('nav-btn-report');
        if (nb) nb.classList.add('active');
        renderReport();
      } else {
        original.call(this, pageId);
      }
    };

    // 也對外暴露 renderReport
    window.renderReport = renderReport;
  }

  /* ─────────────────────────────────────
     4. 資料分析
  ───────────────────────────────────── */
  function getSales() {
    return JSON.parse(localStorage.getItem(SALES_KEY) || '[]');
  }

  function today() { return new Date().toISOString().slice(0, 10); }

  function daysAgo(n) {
    const d = new Date(); d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }

  function fmt(n) { return Number(n).toLocaleString('zh-TW') + ' 元'; }

  function monthKey(ds) { return ds.slice(0, 7); }

  function payLabel(p) {
    return { cash: '現金', line: 'Line Pay', jko: '全盈+Pay', transfer: '匯款' }[p] || p;
  }

  function analyze(sales) {
    const td = today();
    const thisM = monthKey(td);
    const d7 = daysAgo(7);
    const d30 = daysAgo(30);

    const todaySales = sales.filter(s => s.date === td);
    const monthSales = sales.filter(s => s.date.startsWith(thisM));
    const weekSales  = sales.filter(s => s.date >= d7);
    const recentSales= sales.filter(s => s.date >= d30);

    // Monthly totals (last 6 months)
    const mMap = {};
    sales.forEach(s => {
      const m = monthKey(s.date);
      if (!mMap[m]) mMap[m] = { t: 0, c: 0 };
      mMap[m].t += s.amount; mMap[m].c++;
    });
    const months6 = Object.entries(mMap).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);

    // Weekly breakdown this month
    const wMap = { W1:{t:0,c:0}, W2:{t:0,c:0}, W3:{t:0,c:0}, W4:{t:0,c:0}, W5:{t:0,c:0} };
    monthSales.forEach(s => {
      const w = 'W' + Math.min(5, Math.ceil(new Date(s.date).getDate() / 7));
      wMap[w].t += s.amount; wMap[w].c++;
    });

    // Payment breakdown this month
    const payMap = {};
    monthSales.forEach(s => { payMap[s.pay] = (payMap[s.pay]||0) + s.amount; });

    // Product frequency (all time)
    const prodMap = {};
    sales.forEach(s => {
      if (!s.products) return;
      s.products.split(/[、,，]/).forEach(p => {
        const name = p.trim().split(/[\s\d@*+.]/)[0];
        if (name.length >= 2 && name.length <= 7) prodMap[name] = (prodMap[name]||0) + 1;
      });
    });
    const topProds = Object.entries(prodMap).sort((a,b)=>b[1]-a[1]).slice(0,10);

    // Repeat customers
    const custMap = {};
    sales.forEach(s => {
      if (!s.note) return;
      const m = s.note.match(/(.{2,10}?)(\d+)次回購/);
      if (m) {
        const name = m[1].trim(), cnt = +m[2];
        if (cnt > (custMap[name]||0)) custMap[name] = cnt;
      }
    });
    const topCust = Object.entries(custMap).sort((a,b)=>b[1]-a[1]).slice(0,8);

    // Tag counts (recent 30 days)
    const tagCounts = {};
    recentSales.forEach(s => (s.tags||[]).forEach(t => tagCounts[t]=(tagCounts[t]||0)+1));

    // Alerts
    const alerts = [];
    todaySales.forEach(s => {
      if ((s.note||'').includes('忘了給贈品'))
        alerts.push({ type:'danger', icon:'⚠️', title:'【立即處理】忘記給贈品', body:`${s.products} · ${fmt(s.amount)} — 下次見客人需補送` });
      if ((s.products||'').includes('喀麥隆') || (s.note||'').includes('喀麥隆'))
        alerts.push({ type:'warn', icon:'🔔', title:'喀麥隆今日被點名，請確認庫存', body:`商品：${s.products} / 備註：${s.note||'—'}` });
    });
    if (!todaySales.length)
      alerts.push({ type:'info', icon:'📭', title:'今日尚無銷售記錄', body:'若已有銷售，請先至「銷售記錄」頁新增。' });
    else {
      const allRepeat = todaySales.every(s => (s.tags||[]).some(t=>/回購|熟客/.test(t)) || /回購|熟客/.test(s.note||''));
      if (allRepeat)
        alerts.push({ type:'success', icon:'🔥', title:`今日開門紅！${todaySales.length} 筆全回購客`, body:`客單價 ${fmt(Math.round(todaySales.reduce((a,s)=>a+s.amount,0)/todaySales.length))}，遠超本月均單。` });
    }

    return { todaySales, monthSales, weekSales, recentSales, months6, wMap, payMap, topProds, topCust, tagCounts, alerts, td, thisM };
  }

  /* ─────────────────────────────────────
     5. 渲染函數
  ───────────────────────────────────── */
  function renderReport() {
    const sales = getSales();
    const d = analyze(sales);

    // Date header
    const el = id => document.getElementById(id);
    el('r-date').textContent = `${d.td} · 永安店 · 共 ${sales.length.toLocaleString()} 筆歷史記錄`;

    // Alerts
    el('r-alerts').innerHTML = d.alerts.map(a =>
      `<div class="r-alert ${a.type}"><span style="font-size:16px;flex-shrink:0">${a.icon}</span><div><strong>${a.title}</strong>${a.body}</div></div>`
    ).join('');

    // KPIs
    const todayTotal = d.todaySales.reduce((a,s)=>a+s.amount, 0);
    const todayCount = d.todaySales.length;
    const todayAvg = todayCount ? Math.round(todayTotal/todayCount) : 0;
    const monthTotal = d.monthSales.reduce((a,s)=>a+s.amount, 0);
    const weekTotal  = d.weekSales.reduce((a,s)=>a+s.amount, 0);

    const last2m = d.months6.slice(-2);
    const mom = last2m.length===2 ? Math.round((last2m[1][1].t - last2m[0][1].t)/last2m[0][1].t*100) : 0;
    const w7Avg = d.weekSales.length ? Math.round(weekTotal/d.weekSales.length) : 0;
    const diff  = todayAvg - w7Avg;

    el('r-today-total').textContent = fmt(todayTotal);
    el('r-today-sub').textContent   = `${todayCount} 筆 · ${d.td}`;
    el('r-today-avg').textContent   = fmt(todayAvg);
    el('r-today-avg-sub').innerHTML = `vs 近7天均 ${fmt(w7Avg)} <span class="${diff>=0?'up':'dn'}">${diff>=0?'↑':'↓'}${Math.abs(Math.round((diff/(w7Avg||1))*100))}%</span>`;
    el('r-month-total').textContent = fmt(monthTotal);
    el('r-month-sub').innerHTML     = `${d.monthSales.length} 筆 <span class="${mom>=0?'up':'dn'}">${mom>=0?'↑':'↓'}${Math.abs(mom)}% 月比</span>`;
    el('r-week-total').textContent  = fmt(weekTotal);
    el('r-week-sub').textContent    = `${d.weekSales.length} 筆 · 近7天`;

    // Today table
    renderTodayTable(d, el);
    renderTrend(d, el);
    renderWeeks(d, el);
    renderProducts(d, el);
    renderCustomers(d, el);
    renderRestock(d, el, sales);
    renderChecklist(d, el);
  }

  function renderTodayTable(d, el) {
    if (!d.todaySales.length) {
      el('r-today-table').innerHTML = '<p style="color:var(--text-muted);font-size:12px;padding:8px 0">今日尚無記錄</p>';
      return;
    }
    const rows = d.todaySales.map((s,i) => {
      const tags = (s.tags||[]).map(t=>`<span style="font-size:10px;padding:1px 6px;border-radius:8px;background:#e8f5e9;color:#2e7d32;font-weight:700">${t}</span>`).join(' ');
      return `<tr>
        <td>${i+1}</td>
        <td style="font-weight:700">${s.products||'—'}</td>
        <td>${payLabel(s.pay)}</td>
        <td>${tags||'—'}</td>
        <td style="font-size:11px;color:var(--text-muted);max-width:180px">${s.note||'—'}</td>
        <td class="r-amt">${s.amount.toLocaleString()}</td>
      </tr>`;
    }).join('');
    const total = d.todaySales.reduce((a,s)=>a+s.amount,0);
    el('r-today-table').innerHTML = `<table>
      <thead><tr><th>#</th><th>商品</th><th>付款</th><th>標籤</th><th>備註</th><th style="text-align:right">金額</th></tr></thead>
      <tbody>${rows}<tr class="r-total"><td colspan="5" style="padding:8px;font-weight:900">今日合計</td><td class="r-amt" style="font-size:15px">${total.toLocaleString()} 元</td></tr></tbody>
    </table>`;
  }

  function renderTrend(d, el) {
    const months = d.months6;
    if (!months.length) return;
    const maxV = Math.max(...months.map(m=>m[1].t), 1);
    const thisM = d.thisM;
    el('r-trend').innerHTML = months.map(([m,v]) => {
      const h = Math.max(6, Math.round(v.t/maxV*100));
      const isBest = v.t === maxV;
      const isCurr = m === thisM;
      const cls = isCurr ? 'curr' : isBest ? 'best' : '';
      const label = m.slice(5).replace(/^0/,'') + '月';
      const amtStr = v.t >= 10000 ? (v.t/10000).toFixed(1)+'萬' : v.t.toLocaleString();
      return `<div class="r-tmonth">
        <div class="r-tbar ${cls}" style="height:${h}px"><span class="r-tval">${amtStr}</span></div>
        <div class="r-tlabel">${label}${isBest?' 🏆':''}</div>
        <div class="r-tamt">${v.c}筆</div>
      </div>`;
    }).join('');
    const totals = months.map(m=>m[1].t);
    const avg = Math.round(totals.reduce((a,b)=>a+b,0)/totals.length);
    const max = Math.max(...totals);
    const last2 = months.slice(-2);
    const growth = last2.length===2 ? Math.round((last2[1][1].t-last2[0][1].t)/(last2[0][1].t||1)*100) : 0;
    el('r-trend-stats').innerHTML = `
      <div class="r-stat"><div class="r-stat-label">月均</div><div class="r-stat-val">${(avg/10000).toFixed(1)}萬</div></div>
      <div class="r-stat"><div class="r-stat-label">最高月</div><div class="r-stat-val">${(max/10000).toFixed(1)}萬</div></div>
      <div class="r-stat"><div class="r-stat-label">月增率</div><div class="r-stat-val" style="color:${growth>=0?'var(--green)':'var(--red)'}">${growth>=0?'↑':'↓'}${Math.abs(growth)}%</div></div>`;
  }

  function renderWeeks(d, el) {
    const currW = Math.min(5, Math.ceil(new Date(d.td).getDate()/7));
    el('r-weeks').innerHTML = Object.entries(d.wMap).filter(([,v])=>v.t>0).map(([w,v]) => {
      const wNum = +w[1], isCurr = wNum === currW;
      const s1=(wNum-1)*7+1, e1=Math.min(wNum*7,31);
      return `<div class="r-week ${isCurr?'curr':''}">
        <div class="r-week-name">${w}（${s1}-${e1}日）${isCurr?'◀ 本週':''}</div>
        <div class="r-week-amt">${v.t.toLocaleString()} 元</div>
        <div class="r-week-cnt">${v.c}筆 · 均${v.c?Math.round(v.t/v.c).toLocaleString():0}元</div>
      </div>`;
    }).join('') || '<p style="color:var(--text-muted);font-size:12px">本月尚無資料</p>';

    const payTotal = Object.values(d.payMap).reduce((a,b)=>a+b,0)||1;
    const payColors = { cash:'#7a4f1e', line:'#2e7d32', jko:'#1565c0', transfer:'#7b1fa2' };
    el('r-pay').innerHTML = Object.entries(d.payMap).sort((a,b)=>b[1]-a[1]).map(([k,v]) => {
      const pct = Math.round(v/payTotal*100);
      return `<div class="r-pay-line">
        <div class="r-pay-name">${payLabel(k)}</div>
        <div class="r-pay-bar"><div class="r-pay-fill" style="width:${pct}%;background:${payColors[k]||'#7a4f1e'}"></div></div>
        <div class="r-pay-pct">${pct}%</div>
      </div>`;
    }).join('') || '—';
  }

  function renderProducts(d, el) {
    const max = d.topProds[0]?.[1]||1;
    el('r-products').innerHTML = d.topProds.map(([name,cnt],i) => {
      const pct = Math.round(cnt/max*100);
      return `<div class="r-prod-item">
        <div class="r-rank ${i<3?'top':''}">${i+1}</div>
        <div style="flex:1">
          <div class="r-pname">${name}</div>
          <div class="r-pbar"><div class="r-pbar-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="r-pcount">${cnt}筆</div>
      </div>`;
    }).join('') || '—';
  }

  function renderCustomers(d, el) {
    el('r-customers').innerHTML = d.topCust.map(([name,cnt],i) =>
      `<div class="r-cust-item ${i<2?'vip':''}">
        <div class="r-cust-count">${cnt}</div>
        <div>
          <div class="r-cust-name">${i===0?'👑 ':''}${name}</div>
          <div class="r-cust-pref">${cnt}次回購</div>
        </div>
      </div>`
    ).join('') || '<p style="color:var(--text-muted);font-size:12px">無回購記錄</p>';

    const tc = d.tagCounts;
    el('r-cust-stats').innerHTML = `
      <div class="r-stat"><div class="r-stat-label">回購客(近30天)</div><div class="r-stat-val" style="color:var(--green)">${tc['回購客']||0}</div></div>
      <div class="r-stat"><div class="r-stat-label">新客(近30天)</div><div class="r-stat-val" style="color:#1565c0">${tc['新客']||0}</div></div>
      <div class="r-stat"><div class="r-stat-label">磨粉需求</div><div class="r-stat-val" style="color:#e65100">${tc['磨粉']||0}</div></div>`;
  }

  function renderRestock(d, el, sales) {
    const top3 = d.topProds.slice(0,3).map(([n])=>n);
    el('r-restock').innerHTML = `
      <div class="r-rec urgent">
        <div class="r-rec-icon">🔔</div>
        <div><div class="r-rec-title">喀麥隆 — 今日客戶點名，立即確認庫存</div>
        <div class="r-rec-body">葉老師 B2B 固定採購喀麥隆磨粉+發票（0956-126108），今日熟客也指名。請確認庫存量。</div></div>
      </div>
      <div class="r-rec">
        <div class="r-rec-icon">🥇</div>
        <div><div class="r-rec-title">${top3[0]||'耶加雪菲'} — 長期 No.1，永遠不能斷貨</div>
        <div class="r-rec-body">幾乎每天多筆，建議維持 2 週以上庫存。</div></div>
      </div>
      <div class="r-rec">
        <div class="r-rec-icon">🥈</div>
        <div><div class="r-rec-title">${top3[1]||'宏都拉斯'} — 入門款，週末前備足</div>
        <div class="r-rec-body">磨粉回購穩定，新客首選，週末銷量約平日 1.5 倍。</div></div>
      </div>
      <div class="r-rec">
        <div class="r-rec-icon">💰</div>
        <div><div class="r-rec-title">${top3[2]||'藝妓'} — 高單價主力，維持多品項</div>
        <div class="r-rec-body">各系列（寶貝、酒香）皆有死忠客，2.5元/克最高毛利。</div></div>
      </div>`;
  }

  function renderChecklist(d, el) {
    const allNotes = d.todaySales.map(s=>s.note||'').join(' ');
    const checks = [];
    if (allNotes.includes('忘了給贈品'))
      checks.push({ type:'urgent', strong:'【立即】', text:'補給今日回購客的贈品' });
    if (d.todaySales.some(s=>(s.products||'').includes('喀麥隆')||(s.note||'').includes('喀麥隆')))
      checks.push({ type:'warn', strong:'【今日】', text:'確認喀麥隆庫存量' });
    checks.push({ type:'warn', strong:'【本週】', text:'聯繫蔡先生談合作 ernie7799@hotmail.com' });
    checks.push({ type:'', strong:'【本週】', text:'確認5月支出帳目是否漏記' });
    checks.push({ type:'', strong:'【本月】', text:'追蹤葉老師下次採購（0956-126108）' });
    checks.push({ type:'', strong:'【本月】', text:'規劃最高回購客 VIP 里程碑禮遇' });

    el('r-checks').innerHTML = checks.map(c =>
      `<div class="r-check ${c.type}" onclick="this.querySelector('.r-check-box').classList.toggle('done')">
        <div class="r-check-box"></div>
        <div class="r-check-text"><strong>${c.strong}</strong>${c.text}</div>
      </div>`
    ).join('');

    el('r-ops').innerHTML = `
      <div class="r-rec info">
        <div class="r-rec-icon">📬</div>
        <div><div class="r-rec-title">蔡先生潛在 B2B 合作</div>
        <div class="r-rec-body">ernie7799@hotmail.com · 5月初表示有意談合作（批發/辦公室供應）。建議本週內發信跟進。</div></div>
      </div>
      <div class="r-rec">
        <div class="r-rec-icon">🌱</div>
        <div><div class="r-rec-title">新客轉化 — 初購組合包</div>
        <div class="r-rec-body">新客多以濾掛切入，建議設計耶加+宏都各100克組合，搭配 Line 聯絡提升回購率。</div></div>
      </div>`;
  }

})();
