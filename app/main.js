// Indonesia in Numbers — router hash dan semua halaman.
// Halaman: Beranda, Provinsi, Ekonomi, Sosial, Tentang.
// Semua kontrol berfungsi: cari, saring pulau, urutkan kolom, klik baris,
// dan alih tampilan grafik/tabel. Tanpa permintaan jaringan apa pun.
import { NATIONAL, GROWTH, INFLATION, POVERTY, UNEMPLOYMENT, SECTORS, PROVINCES, ISLANDS } from './data.js';
import { drawBarChart, drawLineChart, drawDonutChart, attachTooltip } from './charts.js';

const app = document.getElementById('app');
const TOTAL_POP = PROVINCES.reduce((s, p) => s + p.pop, 0);
const NATIONAL_DENSITY = 148; // jiwa/km2, dari 281,6 juta jiwa / 1,9 juta km2
const fmt = (n, d = 1) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtInt = (n) => n.toLocaleString('id-ID');

let drawCurrent = null; // fungsi menggambar ulang grafik halaman aktif

function setActiveNav(route) {
  document.querySelectorAll('.main-nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === route);
  });
}

function kpi(label, value, sub) {
  return `<div class="kpi"><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`;
}

function sourceLine(text) {
  return `<p class="source-note">${text}</p>`;
}

// ---------- Beranda ----------
function renderHome() {
  const top10 = [...PROVINCES].sort((a, b) => b.pop - a.pop).slice(0, 10);
  app.innerHTML = `
  <section class="hero">
    <h1>Indonesia dalam <em>angka</em></h1>
    <p>Dari Sabang sampai Merauke: berapa penduduknya, seberapa besar ekonominya,
    dan bagaimana kehidupan sehari-hari warganya — dirangkum dari data resmi
    yang bisa dicek sumbernya.</p>
    <span class="updated">Data terbaru: Maret–Februari 2025 · BPS &amp; Bank Dunia</span>
  </section>
  <div class="kpi-grid">
    ${kpi('Penduduk', fmt(NATIONAL.populationMillions) + ' <small>juta</small>', 'Proyeksi BPS 2024 · 38 provinsi')}
    ${kpi('PDB', 'Rp' + fmtInt(NATIONAL.gdpTrillionRp) + ' <small>T</small>', 'Harga berlaku 2024 · BPS')}
    ${kpi('Pertumbuhan ekonomi', fmt(NATIONAL.growthPct, 2) + '<small>%</small>', '<span class="delta-up">▲ stabil di atas 5%</span> · 2024, BPS')}
    ${kpi('Inflasi', fmt(NATIONAL.inflationPct, 2) + '<small>%</small>', '<span class="delta-down">▼ terendah sejak 2020</span> · 2024, BPS')}
  </div>
  <div class="two-col">
    <section class="card">
      <div class="card-head"><h2>Provinsi terpadat</h2><p>juta jiwa, 2024</p></div>
      <div class="chart-wrap"><canvas id="chart-top10" aria-label="Grafik batang 10 provinsi berpenduduk terbesar"></canvas></div>
      ${sourceLine('Sumber: <strong>Proyeksi Penduduk BPS 2024</strong>. Jawa Barat, Jawa Timur, dan Jawa Tengah menampung lebih dari separuh penduduk Indonesia.')}
      <p><a href="#/provinsi">Lihat tabel 38 provinsi →</a></p>
    </section>
    <section class="card">
      <div class="card-head"><h2>Pertumbuhan ekonomi</h2><p>% per tahun</p></div>
      <div class="chart-wrap"><canvas id="chart-growth" aria-label="Grafik garis pertumbuhan ekonomi 2019 sampai 2024"></canvas></div>
      ${sourceLine('Sumber: <strong>BPS</strong>. Ekonomi sempat minus 2,07% pada 2020 (pandemi), lalu pulih dan bertahan di kisaran 5% sejak 2022.')}
      <p><a href="#/ekonomi">Selengkapnya di halaman Ekonomi →</a></p>
    </section>
  </div>
  <section class="card">
    <h2>Sorotan hari ini</h2>
    <div class="spot-grid">
      <article class="spot">
        <div class="big">${fmt(NATIONAL.povertyPct, 2)}%</div>
        <h3>Kemiskinan terendah dalam sejarah</h3>
        <p>Tingkat kemiskinan Maret 2025 turun ke ${fmt(NATIONAL.povertyPct, 2)}%, dari 9,03% setahun sebelumnya. <a href="#/sosial">Lihat trennya →</a></p>
      </article>
      <article class="spot amber">
        <div class="big">${fmt(NATIONAL.unemploymentPct, 2)}%</div>
        <h3>Pengangguran di bawah 5%</h3>
        <p>Tingkat pengangguran terbuka Februari 2025 sebesar ${fmt(NATIONAL.unemploymentPct, 2)}%, terendah sejak sebelum pandemi. <a href="#/sosial">Lihat trennya →</a></p>
      </article>
      <article class="spot navy">
        <div class="big">${fmt(NATIONAL.hdi, 2)}</div>
        <h3>IPM terus naik</h3>
        <p>Indeks Pembangunan Manusia 2024 mencapai ${fmt(NATIONAL.hdi, 2)} dengan harapan hidup ${fmt(NATIONAL.lifeExpectancy, 2)} tahun. <a href="#/sosial">Lihat halaman Sosial →</a></p>
      </article>
    </div>
  </section>`;
  drawCurrent = () => {
    const boxes = drawBarChart(document.getElementById('chart-top10'),
      top10.map((p) => ({ label: p.name, value: p.pop })),
      { height: 280, format: (v) => fmt(v) + ' jt' });
    attachTooltip(document.getElementById('chart-top10'), boxes);
    const pts = drawLineChart(document.getElementById('chart-growth'),
      GROWTH.map((g) => ({ label: g.year, value: g.value })),
      { height: 280, format: (v) => fmt(v, 2) + '%' });
    attachTooltip(document.getElementById('chart-growth'), pts);
  };
  drawCurrent();
}

// ---------- Provinsi ----------
const provState = { query: '', island: 'Semua', sortKey: 'pop', sortDir: -1, selected: null };
const compareState = { a: 'Jawa Barat', b: 'DKI Jakarta' };

function shareOf(p) { return (p.pop / TOTAL_POP) * 100; }

function filteredProvinces() {
  const q = provState.query.trim().toLowerCase();
  let list = PROVINCES.filter((p) =>
    (provState.island === 'Semua' || p.island === provState.island) &&
    (!q || p.name.toLowerCase().includes(q) || p.island.toLowerCase().includes(q)));
  const key = provState.sortKey;
  const dir = provState.sortDir;
  list = [...list].sort((a, b) => {
    if (key === 'name' || key === 'island') return dir * a[key].localeCompare(b[key], 'id');
    if (key === 'share') return dir * (shareOf(a) - shareOf(b));
    return dir * (a[key] - b[key]);
  });
  return list;
}

function renderProvinceRows() {
  const list = filteredProvinces();
  const maxPop = Math.max(...PROVINCES.map((p) => p.pop));
  const tbody = document.getElementById('prov-tbody');
  tbody.innerHTML = list.map((p) => {
    const rank = [...PROVINCES].sort((a, b) => b.pop - a.pop).findIndex((x) => x.name === p.name) + 1;
    return `<tr data-name="${p.name}" class="${provState.selected === p.name ? 'selected' : ''}">
      <td><span class="rank-badge">${rank}</span>${p.name}</td>
      <td>${p.island}</td>
      <td class="num"><span class="bar-track"><span class="bar-fill" style="width:${Math.round((p.pop / maxPop) * 100)}%"></span></span>${fmt(p.pop)}</td>
      <td class="num">${fmt(shareOf(p), 2)}%</td>
      <td class="num">${fmtInt(p.density)}</td>
    </tr>`;
  }).join('') || `<tr><td colspan="5">Tidak ada provinsi yang cocok dengan pencarian Anda.</td></tr>`;
  document.getElementById('prov-count').textContent =
    `Menampilkan ${list.length} dari 38 provinsi`;
  document.querySelectorAll('#prov-tbody tr[data-name]').forEach((tr) => {
    tr.addEventListener('click', () => {
      provState.selected = tr.dataset.name;
      renderProvinceRows();
      renderProvinceDetail();
    });
  });
  document.querySelectorAll('th[data-sort]').forEach((th) => {
    const key = th.dataset.sort;
    const arrow = provState.sortKey === key ? (provState.sortDir === 1 ? ' ▲' : ' ▼') : '';
    th.querySelector('.arrow').textContent = arrow;
  });
}

function renderProvinceDetail() {
  const box = document.getElementById('prov-detail');
  const p = PROVINCES.find((x) => x.name === provState.selected);
  if (!p) { box.innerHTML = ''; return; }
  const rank = [...PROVINCES].sort((a, b) => b.pop - a.pop).findIndex((x) => x.name === p.name) + 1;
  const denser = p.density > NATIONAL_DENSITY ? 'lebih padat' : 'lebih renggang';
  box.innerHTML = `
    <div class="province-detail">
      <h3>${p.name}</h3>
      <p style="margin:0;color:var(--muted);font-size:14px">Pulau ${p.island} · peringkat ${rank} dari 38 provinsi menurut jumlah penduduk.</p>
      <div class="facts">
        <span>Penduduk: <b>${fmt(p.pop)} juta jiwa</b></span>
        <span>Pangsa nasional: <b>${fmt(shareOf(p), 2)}%</b></span>
        <span>Kepadatan: <b>${fmtInt(p.density)} jiwa/km²</b> — ${denser} dari rata-rata nasional (${fmtInt(NATIONAL_DENSITY)} jiwa/km²)</span>
      </div>
      <p class="source-note">Sumber: <strong>Proyeksi Penduduk BPS 2024</strong> (dibulatkan); kepadatan dihitung dari luas wilayah.</p>
    </div>`;
}

function provinceRank(p) {
  return [...PROVINCES].sort((a, b) => b.pop - a.pop).findIndex((x) => x.name === p.name) + 1;
}

function renderCompare() {
  const box = document.getElementById('compare-result');
  const canvas = document.getElementById('chart-compare');
  if (!box || !canvas) return;
  const a = PROVINCES.find((x) => x.name === compareState.a) || PROVINCES[0];
  const b = PROVINCES.find((x) => x.name === compareState.b) || PROVINCES[1];
  const same = a.name === b.name;
  const rows = [
    { label: 'Pulau', va: a.island, vb: b.island, num: false },
    { label: 'Peringkat penduduk', va: '#' + provinceRank(a), vb: '#' + provinceRank(b), num: true, better: 'low' },
    { label: 'Penduduk (juta jiwa)', va: fmt(a.pop), vb: fmt(b.pop), num: true, better: 'high' },
    { label: 'Pangsa nasional', va: fmt(shareOf(a), 2) + '%', vb: fmt(shareOf(b), 2) + '%', num: true, better: 'high' },
    { label: 'Kepadatan (jiwa/km²)', va: fmtInt(a.density), vb: fmtInt(b.density), num: true, better: 'high' },
  ];
  box.innerHTML = `
    <table class="data compare-table"><thead><tr><th>Ukuran</th><th>${a.name}</th><th>${b.name}</th></tr></thead>
    <tbody>${rows.map((r) => {
      let ca = '', cb = '';
      if (!same && r.num && r.better) {
        const na = parseFloat(String(r.va).replace(/[^0-9,.-]/g, '').replace(',', '.'));
        const nb = parseFloat(String(r.vb).replace(/[^0-9,.-]/g, '').replace(',', '.'));
        if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) {
          const aWins = r.better === 'high' ? na > nb : na < nb;
          ca = aWins ? ' class="winner"' : '';
          cb = aWins ? '' : ' class="winner"';
        }
      }
      return `<tr><td>${r.label}</td><td${ca}>${r.va}</td><td${cb}>${r.vb}</td></tr>`;
    }).join('')}</tbody></table>
    ${same ? '<p class="source-note">Pilih dua provinsi yang berbeda untuk membandingkannya.</p>' : ''}`;
  const boxes = drawBarChart(canvas, [
    { label: a.name, value: a.pop, color: '#0f766e' },
    { label: b.name, value: b.pop, color: '#d97706' },
  ], { height: 220, format: (v) => fmt(v) + ' jt' });
  attachTooltip(canvas, boxes);
}

function renderProvinces() {
  app.innerHTML = `
  <div class="page-head">
    <h1>Penduduk per provinsi</h1>
    <p>Semua 38 provinsi Indonesia, dari Jawa Barat yang terpadat sampai Papua Selatan yang paling kecil.
    Cari nama provinsi, saring berdasarkan pulau, atau klik judul kolom untuk mengurutkan. Klik sebuah baris untuk melihat rinciannya.</p>
  </div>
  <div class="controls">
    <label class="search-box">🔍 <input id="prov-search" type="search" placeholder="Cari provinsi atau pulau…" value="${provState.query.replace(/"/g, '&quot;')}" aria-label="Cari provinsi"></label>
    <div class="chips" role="group" aria-label="Saring berdasarkan pulau">
      ${ISLANDS.map((is) => `<button class="chip ${provState.island === is ? 'active' : ''}" data-island="${is}">${is}</button>`).join('')}
    </div>
  </div>
  <p class="result-count" id="prov-count"></p>
  <section class="card">
    <div class="table-scroll">
      <table class="data">
        <thead><tr>
          <th data-sort="name">Provinsi<span class="arrow"></span></th>
          <th data-sort="island">Pulau<span class="arrow"></span></th>
          <th data-sort="pop" class="num">Penduduk (juta)<span class="arrow"></span></th>
          <th data-sort="share" class="num">Pangsa<span class="arrow"></span></th>
          <th data-sort="density" class="num">Kepadatan (jiwa/km²)<span class="arrow"></span></th>
        </tr></thead>
        <tbody id="prov-tbody"></tbody>
      </table>
    </div>
    <div id="prov-detail"></div>
    ${sourceLine('Sumber: <strong>Proyeksi Penduduk BPS 2024</strong>, dibulatkan ke 0,1 juta jiwa. Kepadatan dihitung dari luas wilayah tiap provinsi. Total 38 provinsi pasca pemekaran Papua (2022). Jumlah angka provinsi yang dibulatkan (±283,6 juta) sedikit berbeda dari total nasional 281,6 juta karena pembulatan.')}
  </section>
  <section class="card">
    <div class="card-head"><h2>Bandingkan dua provinsi</h2><p>pilih dua provinsi untuk melihat perbedaannya</p></div>
    <div class="compare-selects">
      <label>Provinsi pertama
        <select id="compare-a" aria-label="Provinsi pertama">${PROVINCES.map((p) => `<option ${p.name === compareState.a ? 'selected' : ''}>${p.name}</option>`).join('')}</select>
      </label>
      <span class="compare-vs" aria-hidden="true">VS</span>
      <label>Provinsi kedua
        <select id="compare-b" aria-label="Provinsi kedua">${PROVINCES.map((p) => `<option ${p.name === compareState.b ? 'selected' : ''}>${p.name}</option>`).join('')}</select>
      </label>
    </div>
    <div id="compare-result"></div>
    <div class="chart-wrap"><canvas id="chart-compare" aria-label="Grafik batang perbandingan penduduk dua provinsi"></canvas></div>
    ${sourceLine('Sumber: <strong>Proyeksi Penduduk BPS 2024</strong>. Sel dengan latar hijau adalah angka yang lebih besar pada baris tersebut.')}
  </section>`;
  drawCurrent = () => renderCompare();
  document.getElementById('prov-search').addEventListener('input', (e) => {
    provState.query = e.target.value;
    renderProvinceRows();
  });
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      provState.island = chip.dataset.island;
      document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderProvinceRows();
    });
  });
  document.querySelectorAll('th[data-sort]').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (provState.sortKey === key) provState.sortDir *= -1;
      else { provState.sortKey = key; provState.sortDir = key === 'name' || key === 'island' ? 1 : -1; }
      renderProvinceRows();
    });
  });
  renderProvinceRows();
  renderProvinceDetail();
  document.getElementById('compare-a').addEventListener('change', (e) => {
    compareState.a = e.target.value;
    renderCompare();
  });
  document.getElementById('compare-b').addEventListener('change', (e) => {
    compareState.b = e.target.value;
    renderCompare();
  });
  renderCompare();
}

// ---------- Ekonomi ----------
function renderEconomy() {
  app.innerHTML = `
  <div class="page-head">
    <h1>Ekonomi Indonesia</h1>
    <p>Seberapa besar ekonomi Indonesia, seberapa cepat tumbuhnya, dan dari mana saja datangnya.
    Semua angka memakai tahun yang sama dengan publikasinya agar bisa dibandingkan.</p>
  </div>
  <div class="kpi-grid">
    ${kpi('PDB 2024', 'Rp' + fmtInt(NATIONAL.gdpTrillionRp) + ' <small>T</small>', '≈ US$' + fmt(NATIONAL.gdpTrillionUsd, 1) + ' triliun · Bank Dunia')}
    ${kpi('PDB per kapita', 'US$' + fmtInt(NATIONAL.gdpPerCapitaUsd), 'Bank Dunia, 2024')}
    ${kpi('Pertumbuhan', fmt(NATIONAL.growthPct, 2) + '<small>%</small>', '2024 (y-on-y) · BPS')}
    ${kpi('Inflasi', fmt(NATIONAL.inflationPct, 2) + '<small>%</small>', 'Desember 2024 (y-on-y) · BPS')}
  </div>
  <section class="card">
    <div class="card-head">
      <h2>Pertumbuhan ekonomi 2019–2024</h2>
      <div class="view-toggle" role="group" aria-label="Alih tampilan grafik atau tabel">
        <button id="btn-chart" class="active">Grafik</button>
        <button id="btn-table">Tabel</button>
      </div>
    </div>
    <div class="chart-wrap" id="growth-wrap"><canvas id="chart-growth-eco" aria-label="Grafik batang pertumbuhan ekonomi"></canvas></div>
    <div id="growth-table" hidden>
      <table class="data"><thead><tr><th>Tahun</th><th class="num">Pertumbuhan (%)</th><th>Catatan</th></tr></thead>
      <tbody>${GROWTH.map((g) => `<tr><td>${g.year}</td><td class="num">${fmt(g.value, 2)}%</td><td>${g.year === 2020 ? 'Kontraksi akibat pandemi COVID-19' : g.year === 2022 ? 'Pemulihan pascapandemi' : '—'}</td></tr>`).join('')}</tbody></table>
    </div>
    ${sourceLine('Sumber: <strong>BPS</strong>, pertumbuhan PDB atas dasar harga konstan (y-on-y).')}
  </section>
  <div class="two-col">
    <section class="card">
      <div class="card-head"><h2>Inflasi tahunan</h2><p>% y-on-y</p></div>
      <div class="chart-wrap"><canvas id="chart-inflation" aria-label="Grafik garis inflasi 2019 sampai 2024"></canvas></div>
      ${sourceLine('Sumber: <strong>BPS</strong>. Inflasi 2022 melonjak ke 5,51% setelah penyesuaian harga BBM bersubsidi, lalu kembali turun ke 1,57% pada 2024.')}
    </section>
    <section class="card">
      <div class="card-head"><h2>Dari mana PDB berasal</h2><p>pangsa 2024</p></div>
      <div class="chart-wrap"><canvas id="chart-sectors" aria-label="Grafik donat pangsa PDB menurut lapangan usaha"></canvas></div>
      ${sourceLine('Sumber: <strong>BPS</strong>, PDB atas dasar harga berlaku 2024. Industri pengolahan tetap menjadi penyumbang terbesar.')}
    </section>
  </div>
  <div class="callout"><p><strong>Kenapa PDB per kapita penting?</strong> PDB total menunjukkan ukuran ekonomi, tetapi PDB per kapita (sekitar US$${fmtInt(NATIONAL.gdpPerCapitaUsd)} pada 2024) menunjukkan rata-rata nilai ekonomi per orang — ukuran yang lebih dekat dengan kesejahteraan.</p></div>`;
  const drawEco = () => {
    const boxes = drawBarChart(document.getElementById('chart-growth-eco'),
      GROWTH.map((g) => ({ label: String(g.year), value: g.value, color: g.value < 0 ? '#b45309' : undefined })),
      { height: 260, format: (v) => fmt(v, 2) + '%' });
    attachTooltip(document.getElementById('chart-growth-eco'), boxes);
    const pts = drawLineChart(document.getElementById('chart-inflation'),
      INFLATION.map((g) => ({ label: g.year, value: g.value })),
      { height: 260, color: '#b45309', format: (v) => fmt(v, 2) + '%' });
    attachTooltip(document.getElementById('chart-inflation'), pts);
    drawDonutChart(document.getElementById('chart-sectors'), SECTORS, { height: 260 });
  };
  drawCurrent = drawEco;
  drawEco();
  const btnChart = document.getElementById('btn-chart');
  const btnTable = document.getElementById('btn-table');
  btnChart.addEventListener('click', () => {
    btnChart.classList.add('active'); btnTable.classList.remove('active');
    document.getElementById('growth-wrap').hidden = false;
    document.getElementById('growth-table').hidden = true;
    drawEco();
  });
  btnTable.addEventListener('click', () => {
    btnTable.classList.add('active'); btnChart.classList.remove('active');
    document.getElementById('growth-wrap').hidden = true;
    document.getElementById('growth-table').hidden = false;
  });
}

// ---------- Sosial ----------
function renderSocial() {
  app.innerHTML = `
  <div class="page-head">
    <h1>Kehidupan sosial</h1>
    <p>Kemiskinan, pekerjaan, dan kualitas hidup: tiga ukuran yang paling dirasakan warga sehari-hari.</p>
  </div>
  <div class="kpi-grid">
    ${kpi('Tingkat kemiskinan', fmt(NATIONAL.povertyPct, 2) + '<small>%</small>', '<span class="delta-up">▼ dari 9,03% (Mar 2024)</span> · BPS, Mar 2025')}
    ${kpi('Pengangguran (TPT)', fmt(NATIONAL.unemploymentPct, 2) + '<small>%</small>', 'BPS, Februari 2025')}
    ${kpi('Harapan hidup', fmt(NATIONAL.lifeExpectancy, 2) + ' <small>thn</small>', 'BPS, 2024')}
    ${kpi('IPM', fmt(NATIONAL.hdi, 2), 'Kategori tinggi · BPS, 2024')}
  </div>
  <div class="two-col">
    <section class="card">
      <div class="card-head"><h2>Kemiskinan menurun</h2><p>% penduduk, Maret</p></div>
      <div class="chart-wrap"><canvas id="chart-poverty" aria-label="Grafik garis tingkat kemiskinan 2019 sampai 2025"></canvas></div>
      ${sourceLine('Sumber: <strong>BPS</strong>. Kemiskinan sempat naik ke 10,14% pada Maret 2021 di tengah pandemi, lalu turun setiap tahun hingga 8,47% pada Maret 2025 — terendah yang pernah tercatat.')}
    </section>
    <section class="card">
      <div class="card-head"><h2>Pengangguran membaik</h2><p>% angkatan kerja</p></div>
      <div class="chart-wrap"><canvas id="chart-unemp" aria-label="Grafik garis tingkat pengangguran terbuka 2019 sampai 2025"></canvas></div>
      ${sourceLine('Sumber: <strong>BPS</strong>. TPT melonjak ke 7,07% pada 2020, lalu turun bertahap; Februari 2025 tercatat 4,76%. Angka 2025 memakai survei Februari, tahun sebelumnya memakai Agustus.')}
    </section>
  </div>
  <section class="card">
    <h2>Membaca angka-angka ini</h2>
    <p><strong>Kemiskinan 8,47%</strong> berarti sekitar 23 dari setiap 100 penduduk hidup di bawah garis kemiskinan pada Maret 2025. <strong>Rasio Gini ${fmt(NATIONAL.gini, 3)}</strong> (Maret 2025) mengukur ketimpangan pengeluaran: 0 berarti semua sama rata, 1 berarti satu orang menguasai segalanya.</p>
    <p><strong>IPM ${fmt(NATIONAL.hdi, 2)}</strong> menggabungkan kesehatan (harapan hidup ${fmt(NATIONAL.lifeExpectancy, 2)} tahun), pendidikan, dan standar hidup layak. Sejak 2023 Indonesia masuk kategori pembangunan manusia "tinggi" menurut ambang BPS.</p>
    <p>Angka-angka di halaman ini dibulatkan dari publikasi resmi dan selalu disertai tahunnya, supaya Anda bisa memeriksanya sendiri di situs BPS.</p>
  </section>`;
  drawCurrent = () => {
    const p1 = drawLineChart(document.getElementById('chart-poverty'),
      POVERTY.map((g) => ({ label: g.year, value: g.value })),
      { height: 260, format: (v) => fmt(v, 2) + '%' });
    attachTooltip(document.getElementById('chart-poverty'), p1);
    const p2 = drawLineChart(document.getElementById('chart-unemp'),
      UNEMPLOYMENT.map((g) => ({ label: g.year, value: g.value })),
      { height: 260, color: '#0e2a3f', format: (v) => fmt(v, 2) + '%' });
    attachTooltip(document.getElementById('chart-unemp'), p2);
  };
  drawCurrent();
}

// ---------- Tentang ----------
function renderAbout() {
  app.innerHTML = `
  <div class="page-head">
    <h1>Tentang situs ini</h1>
    <p>Indonesia in Numbers adalah situs statistik independen yang merangkum angka-angka penting tentang Indonesia dalam bahasa yang mudah dibaca.</p>
  </div>
  <section class="card">
    <h2>Apa yang kami lakukan</h2>
    <p>Kami mengambil angka-angka kunci dari publikasi resmi — sensus dan survei BPS serta data Bank Dunia — lalu menyajikannya dengan grafik, tabel yang bisa dicari dan diurutkan, serta penjelasan singkat tentang apa arti setiap angka. Tujuannya sederhana: siapa pun yang mencari data Indonesia bisa menemukannya dalam hitungan menit, tanpa harus mengunduh puluhan file spreadsheet.</p>
    <h2>Metodologi</h2>
    <p>Angka penduduk memakai proyeksi BPS 2024 dan dibulatkan ke 0,1 juta jiwa; kepadatan dihitung dari luas wilayah. Angka ekonomi memakai PDB atas dasar harga berlaku dan harga konstan sesuai catatan tiap grafik. Tren kemiskinan memakai angka Maret tiap tahun; pengangguran memakai Agustus, kecuali 2025 yang memakai Februari. Pembulatan dapat membuat jumlah total sedikit berbeda dari angka aslinya.</p>
    <h2>Sumber data</h2>
    <ol class="source-list">
      <li><strong>Badan Pusat Statistik (BPS)</strong> — Proyeksi Penduduk 2024; PDB 2024; Inflasi 2024; Tingkat Pengangguran Terbuka Februari 2025; Tingkat Kemiskinan Maret 2025; IPM dan Angka Harapan Hidup 2024; Rasio Gini Maret 2025.</li>
      <li><strong>Bank Dunia (World Bank)</strong> — PDB (US$ saat ini) dan PDB per kapita Indonesia 2024, dari basis data World Development Indicators.</li>
      <li><strong>Sensus Penduduk 2020 (BPS)</strong> — titik acuan jumlah penduduk 270,2 juta jiwa yang dipakai proyeksi 2024.</li>
    </ol>
    <div class="callout"><p>Situs ini bukan situs resmi BPS dan tidak berafiliasi dengan BPS atau Bank Dunia. Untuk angka paling mutakhir, periksa langsung <strong>bps.go.id</strong> dan <strong>data.worldbank.org</strong>.</p></div>
    <h2>Teknologi</h2>
    <p>Situs ini sepenuhnya statis dan bekerja tanpa internet: semua data tersimpan di berkasnya sendiri dan semua grafik digambar oleh kode di halaman ini (kanvas), tanpa library dari luar. Situs ini berjalan di desktop maupun ponsel.</p>
  </section>`;
  drawCurrent = null;
}

// ---------- Router ----------
const ROUTES = {
  '/': renderHome,
  '/provinsi': renderProvinces,
  '/ekonomi': renderEconomy,
  '/sosial': renderSocial,
  '/tentang': renderAbout,
};

function route() {
  const hash = location.hash.replace(/^#/, '') || '/';
  const path = hash.split('?')[0] || '/';
  const render = ROUTES[path] || renderHome;
  setActiveNav(ROUTES[path] ? path : '/');
  render();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (drawCurrent) drawCurrent(); }, 150);
});
route();
