// Render modes for the Keynote animation layers (see scripts/render.sh).
//   ?layer=base   everything except the [data-layer] elements
//   ?layer=<name> only that [data-layer] element, on a transparent page
//   ?measure      replaces the page with the layer boxes as JSON (for --dump-dom)
const params = new URLSearchParams(location.search);
const layer = params.get('layer');

if (layer || params.has('measure')) document.documentElement.classList.add('layers');

if (layer) {
  const style = document.createElement('style');
  style.textContent = layer === 'base'
    ? '[data-layer] { visibility: hidden !important; }'
    : `html, body, .stage { background: transparent !important; }
       body * { visibility: hidden !important; }
       [data-layer="${layer}"], [data-layer="${layer}"] * { visibility: visible !important; }`;
  document.head.append(style);
}

if (params.has('measure')) {
  document.fonts.ready.then(() => {
    const boxes = {};
    for (const el of document.querySelectorAll('[data-layer], [data-box]')) {
      const r = el.getBoundingClientRect();
      boxes[el.dataset.layer ?? el.dataset.box] = { x: r.x, y: r.y, width: r.width, height: r.height };
    }
    const layers = [...document.querySelectorAll('[data-layer]')].map(el => el.dataset.layer);
    document.body.innerHTML = `<pre id="measure">${JSON.stringify({ layers, boxes })}</pre>`;
  });
}
