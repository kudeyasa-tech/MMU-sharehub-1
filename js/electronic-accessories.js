'use strict';

(() => {
  const $ = (id) => document.getElementById('ea-' + id);

  // Sample inventory in newest-first order. Preserve each ID when changing the sort.
  const items = [
    [1, '20W USB-C charger', 'Chargers', 'Like new', 'Available', 'Free', 'Cyberjaya', 'Library entrance', 'Compact three-pin wall charger with one USB-C port.', 'Bring a USB-C cable. The charger comes on its own.'],
    [2, 'Wireless mouse', 'Mice', 'Good', 'Available', 'Free', 'Melaka', 'Library lobby', 'Quiet buttons and a small USB receiver for your laptop.', 'The receiver is under the battery cover. Requires one AA battery.'],
    [3, 'USB-C to HDMI adapter', 'Adapters', 'Good', 'Available', 'Swap', 'Cyberjaya', 'FCI lobby', 'Connect a compatible laptop to a projector or monitor.', 'Your USB-C port must support video output. Swap for a USB-A hub.'],
    [4, 'Braided USB-C cable', 'Cables', 'Like new', 'Available', 'Free', 'Cyberjaya', 'Student centre', 'A one-metre USB-C to USB-C cable for charging and data.', 'Both ends are USB-C. A power adapter is not included.'],
    [5, 'Compact USB keyboard', 'Keyboards', 'Fair', 'Reserved', 'Free', 'Melaka', 'FOB entrance', 'Wired keyboard with a US layout and a separate arrow cluster.', 'Some key labels have faded. The keyboard connects through USB-A.'],
    [6, 'Four-port USB hub', 'Adapters', 'Good', 'Available', 'Swap', 'Cyberjaya', 'Library entrance', 'Add four USB-A ports for a mouse, keyboard or flash drive.', 'Connects to a USB-A port. Swap for a spare HDMI cable.']
  ].map(([id, name, category, condition, status, offer, campus, pickup, description, extra]) =>
    ({ id, name, category, condition, status, offer, campus, pickup, description, extra }));

  function make(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Original product illustrations drawn locally, including offline.
  function picture(item) {
    const canvas = make('canvas', '');
    canvas.width = 860;
    canvas.height = 400;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', item.name + ' illustration');
    const g = canvas.getContext('2d');
    if (!g) return canvas;

    const backgrounds = ['#e6e2d6', '#dbe4e4', '#e9ded1', '#e0e6da', '#e5e1dc', '#dee4e9'];
    g.fillStyle = backgrounds[item.id - 1];
    g.fillRect(0, 0, 860, 400);
    g.translate(430, 200);
    g.scale(2, 2);
    g.rotate(-0.21);

    const grad = (a, b, w = 110) => {
      const gradient = g.createLinearGradient(-w, 0, w, 25);
      gradient.addColorStop(0, a);
      gradient.addColorStop(1, b);
      return gradient;
    };
    const box = (x, y, w, h, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fill();
    };
    const line = (path, color, width) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.stroke(new Path2D(path));
    };

    const metal = grad('#f1f2ef', '#89979e');
    const dark = grad('#42505b', '#151d29');
    const white = grad('#ffffff', '#d2d2cc');
    g.shadowColor = '#23354442';
    g.shadowBlur = 20;
    g.shadowOffsetY = 13;

    if (item.id === 1) {
      for (const [x, y] of [[-85, -40], [-96, 0], [-85, 40]]) box(x, y - 6, 55, 12, 2, metal);
      box(-55, -58, 131, 119, 20, white);
      g.shadowColor = 'transparent';
      box(15, -55, 63, 113, 18, '#faf9f4');
      box(35, -17, 20, 40, 10, '#c9c9c6');
      box(38, -14, 14, 34, 8, '#263038');
      box(44, -9, 3, 24, 2, '#9cbab9');
      g.fillStyle = '#858884';
      g.font = 'bold 12px Arial';
      g.fillText('20W', -40, 36);
    } else if (item.id === 2) {
      g.rotate(0.55);
      box(-49, -78, 98, 156, 47, dark);
      g.shadowColor = 'transparent';
      box(-46, -77, 92, 147, 45, grad('#677887', '#263440', 50));
      line('M0 -76V-12 M-45 -12Q0 0 45 -12', '#17212d', 1.8);
      box(-8, -56, 16, 36, 8, '#18232c');
      box(-5, -52, 10, 26, 5, '#9aa6a7');
      for (let y = -49; y < -27; y += 4) box(-4, y, 8, 1, 0, '#485562');
      box(-4, 34, 8, 3, 1, '#9fbbb7');
    } else if (item.id === 3 || item.id === 6) {
      const hub = item.id === 6;
      line('M-18 0C-80 0 -64 -53 -111 -53', '#303c47', 10);
      box(-138, -64, 34, 22, 5, dark);
      box(-155, -61, 18, 16, hub ? 1 : 5, metal);
      box(-22, -39, hub ? 162 : 133, 78, 10, metal);
      g.shadowColor = 'transparent';
      box(-20, -38, hub ? 158 : 129, 69, 9, grad('#dfe3e4', '#a5b1b7'));
      if (hub) {
        for (let i = 0; i < 4; i++) {
          box(-6 + i * 34, -17, 24, 38, 2, '#24333e');
          box(-3 + i * 34, -14, 5, 32, 1, '#5489a6');
        }
      } else {
        box(84, -33, 27, 65, 6, '#65717b');
        box(89, -22, 17, 43, 4, '#202b34');
        box(94, -16, 4, 31, 1, '#bda579');
        g.fillStyle = '#445565';
        g.font = 'bold 13px Arial';
        g.fillText('HDMI', 13, 3);
      }
    } else if (item.id === 4) {
      const path = 'M-126 25C-62 24 -86 -65 0 -65C103 -65 105 64 0 64C-94 64 -95 -48 0 -48C83 -48 80 48 0 48C-62 48 -66 -31 0 -31C80 -31 65 6 127 6';
      line(path, '#253d51', 10);
      g.shadowColor = 'transparent';
      line(path, '#678197', 4);
      for (const [x, y, d] of [[-125, 25, -1], [125, 6, 1]]) {
        g.save();
        g.translate(x, y);
        g.scale(d, 1);
        box(-4, -10, 30, 20, 5, dark);
        box(25, -7, 15, 14, 4, metal);
        g.restore();
      }
    } else {
      g.rotate(0.095);
      box(-151, -56, 302, 117, 9, dark);
      g.shadowColor = 'transparent';
      box(-150, -57, 300, 110, 8, '#545d65');
      for (let r = 0; r < 5; r++) {
        for (let j = 0; j < 15; j++) {
          if (r === 4 && j > 3 && j < 10) continue;
          const x = -142 + j * 19;
          const y = -49 + r * 20;
          const w = r === 4 && j === 3 ? 131 : 17;
          box(x, y, w, 17, 3, r === 0 && j === 0 ? '#b25a43' : '#25303a');
          if (w < 20) box(x + 4, y + 4, 4, 2, 1, '#bcc6ca');
        }
      }
    }
    return canvas;
  }

  function card(item, expanded = false) {
    const outer = make(expanded ? 'div' : 'article', '');
    const body = make('div', 'info');
    const row = make('div', 'row');
    row.append(make('span', 'tag', item.offer), make('span', 'state' + (item.status === 'Reserved' ? ' held' : ''), item.status));

    const title = make('h2', '', item.name);
    if (expanded) title.id = 'ea-title';
    body.append(row, title, make('p', '', item.description));

    if (expanded) {
      const details = make('dl', '');
      for (const [label, value] of [['Condition', item.condition], ['Campus', item.campus], ['Pickup', item.pickup]]) {
        const pair = make('div', '');
        pair.append(make('dt', '', label), make('dd', '', value));
        details.append(pair);
      }
      body.append(details, make('p', '', item.extra), make('p', 'note', 'Sample listing for demonstration. No real pickup is arranged.'));

      if (item.status === 'Available') {
        const message = make('a', 'btn btn-primary', 'Message about this item');
        message.href = 'messages.html?item=' + encodeURIComponent('electronic:' + item.id) +
          '&title=' + encodeURIComponent(item.name);
        body.append(message);
      } else {
        body.append(make('strong', '', 'This item is currently reserved.'));
      }
    } else {
      const meta = make('div', 'row meta');
      meta.append(make('span', '', item.condition), make('span', '', item.campus));
      const button = make('button', 'btn btn-ghost', 'View details');
      button.type = 'button';
      button.setAttribute('aria-label', 'View details for ' + item.name);
      button.onclick = () => {
        $('detail').replaceChildren(card(item, true));
        $('dialog').showModal();
      };
      body.append(meta, button);
    }

    outer.append(picture(item), body);
    return outer;
  }

  const fields = ['category', 'condition', 'status'];
  for (const key of fields) {
    for (const value of new Set(items.map((item) => item[key]))) {
      $(key).add(new Option(value, value));
    }
  }

  function matching(query, filters, sort) {
    const clean = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const words = query.replace(/\busb[ -]+([ac])\b/gi, 'usb$1').trim().split(/\s+/).map(clean);
    const results = items.filter((item) => {
      const content = [item.name, item.category, item.description, item.campus, item.offer, item.pickup]
        .map(clean).join(' ');
      return fields.every((key) => !filters[key] || filters[key] === item[key]) &&
        words.every((word) => content.includes(word));
    });
    if (sort === 'name') results.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'free') results.sort((a, b) => a.offer.localeCompare(b.offer));
    return results;
  }

  function render() {
    const filters = Object.fromEntries(fields.map((key) => [key, $(key).value]));
    const results = matching($('q').value, filters, $('sort').value);
    $('grid').replaceChildren(...results.map((item) => card(item)));
    $('count').textContent = results.length + ' of ' + items.length + ' sample listings';
    $('empty').hidden = results.length > 0;
    $('grid').hidden = !results.length;
  }

  $('filters').onsubmit = (event) => { event.preventDefault(); render(); };
  $('q').oninput = render;
  for (const key of [...fields, 'sort']) $(key).onchange = render;
  $('filters').onreset = () => {
    $('sort').value = 'recent';
    queueMicrotask(() => { render(); $('q').focus(); });
  };
  $('reset').onclick = () => $('filters').reset();
  $('dialog').querySelector('.close').onclick = () => $('dialog').close();
  $('dialog').onclick = (event) => { if (event.target === $('dialog')) $('dialog').close(); };

  render();
})();
