// Grafik kanvas yang digambar kode sendiri — tanpa library eksternal.
// Tiga jenis grafik: batang (bar), garis (line), dan donat (donut).
// Semua grafik memakai skala devicePixelRatio agar tajam di layar retina.

const FONT = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
const AXIS = '#5b6b7a';
const GRID = '#e3ddd2';
const TEAL = '#0f766e';
const AMBER = '#d97706';
const NAVY = '#0e2a3f';

function setupCanvas(canvas, cssHeight) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = cssHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

function niceMax(max) {
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const n = max / pow;
  const candidates = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const nice = candidates.find((c) => c >= n) ?? 10;
  return nice * pow;
}

const fmtTick = (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 2 });

function drawAxes(ctx, plot, min, max, yLabel) {
  ctx.strokeStyle = GRID;
  ctx.fillStyle = AXIS;
  ctx.font = FONT;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const v = min + ((max - min) * i) / steps;
    const y = plot.y + plot.h - (plot.h * i) / steps;
    ctx.beginPath();
    ctx.moveTo(plot.x, y);
    ctx.lineTo(plot.x + plot.w, y);
    ctx.stroke();
    ctx.fillText(fmtTick(v), plot.x - 8, y);
  }
  if (yLabel) {
    ctx.save();
    ctx.translate(12, plot.y + plot.h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
  }
  ctx.strokeStyle = AXIS;
  ctx.beginPath();
  ctx.moveTo(plot.x, plot.y);
  ctx.lineTo(plot.x, plot.y + plot.h);
  ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
  ctx.stroke();
}

// Grafik batang vertikal. Mengembalikan daftar kotak batang agar pemanggil
// bisa memasang tooltip hover.
export function drawBarChart(canvas, data, options) {
  const { height = 260, color = TEAL, yLabel = '', format = (v) => v.toLocaleString('id-ID') } = options || {};
  const { ctx, width } = setupCanvas(canvas, height);
  const plot = { x: 52, y: 14, w: width - 64, h: height - 52 };
  const values = data.map((d) => d.value);
  const min = Math.min(0, ...values);
  const max = niceMax(Math.max(...values, 1));
  drawAxes(ctx, plot, min, max, yLabel);
  const slot = plot.w / data.length;
  const barW = Math.min(46, slot * 0.62);
  const zeroY = plot.y + plot.h - ((0 - min) / (max - min)) * plot.h;
  const boxes = [];
  data.forEach((d, i) => {
    const cx = plot.x + slot * i + slot / 2;
    const y = plot.y + plot.h - ((d.value - min) / (max - min)) * plot.h;
    const top = Math.min(y, zeroY);
    const h = Math.abs(zeroY - y);
    ctx.fillStyle = d.color || color;
    ctx.beginPath();
    ctx.roundRect(cx - barW / 2, top, barW, Math.max(h, 1.5), [3, 3, 0, 0]);
    ctx.fill();
    ctx.fillStyle = AXIS;
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const label = String(d.label);
    ctx.fillText(label.length > 14 ? label.slice(0, 13) + '…' : label, cx, plot.y + plot.h + 8, slot);
    ctx.fillStyle = NAVY;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textBaseline = 'bottom';
    ctx.fillText(format(d.value), cx, top - 4);
    boxes.push({ x: cx - barW / 2, y: top, w: barW, h: Math.max(h, 1.5), text: d.label + ': ' + format(d.value) });
  });
  return boxes;
}

// Grafik garis dengan titik dan area bayangan lembut.
export function drawLineChart(canvas, data, options) {
  const { height = 260, color = TEAL, yLabel = '', format = (v) => v.toLocaleString('id-ID') } = options || {};
  const { ctx, width } = setupCanvas(canvas, height);
  const plot = { x: 52, y: 14, w: width - 64, h: height - 52 };
  const values = data.map((d) => d.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max - min < 1) { max += 0.5; min -= 0.5; }
  const pad = (max - min) * 0.12;
  min -= pad;
  max += pad;
  drawAxes(ctx, plot, min, max, yLabel);
  const points = data.map((d, i) => ({
    x: plot.x + (plot.w * i) / (data.length - 1),
    y: plot.y + plot.h - ((d.value - min) / (max - min)) * plot.h,
    label: d.label,
    value: d.value,
  }));
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.lineTo(points[points.length - 1].x, plot.y + plot.h);
  ctx.lineTo(points[0].x, plot.y + plot.h);
  ctx.closePath();
  ctx.fillStyle = color + '22';
  ctx.fill();
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.font = FONT;
  points.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = NAVY;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(format(p.value), p.x, p.y - 9);
    ctx.fillStyle = AXIS;
    ctx.font = FONT;
    ctx.textBaseline = 'top';
    ctx.fillText(String(p.label), p.x, plot.y + plot.h + 8);
  });
  return points.map((p) => ({ x: p.x - 14, y: p.y - 14, w: 28, h: 28, text: p.label + ': ' + format(p.value) }));
}

// Grafik donat dengan legenda di samping.
export function drawDonutChart(canvas, data, options) {
  const { height = 260 } = options || {};
  const { ctx, width } = setupCanvas(canvas, height);
  const total = data.reduce((s, d) => s + d.value, 0);
  const cx = width < 560 ? width / 2 : 120;
  const cy = height / 2;
  const r = Math.min(96, height / 2 - 18);
  const palette = [TEAL, AMBER, NAVY, '#b45309', '#2e7d6b', '#94a3b8'];
  let angle = -Math.PI / 2;
  data.forEach((d, i) => {
    const sweep = (d.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = d.color || palette[i % palette.length];
    ctx.fill();
    angle += sweep;
  });
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.fillStyle = NAVY;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('100%', cx, cy - 8);
  ctx.fillStyle = AXIS;
  ctx.font = FONT;
  ctx.fillText('pangsa PDB', cx, cy + 12);
  // Legenda
  const lx = width < 560 ? 16 : 240;
  const ly = width < 560 ? height - data.length * 22 - 4 : 22;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  data.forEach((d, i) => {
    const y = ly + i * 22;
    ctx.fillStyle = d.color || palette[i % palette.length];
    ctx.fillRect(lx, y - 6, 12, 12);
    ctx.fillStyle = NAVY;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(d.name + ' — ' + d.value.toLocaleString('id-ID') + '%', lx + 20, y);
  });
  return [];
}

// Sparkline mini untuk kartu KPI: garis tren tanpa sumbu.
// Bila hanya ada satu nilai dan options.max diberikan, digambar sebagai
// batang level terhadap skala penuh (mis. IPM terhadap skala 100).
export function drawSparkline(canvas, values, options) {
  if (!canvas || !values || values.length === 0) return;
  const { height = 24, color = TEAL, max = null } = options || {};
  const { ctx, width } = setupCanvas(canvas, height);
  if (values.length === 1 && max) {
    const y = height / 2 - 3;
    ctx.fillStyle = GRID;
    ctx.beginPath();
    ctx.roundRect(0, y, width, 6, 3);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(0, y, Math.max(6, (width * values[0]) / max), 6, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(Math.min(width - 4, (width * values[0]) / max), height / 2, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = NAVY;
    ctx.fill();
    return;
  }
  let min = Math.min(...values);
  let maxV = Math.max(...values);
  if (maxV - min < 0.5) { maxV += 0.25; min -= 0.25; }
  const pad = (maxV - min) * 0.15;
  min -= pad;
  maxV += pad;
  const pts = values.map((v, i) => ({
    x: 2 + ((width - 4) * i) / (values.length - 1),
    y: 3 + (height - 6) * (1 - (v - min) / (maxV - min)),
  }));
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.lineTo(pts[pts.length - 1].x, height);
  ctx.lineTo(pts[0].x, height);
  ctx.closePath();
  ctx.fillStyle = color + '22';
  ctx.fill();
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const last = pts[pts.length - 1];
  ctx.beginPath();
  ctx.arc(last.x, last.y, 3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// Tooltip hover sederhana untuk grafik batang/garis.
export function attachTooltip(canvas, boxes) {
  let tip = canvas.parentElement.querySelector('.chart-tip');
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.hidden = true;
    canvas.parentElement.appendChild(tip);
  }
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const hit = boxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y - 8 && y <= b.y + b.h + 8);
    if (hit) {
      tip.textContent = hit.text;
      tip.hidden = false;
      tip.style.left = Math.min(x + 12, rect.width - 150) + 'px';
      tip.style.top = Math.max(y - 14, 0) + 'px';
      canvas.style.cursor = 'pointer';
    } else {
      tip.hidden = true;
      canvas.style.cursor = 'default';
    }
  });
  canvas.addEventListener('mouseleave', () => { tip.hidden = true; });
}
