(() => {
  'use strict';
  const root = document.getElementById('random-graph-demo');
  const slider = root.querySelector('#graph-p');
  const output = root.querySelector('#graph-p-value');
  const edgeCount = root.querySelector('#graph-edges');
  const degree = root.querySelector('#graph-degree');
  const canvas = root.querySelector('#graph-canvas');
  const context = canvas.getContext('2d');
  const N = 500;
  let state = 20261201;
  function random() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const positions = [];
  for (let i = 0; i < N; i++) {
    let x, y, valid;
    do {
      x = 2 * random() - 1;
      y = 2 * random() - 1;
      valid = x * x + y * y < 1;
      if (valid) {
        for (const point of positions) {
          if ((point.x - x) ** 2 + (point.y - y) ** 2 < 0.044 ** 2) {
            valid = false;
            break;
          }
        }
      }
    } while (!valid);
    positions.push({ x, y });
  }

  // One fixed uniform threshold for each unordered pair couples all G(n,p).
  const edges = [];
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      edges.push({ i, j, threshold: random() });
    }
  }
  edges.sort((a, b) => a.threshold - b.threshold);

  function probability() { return (Number(slider.value) / 1000) ** 3; }
  function countEdges(p) {
    let lo = 0;
    let hi = edges.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (edges[mid].threshold < p) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  const number = new Intl.NumberFormat('pl-PL');
  const decimal = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function formatP(p) {
    if (p === 0 || p === 1) return String(p);
    return new Intl.NumberFormat('pl-PL', {
      minimumFractionDigits: p < 0.0001 ? 7 : 4,
      maximumFractionDigits: p < 0.0001 ? 9 : 4
    }).format(p);
  }

  let width = 0;
  let height = 0;
  let frame = null;
  let announceTimer = null;
  let pixelPositions = [];
  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    // Reveal scales the slide; use its displayed size for a sharp bitmap.
    const scale = canvas.getBoundingClientRect().width / width;
    const ratio = Math.max(1, Math.min(3, (window.devicePixelRatio || 1) * scale));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const inset = 12;
    pixelPositions = positions.map(point => ({
      x: width / 2 + point.x * (width / 2 - inset),
      y: height / 2 + point.y * (height / 2 - inset)
    }));
    scheduleDraw();
  }

  function draw() {
    frame = null;
    const m = countEdges(probability());
    const style = getComputedStyle(root);
    context.clearRect(0, 0, width, height);
    context.strokeStyle = style.getPropertyValue('--graph-edge').trim();
    context.lineWidth = 0.8;
    context.globalAlpha = Math.max(0.014, Math.min(0.17, 0.17 * Math.sqrt(1400 / Math.max(m, 1400))));
    for (let start = 0; start < m; start += 192) {
      context.beginPath();
      const end = Math.min(m, start + 192);
      for (let k = start; k < end; k++) {
        const edge = edges[k];
        const from = pixelPositions[edge.i];
        const to = pixelPositions[edge.j];
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
      context.stroke();
    }
    context.globalAlpha = 1;
    context.fillStyle = style.getPropertyValue('--graph-vertex').trim();
    const radius = 2.8;
    context.beginPath();
    for (const point of pixelPositions) {
      context.moveTo(point.x + radius, point.y);
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
    }
    context.fill();
  }

  function scheduleDraw() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }
  function update(immediate) {
    const p = probability();
    const m = countEdges(p);
    output.value = formatP(p);
    slider.setAttribute('aria-valuetext', `p równe ${formatP(p)}`);
    clearTimeout(announceTimer);
    const announce = () => {
      edgeCount.textContent = number.format(m);
      degree.textContent = decimal.format(2 * m / N);
      canvas.setAttribute('aria-label', `Graf losowy na ${N} wierzchołkach. p równe ${formatP(p)}. ${number.format(m)} krawędzi. Średni stopień ${decimal.format(2 * m / N)}.`);
    };
    if (immediate) announce();
    else announceTimer = setTimeout(announce, 140);
    scheduleDraw();
  }
  slider.addEventListener('input', () => update(false));
  slider.addEventListener('change', () => update(true));
  // Native range keys and dragging must not navigate the slideshow.
  for (const event of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'touchmove']) {
    slider.addEventListener(event, e => e.stopPropagation());
  }
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  function connectReveal() {
    if (!window.Reveal) return;
    window.Reveal.on('ready', resize);
    window.Reveal.on('slidechanged', resize);
    window.Reveal.on('resize', resize);
    resize();
  }
  window.addEventListener('load', connectReveal, { once: true });
  if (document.readyState === 'complete') connectReveal();
  update(true);
  resize();
})();
