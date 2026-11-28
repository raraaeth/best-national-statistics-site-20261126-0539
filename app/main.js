// Indonesia in Numbers — router hash dan semua halaman.
// Halaman: Beranda, Provinsi, Ekonomi, Sosial, Tentang.
// Semua kontrol berfungsi: cari, saring pulau, urutkan kolom, klik baris,
// dan alih tampilan grafik/tabel. Tanpa permintaan jaringan apa pun.
import { NATIONAL, GROWTH, INFLATION, POVERTY, UNEMPLOYMENT, SECTORS, PROVINCES, ISLANDS, POP_TREND } from './data.js';
import { drawBarChart, drawLineChart, drawDonutChart, attachTooltip, drawSparkline } from './charts.js';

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

function kpi(label, value, sub, extra) {
  const chip = extra && extra.chip ? `<div class="kpi-chip">${extra.chip}</div>` : '';
  const spark = extra && extra.spark ? `<canvas class="spark" id="spark-${extra.spark}" aria-hidden="true"></canvas>` : '';
  return `<div class="kpi"><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div>${chip}${spark}</div>`;
}

// ---------- Peta ubin provinsi ----------
// Posisi [kolom, baris] pada kisi 16x6 yang meniru letak geografis kasar:
// Sumatra di barat, Kalimantan di tengah-utara, Jawa di barat-daya,
// Sulawesi di tengah, Bali & Nusa Tenggara di selatan, Maluku & Papua di timur.
const TILE_POS = {
  'Aceh': [1, 1], 'Sumatera Utara': [2, 1], 'Kepulauan Riau': [3, 1],
  'Kalimantan Utara': [8, 1], 'Gorontalo': [10, 1], 'Sulawesi Utara': [11, 1], 'Maluku Utara': [13, 1],
  'Sumatera Barat': [1, 2], 'Riau': [2, 2], 'Kepulauan Bangka Belitung': [4, 2],
  'Kalimantan Barat': [6, 2], 'Kalimantan Timur': [8, 2], 'Sulawesi Tengah': [10, 2],
  'Papua Barat Daya': [14, 2], 'Papua Barat': [15, 2],
  'Bengkulu': [1, 3], 'Jambi': [2, 3], 'Sumatera Selatan': [3, 3],
  'Kalimantan Tengah': [6, 3], 'Kalimantan Selatan': [8, 3], 'Sulawesi Barat': [9, 3],
  'Sulawesi Tenggara': [11, 3], 'Maluku': [13, 3], 'Papua Tengah': [14, 3], 'Papua': [16, 3],
  'Lampung': [2, 4], 'Sulawesi Selatan': [10, 4], 'Papua Pegunungan': [15, 4], 'Papua Selatan': [16, 4],
  'Banten': [1, 5], 'DKI Jakarta': [2, 5], 'Jawa Barat': [3, 5], 'Jawa Tengah': [4, 5], 'Jawa Timur': [5, 5],
  'DI Yogyakarta': [4, 6], 'Bali': [6, 6], 'Nusa Tenggara Barat': [7, 6], 'Nusa Tenggara Timur': [9, 6],
};
const TILE_SHORT = {
  'Aceh': 'Aceh', 'Sumatera Utara': 'Sumut', 'Kepulauan Riau': 'Kepri',
  'Kalimantan Utara': 'Kaltara', 'Gorontalo': 'Gorontalo', 'Sulawesi Utara': 'Sulut', 'Maluku Utara': 'Malut',
  'Sumatera Barat': 'Sumbar', 'Riau': 'Riau', 'Kepulauan Bangka Belitung': 'Babel',
  'Kalimantan Barat': 'Kalbar', 'Kalimantan Timur': 'Kaltim', 'Sulawesi Tengah': 'Sulteng',
  'Papua Barat Daya': 'PBD', 'Papua Barat': 'PBarat',
  'Bengkulu': 'Bengkulu', 'Jambi': 'Jambi', 'Sumatera Selatan': 'Sumsel',
  'Kalimantan Tengah': 'Kalteng', 'Kalimantan Selatan': 'Kalsel', 'Sulawesi Barat': 'Sulbar',
  'Sulawesi Tenggara': 'Sultra', 'Maluku': 'Maluku', 'Papua Tengah': 'PTengah', 'Papua': 'Papua',
  'Lampung': 'Lampung', 'Sulawesi Selatan': 'Sulsel', 'Papua Pegunungan': 'PPeg', 'Papua Selatan': 'PSel',
  'Banten': 'Banten', 'DKI Jakarta': 'Jakarta', 'Jawa Barat': 'Jabar', 'Jawa Tengah': 'Jateng', 'Jawa Timur': 'Jatim',
  'DI Yogyakarta': 'DIY', 'Bali': 'Bali', 'Nusa Tenggara Barat': 'NTB', 'Nusa Tenggara Timur': 'NTT',
};

function popBucket(pop) {
  if (pop >= 20) return 5;
  if (pop >= 10) return 4;
  if (pop >= 5) return 3;
  if (pop >= 2.5) return 2;
  if (pop >= 1) return 1;
  return 0;
}

function tileMapHTML(activeName) {
  const tiles = PROVINCES.map((p) => {
    const pos = TILE_POS[p.name];
    if (!pos) return '';
    return `<button type="button" class="tile b${popBucket(p.pop)} ${activeName === p.name ? 'active' : ''}" data-prov="${p.name}" style="grid-column:${pos[0]};grid-row:${pos[1]}" title="${p.name}: ${fmt(p.pop)} juta jiwa (BPS 2024)"><span class="tname">${TILE_SHORT[p.name]}</span><span class="tpop">${fmt(p.pop)}</span></button>`;
  }).join('');
  return `<div class="tile-map" role="group" aria-label="Peta ubin 38 provinsi, warna menurut jumlah penduduk">${tiles}</div>
  <div class="tile-foot"><div class="tile-legend" aria-hidden="true"><span>Penduduk (juta):</span><span class="sw b0"></span>&lt;1<span class="sw b1"></span>1–2,4<span class="sw b2"></span>2,5–4,9<span class="sw b3"></span>5–9,9<span class="sw b4"></span>10–19,9<span class="sw b5"></span>≥20</div><span class="tile-src">Sumber: <strong>Proyeksi Penduduk BPS 2024</strong> · tiap ubin satu provinsi, disusun mengikuti letak geografisnya.</span></div>`;
}

function bindTileMap(scope, onPick) {
  document.querySelectorAll(`${scope} .tile`).forEach((tile) => {
    tile.addEventListener('click', () => onPick(tile.dataset.prov));
  });
}

function sourceLine(text) {
  return `<p class="source-note">${text}</p>`;
}

// ---------- Beranda ----------
const HOME_SPARKS = [
  { id: 'pop', values: POP_TREND.map((d) => d.value), color: '#0f766e' },
  { id: 'pdb', values: GROWTH.map((d) => d.value), color: '#0f766e' },
  { id: 'perkap', values: GROWTH.map((d) => d.value), color: '#0e2a3f' },
  { id: 'growth', values: GROWTH.map((d) => d.value), color: '#0f766e' },
  { id: 'infl', values: INFLATION.map((d) => d.value), color: '#d97706' },
  { id: 'unemp', values: UNEMPLOYMENT.map((d) => d.value), color: '#0e2a3f' },
  { id: 'pov', values: POVERTY.map((d) => d.value), color: '#0f766e' },
  { id: 'ipm', values: [NATIONAL.hdi], color: '#0f766e', max: 100 },
];

function renderHome() {
  const top10 = [...PROVINCES].sort((a, b) => b.pop - a.pop).slice(0, 10);
  const jabar = PROVINCES.find((p) => p.name === 'Jawa Barat');
  const papsel = PROVINCES.find((p) => p.name === 'Papua Selatan');
  app.innerHTML = `
  <section class="dash-band">
    <h1>Indonesia dalam <em>angka</em></h1>
    <p>38 provinsi, satu dasbor: penduduk, ekonomi, dan kehidupan warga dari data resmi.</p>
    <span class="updated">Data terbaru: Feb–Mar 2025 · BPS &amp; Bank Dunia</span>
  </section>
  <div class="kpi-grid kpi-8">
    ${kpi('Penduduk', fmt(NATIONAL.populationMillions) + ' <small>juta</small>', 'Proyeksi BPS 2024 · 38 provinsi', { chip: '▲ +11,4 jt sejak Sensus 2020', spark: 'pop' })}
    ${kpi('PDB', 'Rp' + fmtInt(NATIONAL.gdpTrillionRp) + ' <small>T</small>', 'Harga berlaku 2024 · BPS', { chip: '≈ US$' + fmt(NATIONAL.gdpTrillionUsd, 1) + ' T · Bank Dunia', spark: 'pdb' })}
    ${kpi('PDB per kapita', 'US$' + fmtInt(NATIONAL.gdpPerCapitaUsd), 'Bank Dunia, 2024', { chip: 'per orang per tahun', spark: 'perkap' })}
    ${kpi('Pertumbuhan', fmt(NATIONAL.growthPct, 2) + '<small>%</small>', '2024 (y-on-y) · BPS', { chip: '<span class="delta-up">▲ stabil di atas 5%</span>', spark: 'growth' })}
    ${kpi('Inflasi', fmt(NATIONAL.inflationPct, 2) + '<small>%</small>', 'Des 2024 (y-on-y) · BPS', { chip: '<span class="delta-down">▼ terendah sejak 2020</span>', spark: 'infl' })}
    ${kpi('Pengangguran', fmt(NATIONAL.unemploymentPct, 2) + '<small>%</small>', 'TPT Feb 2025 · BPS', { chip: '▼ dari 7,07% (2020)', spark: 'unemp' })}
    ${kpi('Kemiskinan', fmt(NATIONAL.povertyPct, 2) + '<small>%</small>', 'Mar 2025 · BPS', { chip: '▼ dari 10,14% (2021)', spark: 'pov' })}
    ${kpi('IPM', fmt(NATIONAL.hdi, 2), 'BPS 2024 · skala 100', { chip: 'AHH ' + fmt(NATIONAL.lifeExpectancy, 2) + ' thn · kategori tinggi', spark: 'ipm' })}
  </div>
  <div class="map-row">
    <section class="card tilemap-card" id="home-map-card">
      <div class="card-head"><h2>Peta ubin 38 provinsi</h2><p>warna = penduduk (juta jiwa, 2024) · klik ubin untuk rincian</p></div>
      ${tileMapHTML(provState.selected)}
    </section>
    <aside class="card sorotan">
      <h2>Sorotan data</h2>
      <article class="sorot">
        <div class="big">${fmt(NATIONAL.inflationPct, 2)}%</div>
        <h3>Inflasi terendah sejak 2020</h3>
        <p>Inflasi 2024 sebesar ${fmt(NATIONAL.inflationPct, 2)}%, di bawah lonjakan 5,51% pada 2022. <span class="src">BPS</span></p>
      </article>
      <article class="sorot amber">
        <div class="big">${fmt(NATIONAL.povertyPct, 2)}%</div>
        <h3>Kemiskinan terendah tercatat</h3>
        <p>Maret 2025: ${fmt(NATIONAL.povertyPct, 2)}%, turun dari 9,03% setahun sebelumnya. <span class="src">BPS</span> <a href="#/sosial">Trennya →</a></p>
      </article>
      <article class="sorot navy">
        <div class="big">${fmt(NATIONAL.unemploymentPct, 2)}%</div>
        <h3>Pengangguran di bawah 5%</h3>
        <p>Feb 2025: ${fmt(NATIONAL.unemploymentPct, 2)}%, terendah sejak sebelum pandemi. <span class="src">BPS</span></p>
      </article>
    </aside>
  </div>
  <div class="two-col home-charts">
    <section class="card">
      <div class="card-head"><h2>Pertumbuhan ekonomi</h2><p>% per tahun</p></div>
      <div class="chart-wrap"><canvas id="chart-growth" aria-label="Grafik garis pertumbuhan ekonomi 2019 sampai 2024"></canvas></div>
      ${sourceLine('Sumber: <strong>BPS</strong>. Sempat minus 2,07% pada 2020 (pandemi), lalu bertahan di kisaran 5% sejak 2022. <a href="#/ekonomi">Halaman Ekonomi →</a>')}
    </section>
    <section class="card">
      <div class="card-head"><h2>Provinsi terpadat</h2><p>juta jiwa, 2024</p></div>
      <div class="chart-wrap"><canvas id="chart-top10" aria-label="Grafik batang 10 provinsi berpenduduk terbesar"></canvas></div>
      ${sourceLine('Sumber: <strong>Proyeksi Penduduk BPS 2024</strong>. Tiga provinsi Jawa teratas menampung lebih dari separuh penduduk. <a href="#/provinsi">Tabel 38 provinsi →</a>')}
    </section>
  </div>
  <section class="card compare-strip">
    <div class="card-head"><h2>Bandingkan: terbesar vs terkecil</h2><p>Jawa Barat vs Papua Selatan · BPS 2024</p></div>
    <div class="compare-strip-grid">
      <div class="cs-side">
        <div class="cs-name">Jawa Barat · Jawa</div>
        <div class="cs-big">${fmt(jabar.pop)} <small>juta jiwa</small></div>
        <div class="cs-rows">Pangsa nasional <b>${fmt(shareOf(jabar), 2)}%</b> · Kepadatan <b>${fmtInt(jabar.density)} jiwa/km²</b></div>
      </div>
      <div class="cs-vs" aria-hidden="true">VS</div>
      <div class="cs-side">
        <div class="cs-name">Papua Selatan · Papua</div>
        <div class="cs-big">${fmt(papsel.pop)} <small>juta jiwa</small></div>
        <div class="cs-rows">Pangsa nasional <b>${fmt(shareOf(papsel), 2)}%</b> · Kepadatan <b>${fmtInt(papsel.density)} jiwa/km²</b></div>
      </div>
    </div>
    ${sourceLine('Sumber: <strong>Proyeksi Penduduk BPS 2024</strong>. Jawa Barat menampung sekitar <strong>' + fmtInt(Math.round(jabar.pop / papsel.pop)) + '×</strong> penduduk Papua Selatan. <a href="#/provinsi" id="compare-open">Bandingkan dua provinsi lain →</a>')}
  </section>
  <p class="spark-note">Garis mini pada kartu PDB &amp; PDB per kapita menampilkan tren pertumbuhan ekonomi 2019–2024 (BPS); kartu lain menampilkan tren indikatornya sendiri; IPM ditampilkan sebagai level terhadap skala 100.</p>`;
  bindTileMap('#home-map-card', (name) => {
    provState.selected = name;
    location.hash = '#/provinsi';
  });
  const cmpLink = document.getElementById('compare-open');
  if (cmpLink) {
    cmpLink.addEventListener('click', (e) => {
      e.preventDefault();
      compareState.a = 'Jawa Barat';
      compareState.b = 'Papua Selatan';
      if (location.hash === '#/provinsi') renderProvinces();
      else location.hash = '#/provinsi';
      setTimeout(() => {
        const el = document.getElementById('compare-card');
        if (el) el.scrollIntoView();
      }, 90);
    });
  }
  drawCurrent = () => {
    HOME_SPARKS.forEach((s) => drawSparkline(document.getElementById('spark-' + s.id), s.values, { height: 12, color: s.color, max: s.max || null }));
    const pts = drawLineChart(document.getElementById('chart-growth'),
      GROWTH.map((g) => ({ label: g.year, value: g.value })),
      { height: 160, format: (v) => fmt(v, 2) + '%' });
    attachTooltip(document.getElementById('chart-growth'), pts);
    const boxes = drawBarChart(document.getElementById('chart-top10'),
      top10.map((p) => ({ label: p.name, value: p.pop })),
      { height: 160, format: (v) => fmt(v) + ' jt' });
    attachTooltip(document.getElementById('chart-top10'), boxes);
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
      document.querySelectorAll('#prov-map-card .tile').forEach((t) => t.classList.toggle('active', t.dataset.prov === provState.selected));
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
  <section class="card tilemap-card" id="prov-map-card">
    <div class="card-head"><h2>Peta ubin 38 provinsi</h2><p>warna = penduduk (juta jiwa, 2024) · klik ubin untuk melihat rincian provinsi itu</p></div>
    ${tileMapHTML(provState.selected)}
  </section>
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
  <section class="card" id="compare-card">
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
  bindTileMap('#prov-map-card', (name) => {
    provState.selected = name;
    document.querySelectorAll('#prov-map-card .tile').forEach((t) => t.classList.toggle('active', t.dataset.prov === name));
    renderProvinceRows();
    renderProvinceDetail();
    const detail = document.getElementById('prov-detail');
    if (detail) detail.scrollIntoView({ block: 'nearest' });
  });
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
