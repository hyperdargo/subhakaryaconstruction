/* Maps and small helpers for the office pages. Every page still works without this file, except the maps. */
(() => {
  const KATHMANDU = [27.7, 85.33];
  const makeMap = (el) => {
    const map = L.map(el).setView(KATHMANDU, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    return map;
  };
  const dot = (at, color) => L.circleMarker(at, { radius: 9, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 });
  const text = (value) => { const s = document.createElement('span'); s.textContent = value; return s; };

  const pick = document.querySelector('[data-pick]');
  const input = document.querySelector('[data-place]');
  if (pick && input) {
    const map = makeMap(pick);
    let mark = null;
    const show = (at, zoom) => { mark?.remove(); mark = dot(at, '#c90a1a').addTo(map); if (zoom) map.setView(at, 16); };
    const read = () => {
      const m = input.value.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? input.value.match(/(-?\d{1,2}\.\d{2,})\s*,\s*(-?\d{1,3}\.\d{2,})/);
      if (m) show([Number(m[1]), Number(m[2])], true);
    };
    map.on('click', ({ latlng }) => { input.value = `${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`; show(latlng, false); });
    input.addEventListener('change', read);
    read();
  }

  const route = document.querySelector('[data-route]');
  if (route) {
    const { path, to } = JSON.parse(route.dataset.route);
    const map = makeMap(route);
    const line = L.polyline(path, { color: '#0a2ab8', weight: 5 }).addTo(map);
    dot(path[0], '#11663a').addTo(map).bindTooltip('Start');
    dot(path[path.length - 1], '#c90a1a').addTo(map).bindTooltip('End');
    if (to) dot(to, '#081044').addTo(map).bindTooltip('Site');
    map.fitBounds(to ? line.getBounds().extend(to) : line.getBounds(), { padding: [30, 30], maxZoom: 17 });
  }

  const live = document.querySelector('[data-live]');
  const list = document.querySelector('[data-live-list]');
  if (live && list) {
    const map = makeMap(live);
    const layer = L.layerGroup().addTo(map);
    let framed = false;
    const item = (t) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      const s = document.createElement('small');
      a.href = `/crm/?p=trip&id=${t.id}`;
      a.textContent = t.name;
      s.textContent = [t.title, t.distance, t.minutes > 2 ? `last seen ${t.minutes} min ago` : 'moving now or just seen'].filter(Boolean).join(', ');
      li.append(a, s);
      return li;
    };
    const draw = (trips) => {
      layer.clearLayers();
      trips.filter((t) => t.path.length).forEach((t) => {
        L.polyline(t.path, { color: '#0a2ab8', weight: 4 }).addTo(layer);
        dot(t.path[t.path.length - 1], t.minutes > 5 ? '#4a5278' : '#c90a1a').addTo(layer).bindTooltip(text(t.name), { permanent: true, direction: 'right', offset: [8, 0] });
        if (t.to) dot(t.to, '#081044').addTo(layer).bindTooltip('Site');
      });
      const all = trips.flatMap((t) => t.path);
      if (all.length && !framed) { framed = true; map.fitBounds(all, { padding: [40, 40], maxZoom: 16 }); }
      list.replaceChildren(...(trips.length ? trips.map(item) : [Object.assign(document.createElement('li'), { textContent: 'Nobody is tracking a trip right now.' })]));
    };
    const poll = async () => {
      if (!document.hidden) {
        try {
          const r = await fetch('/crm/api.php?do=live');
          if (r.status === 401) { location.href = '/crm/?p=login'; return; }
          if (!r.ok) throw new Error(String(r.status));
          draw((await r.json()).trips);
        } catch {
          list.replaceChildren(Object.assign(document.createElement('li'), { textContent: 'No connection. Trying again.' }));
        }
      }
      setTimeout(poll, 20000);
    };
    poll();
  }

  // Team and recent-site rows on the Website page.
  document.querySelectorAll('[data-rows]').forEach((rows, n) => {
    const blank = rows.lastElementChild.cloneNode(true);
    const add = rows.nextElementSibling;
    let count = 0;
    const setUp = (row) => {
      row.querySelectorAll('[data-up], [data-remove]').forEach((b) => { b.hidden = false; });
      row.querySelector('[data-remove]').addEventListener('click', () => { row.remove(); add.focus(); });
      row.querySelector('[data-up]').addEventListener('click', (e) => { row.previousElementSibling?.before(row); e.target.focus(); });
    };
    rows.lastElementChild.remove();
    [...rows.children].forEach(setUp);
    add.hidden = false;
    add.addEventListener('click', () => {
      count += 1;
      const row = blank.cloneNode(true);
      row.querySelectorAll('[name]').forEach((f) => { f.name = f.name.replace('[new]', `[new${count}]`); f.id = `new-${n}-${count}-${f.name.replace(/\W+/g, '-')}`; f.closest('.field').querySelector('label').htmlFor = f.id; });
      rows.append(row);
      setUp(row);
      row.querySelector('input').focus();
    });
  });
})();
