const countries = [
  {
    id: 'id',
    name: 'Indonesia',
    title: 'Republik Indonesia',
    description: 'Negara kepulauan terbesar di dunia dengan keragaman budaya dan alam yang luas.',
    lat: -2.5,
    lon: 118,
    provinces: [
      { name: 'DKI Jakarta', description: 'Pusat pemerintahan dan ekonomi nasional.', lat: -6.2, lon: 106.8167, value: 1.0 },
      { name: 'Jawa Barat', description: 'Provinsi dengan penduduk terbesar di Indonesia.', lat: -6.91, lon: 107.61, value: 1.2 },
      { name: 'Jawa Timur', description: 'Kawasan industri, agrikultur, dan maritim penting.', lat: -7.25, lon: 112.75, value: 1.1 },
      { name: 'Bali', description: 'Destinasi pariwisata internasional dengan budaya yang kuat.', lat: -8.41, lon: 115.19, value: 0.9 },
      { name: 'Papua', description: 'Wilayah timur dengan bentang alam pegunungan dan hutan tropis.', lat: -4.27, lon: 138.08, value: 1.35 },
    ],
  },
  {
    id: 'us',
    name: 'Amerika Serikat',
    title: 'United States of America',
    description: 'Negara federal besar di Amerika Utara dengan pengaruh global dalam berbagai sektor.',
    lat: 39,
    lon: -98,
    provinces: [
      { name: 'California', description: 'Pusat teknologi dan ekonomi kreatif dunia.', lat: 36.7783, lon: -119.4179, value: 1.3 },
      { name: 'Texas', description: 'Kekuatan energi, logistik, dan manufaktur.', lat: 31, lon: -100, value: 1.1 },
      { name: 'New York', description: 'Pusat keuangan global dan ekosistem inovasi.', lat: 42.95, lon: -75.53, value: 1.0 },
      { name: 'Florida', description: 'Gerbang perdagangan dan pariwisata kawasan Atlantik.', lat: 27.7, lon: -81.5, value: 0.9 },
    ],
  },
  {
    id: 'jp',
    name: 'Jepang',
    title: 'Nihon / Japan',
    description: 'Negara kepulauan maju dengan teknologi tinggi dan warisan budaya kuat.',
    lat: 36.2,
    lon: 138.25,
    provinces: [
      { name: 'Tokyo', description: 'Kawasan metropolitan terbesar dengan aktivitas ekonomi padat.', lat: 35.6762, lon: 139.6503, value: 1.2 },
      { name: 'Osaka', description: 'Pusat bisnis dan industri penting di wilayah Kansai.', lat: 34.6937, lon: 135.5023, value: 1.0 },
      { name: 'Hokkaido', description: 'Pulau utara dengan kekuatan agrikultur dan energi.', lat: 43.2203, lon: 142.8635, value: 0.95 },
      { name: 'Fukuoka', description: 'Hub konektivitas ke Asia Timur.', lat: 33.5904, lon: 130.4017, value: 0.85 },
    ],
  },
];

const canvas = document.getElementById('globeCanvas');
const ctx = canvas.getContext('2d');
const select = document.getElementById('countrySelect');
const info = document.getElementById('countryInfo');

let width = 0;
let height = 0;
let radius = 0;

let viewLat = 15;
let viewLon = 0;
let targetLat = 15;
let targetLon = 0;
let zoom = 1;
let targetZoom = 1;
let time = 0;
let isDragging = false;
let lastPointer = { x: 0, y: 0 };

let currentCountry = countries[0];

const stars = Array.from({ length: 220 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: Math.random() * 1.35 + 0.25,
  twinkle: Math.random() * Math.PI * 2,
}));

function resize() {
  width = canvas.width = window.innerWidth * devicePixelRatio;
  height = canvas.height = window.innerHeight * devicePixelRatio;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  radius = Math.min(width, height) * 0.22;
}
window.addEventListener('resize', resize);
resize();

function toRad(v) { return (v * Math.PI) / 180; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function pseudoNoise(lat, lon) {
  const a = Math.sin(toRad(lat * 4 + lon * 0.8));
  const b = Math.sin(toRad(lat * 1.7 - lon * 2.3));
  const c = Math.cos(toRad(lat * 6.2 + lon * 3.8));
  return (a * 0.42 + b * 0.36 + c * 0.22 + 1) / 2;
}

function terrainHeight(lat, lon) {
  const eqDry = Math.cos(toRad(lat)) * 0.15;
  return pseudoNoise(lat, lon) + eqDry;
}

function project(lat, lon) {
  const latR = toRad(lat);
  const lonR = toRad(lon);
  const x = Math.cos(latR) * Math.cos(lonR);
  const y = Math.sin(latR);
  const z = Math.cos(latR) * Math.sin(lonR);

  const rotY = toRad(-viewLon);
  const rotX = toRad(-viewLat);

  const x1 = x * Math.cos(rotY) + z * Math.sin(rotY);
  const z1 = -x * Math.sin(rotY) + z * Math.cos(rotY);

  const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
  const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);

  return {
    x: width / 2 + x1 * radius * zoom,
    y: height / 2 - y2 * radius * zoom,
    z: z2,
    nx: x1,
    ny: y2,
  };
}

function drawStars() {
  stars.forEach((star, i) => {
    const pulse = 0.55 + 0.45 * Math.sin(time * 1.3 + star.twinkle + i * 0.03);
    ctx.beginPath();
    ctx.fillStyle = `rgba(221,235,255,${0.18 + pulse * 0.48})`;
    ctx.arc(star.x * width, star.y * height, star.r * devicePixelRatio, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawGlobe() {
  ctx.clearRect(0, 0, width, height);
  drawStars();

  const cx = width / 2;
  const cy = height / 2;
  const globeRadius = radius * zoom;

  const grd = ctx.createRadialGradient(cx - globeRadius * 0.28, cy - globeRadius * 0.34, globeRadius * 0.18, cx, cy, globeRadius * 1.08);
  grd.addColorStop(0, '#4fb0ff');
  grd.addColorStop(0.45, '#0f4f9b');
  grd.addColorStop(1, '#05214b');

  ctx.beginPath();
  ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
  ctx.fillStyle = grd;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
  ctx.clip();

  const cell = 7;
  for (let lat = -82; lat <= 82; lat += cell) {
    for (let lon = -180; lon <= 180; lon += cell) {
      const p = project(lat, lon);
      if (p.z < -0.02) continue;

      const h = terrainHeight(lat, lon);
      const coast = Math.abs(0.5 - h);
      const light = clamp(0.45 + p.nx * 0.22 + p.ny * 0.3, 0.15, 1);

      let base;
      if (h < 0.47) {
        const deep = clamp((0.47 - h) * 2.4, 0, 1);
        base = [11 + deep * 18, 49 + deep * 25, 107 + deep * 32];
      } else if (h < 0.54) {
        const wet = clamp(1 - coast * 11, 0, 1);
        base = [40 + wet * 85, 120 + wet * 78, 66 + wet * 40];
      } else if (h < 0.7) {
        const green = clamp((h - 0.54) * 4.2, 0, 1);
        base = [49 + green * 52, 99 + green * 76, 40 + green * 48];
      } else if (h < 0.83) {
        const rock = clamp((h - 0.7) * 7, 0, 1);
        base = [105 + rock * 55, 96 + rock * 53, 86 + rock * 48];
      } else {
        const snow = clamp((h - 0.83) * 6, 0, 1);
        base = [185 + snow * 60, 191 + snow * 56, 197 + snow * 54];
      }

      const r = clamp(base[0] * light, 0, 255);
      const g = clamp(base[1] * light, 0, 255);
      const b = clamp(base[2] * light, 0, 255);

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, globeRadius * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = 'rgba(170,217,255,0.16)';
  ctx.lineWidth = 1 * devicePixelRatio;
  for (let lat = -60; lat <= 60; lat += 20) {
    ctx.beginPath();
    for (let lon = -180; lon <= 180; lon += 4) {
      const p = project(lat, lon);
      if (lon === -180) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  for (let lon = -160; lon <= 180; lon += 20) {
    ctx.beginPath();
    for (let lat = -85; lat <= 85; lat += 3) {
      const p = project(lat, lon);
      if (lat === -85) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  ctx.restore();

  const atmosphere = ctx.createRadialGradient(cx, cy, globeRadius * 0.92, cx, cy, globeRadius * 1.2);
  atmosphere.addColorStop(0, 'rgba(124,193,255,0)');
  atmosphere.addColorStop(0.8, 'rgba(102,179,255,0.2)');
  atmosphere.addColorStop(1, 'rgba(80,150,255,0.32)');
  ctx.beginPath();
  ctx.arc(cx, cy, globeRadius * 1.17, 0, Math.PI * 2);
  ctx.fillStyle = atmosphere;
  ctx.fill();
}

function drawProvinceBars() {
  const sorted = [...currentCountry.provinces]
    .map((province) => ({ province, point: project(province.lat, province.lon) }))
    .sort((a, b) => a.point.z - b.point.z);

  sorted.forEach(({ province, point }) => {
    if (point.z < -0.02) return;

    const h = (38 + province.value * 60) * devicePixelRatio;
    ctx.strokeStyle = 'rgba(68, 198, 255, 0.95)';
    ctx.lineWidth = 4 * devicePixelRatio;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x, point.y - h);
    ctx.stroke();

    ctx.beginPath();
    ctx.fillStyle = '#ecf7ff';
    ctx.arc(point.x, point.y - h, 6.5 * devicePixelRatio, 0, Math.PI * 2);
    ctx.fill();

    const titleY = point.y - h - 14 * devicePixelRatio;
    ctx.fillStyle = 'rgba(8,12,23,0.82)';
    ctx.font = `${13 * devicePixelRatio}px sans-serif`;
    const textWidth = ctx.measureText(province.name).width + 24 * devicePixelRatio;
    ctx.fillRect(point.x - textWidth / 2, titleY - 16 * devicePixelRatio, textWidth, 24 * devicePixelRatio);

    ctx.fillStyle = '#dff0ff';
    ctx.textAlign = 'center';
    ctx.fillText(province.name, point.x, titleY);
  });
}

function renderInfo(country) {
  info.innerHTML = `
    <h2>${country.title}</h2>
    <div class="subtitle">${country.name}</div>
    <p>${country.description}</p>
    <div class="provinces">
      ${country.provinces.map((p) => `<article class="province-card"><strong>${p.name}</strong><span>${p.description}</span></article>`).join('')}
    </div>
  `;
}

function setCountry(id) {
  const country = countries.find((c) => c.id === id) || countries[0];
  currentCountry = country;
  targetLat = country.lat;
  targetLon = country.lon;
  targetZoom = 1.47;
  renderInfo(country);
}

countries.forEach((country) => {
  const option = document.createElement('option');
  option.value = country.id;
  option.textContent = country.name;
  select.appendChild(option);
});
select.addEventListener('change', (event) => setCountry(event.target.value));
setCountry(countries[0].id);

canvas.addEventListener('pointerdown', (event) => {
  isDragging = true;
  lastPointer = { x: event.clientX, y: event.clientY };
});
window.addEventListener('pointerup', () => { isDragging = false; });
window.addEventListener('pointermove', (event) => {
  if (!isDragging) return;
  const dx = event.clientX - lastPointer.x;
  const dy = event.clientY - lastPointer.y;
  targetLon -= dx * 0.2;
  targetLat = clamp(targetLat + dy * 0.14, -70, 70);
  lastPointer = { x: event.clientX, y: event.clientY };
});

window.addEventListener('wheel', (event) => {
  event.preventDefault();
  const delta = event.deltaY > 0 ? -0.08 : 0.08;
  targetZoom = clamp(targetZoom + delta, 0.8, 2.3);
}, { passive: false });

function animate() {
  time += 0.015;
  if (!isDragging && (!document.activeElement || document.activeElement !== select)) {
    targetLon += 0.04;
  }

  const lonDelta = ((targetLon - viewLon + 540) % 360) - 180;
  viewLon += lonDelta * 0.06;
  viewLat += (targetLat - viewLat) * 0.06;
  zoom += (targetZoom - zoom) * 0.06;

  drawGlobe();
  drawProvinceBars();
  requestAnimationFrame(animate);
}
animate();
