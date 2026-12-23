(function () {
  'use strict';

  // All geometry uses the same coordinate system as the platform.
  const floorY = 132;
  const seatAngle = 1.1;
  const orbitRadius = .321 / Math.sin(seatAngle);
  const exitSlope = orbitRadius * seatAngle * Math.cos(seatAngle);
  const svgNS = 'http://www.w3.org/2000/svg';

  function svgNode(tag, attributes) {
    const node = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  function platform(stats) {
    const deck = svgNode('svg', {
      class: 'atlas-deck', viewBox: '0 0 1000 300', 'aria-hidden': true
    });
    deck.innerHTML = `
      <defs>
        <linearGradient id="rim" x2="1" y2="0">
          <stop stop-color="#304f50"/><stop offset=".09" stop-color="#112932"/>
          <stop offset=".5" stop-color="#20474b"/><stop offset=".91" stop-color="#102329"/>
          <stop offset="1" stop-color="#426966"/>
        </linearGradient>
        <linearGradient id="edge" x2="0" y2="1">
          <stop stop-color="#0d3034"/><stop offset=".53" stop-color="#133b40"/>
          <stop offset="1" stop-color="#061e28"/>
        </linearGradient>
        <radialGradient id="surface" cx=".5" cy=".33" r=".68">
          <stop stop-color="#64e3ce" stop-opacity=".58"/>
          <stop offset=".66" stop-color="#21675e" stop-opacity=".82"/>
          <stop offset="1" stop-color="#0d3643" stop-opacity=".98"/>
        </radialGradient>
        <linearGradient id="halo" x2="0" y2="1">
          <stop stop-color="#80fbe2" stop-opacity=".95"/><stop offset="1" stop-color="#9cf9ee" stop-opacity=".2"/>
        </linearGradient>
        <linearGradient id="glint">
          <stop stop-color="#affdea" stop-opacity=".1"/><stop offset=".22" stop-color="#affdea"/>
          <stop offset=".5" stop-color="white"/><stop offset=".78" stop-color="#affdea"/>
          <stop offset="1" stop-color="#affdea" stop-opacity=".1"/>
        </linearGradient>
      </defs>
      <ellipse cx="500" cy="159" rx="468" ry="118" fill="#021d1f" opacity=".6" class="floor-shadow"/>
      <path d="M30 120 A470 115 0 0 0 970 120 V145 A470 120 0 0 1 30 145 Z" fill="url(#rim)" stroke="#0d2e34" stroke-width="4"/>
      <path d="M30 119 V145 A470 120 0 0 0 970 145 V119 A470 115 0 0 1 30 119 Z" fill="url(#edge)"/>
      <path d="M31 137 A469 120 0 0 0 969 137" stroke="#509286" fill="none" stroke-width="2"/>
      <path d="M32 146 A468 120 0 0 0 968 146" stroke="url(#glint)" fill="none" stroke-width="2"/>
      <ellipse cx="500" cy="120" rx="470" ry="115" fill="url(#surface)" stroke="url(#halo)" stroke-width="3"/>
      <ellipse cx="500" cy="120" rx="455" ry="107" fill="none" stroke="#befff6" stroke-opacity=".44"/>
      <ellipse cx="500" cy="120" rx="420" ry="95" fill="none" stroke="#bcfbef" stroke-opacity=".28" stroke-width="2"/>
      <g transform="translate(500 120) scale(1 .23)" fill="none" stroke="#c8fff1">
        <circle r="367" opacity=".35" stroke-width="3"/>
        <circle r="286" opacity=".32" stroke-width="4"/>
        <circle r="277" opacity=".15" stroke-width="9"/>
        <path d="M-277 0 H-58 M58 0 H277" opacity=".4" stroke-width="15"/>
        <circle r="62" opacity=".4" stroke-width="10"/>
        <circle r="41" opacity=".38" stroke-width="6"/>
        <g class="deck-scale" opacity=".68"></g>
      </g>
      <path d="M30 120 A470 115 0 0 0 970 120" fill="none" stroke="#092932" stroke-width="16"/>
      <path d="M30 120 A470 115 0 0 0 970 120" fill="none" stroke="url(#glint)" stroke-width="2"/>
      <path d="M494 275 H506 L500 282 Z" fill="#ffe596"/>
    `;
    const scale = deck.querySelector('.deck-scale');
    for (let i = 0; i < 120; i++) {
      const major = i % 5 === 0;
      scale.append(svgNode('line', {
        x1: 0, x2: 0, y1: major ? 367 : 388, y2: 404,
        'stroke-width': major ? 3 : 1.5, transform: `rotate(${i * 3})`
      }));
    }

    // The six meters span equal horizontal intervals of the visible rim.
    const front = x => 120 + 115 * Math.sqrt(1 - ((x - 500) / 470) ** 2);
    const meters = stats.map((key, i) => {
      const left = 58 + 150 * i;
      const right = left + 134;
      const mid = (left + right) / 2;
      const path = `M${left} ${front(left)} A470 115 0 0 0 ${right} ${front(right)}`;
      const group = svgNode('g', {class: 'meter stat-' + i});
      const track = svgNode('path', {d: path, fill: 'none', stroke: '#466168', 'stroke-width': 8});
      const fill = svgNode('path', {
        d: path, fill: 'none', stroke: 'currentColor', 'stroke-width': 8,
        'stroke-linecap': 'butt', pathLength: 255, 'stroke-dasharray': '255 255'
      });
      const labelY = front(mid) + 20;
      const tilt = Math.atan2(front(right) - front(left), right - left) * 180 / Math.PI;
      const label = svgNode('text', {
        x: mid, y: labelY, 'text-anchor': 'middle',
        transform: `rotate(${tilt} ${mid} ${labelY})`
      });
      label.textContent = ['HP', 'ATK', 'DEF', 'SP. ATK', 'SP. DEF', 'SPEED'][i];
      group.append(track, fill, label);
      deck.append(group);
      return {key, fill};
    });
    return {
      deck,
      turn(angle) { scale.setAttribute('transform', `rotate(${angle})`); },
      display(p) {
        for (const {key, fill} of meters) fill.style.strokeDashoffset = 255 - p[key];
      }
    };
  }

  // Keep both the neighbours and the featured artwork mounted during a turn.
  function create(stage, rows, start, stats, onSelection, onProfile) {
    const disc = platform(stats);
    stage.append(disc.deck);
    const places = new Map();
    const moving = () => !window.AtlasMotion || AtlasMotion.active();
    const wrap = index => ((index % rows.length) + rows.length) % rows.length;
    let selected = start;
    let position = start;
    let animation = 0;
    let jump = null;
    let gesture = null;
    let dragged = false;

    function updateArt(place) {
      const still = window.POKEMON_IMAGES[place.name];
      const clip = window.POKEMON_ANIMATED[place.name];
      const src = moving() && !place.failed && clip ? clip : still;
      if (place.img.getAttribute('src') !== src) place.img.src = src;
      place.img.classList.toggle('game-sprite', src === clip);
    }

    function makePlace(row) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'stage-place';
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      const place = {name: row.Name, button, img};
      img.addEventListener('error', () => {
        if (!place.failed && img.classList.contains('game-sprite')) {
          place.failed = true;
          updateArt(place);
        } else {
          img.hidden = true;
          button.textContent = row.Name;
        }
      });
      updateArt(place);
      button.append(img);
      button.addEventListener('click', () => {
        if (row === rows[wrap(selected)]) onProfile(row.Name);
        else select(row.Name);
      });
      stage.append(button);
      return place;
    }

    function paint() {
      const visible = new Set();
      const center = Math.round(position);
      for (let seat = center - 2; seat <= center + 2; seat++) {
        const offset = seat - position;
        const distance = Math.abs(offset);
        if (distance >= 1.84) continue;
        // On a long jump, carry the old centre out alongside the chosen result.
        let row = rows[wrap(seat)];
        if (jump && seat === jump.seat) row = jump.row;
        visible.add(row.Name);
        if (!places.has(row.Name)) places.set(row.Name, makePlace(row));
        const place = places.get(row.Name);
        const active = seat === selected;
        const button = place.button;
        // A shallow orbit gives the side positions depth, then continues offstage.
        const theta = Math.min(distance, 1) * seatAngle;
        const depth = (1 - Math.cos(theta)) / (1 - Math.cos(seatAngle));
        const side = Math.sin(theta) * orbitRadius + Math.max(0, distance - 1) * exitSlope;
        const size = 1 - .53 * depth - Math.max(0, distance - 1) * .28;
        const x = Math.sign(offset) * side * 100;
        const y = (floorY - 300 - depth * 45) / 10;
        button.style.transform = `translate3d(calc(-50% + ${x}cqw), ${y}cqw, 0) scale(${size})`;
        button.style.zIndex = String(10 - Math.round(distance * 4));
        const fade = Math.min(1, (1.84 - distance) / .84);
        button.style.opacity = String(jump && seat === jump.seat ? fade * (1 - distance) : fade);
        button.style.setProperty('--depth', depth);
        if (place.active !== active) {
          place.active = active;
          button.setAttribute('aria-label', (active ? 'Open profile for ' : 'Select ') + row.Name);
          button.setAttribute('aria-current', String(active));
        }
        const inactive = Math.abs(seat - selected) > 1;
        if (button.inert !== inactive) button.inert = inactive;
      }
      for (const [name, item] of places) {
        if (visible.has(name)) continue;
        item.button.remove();
        places.delete(name);
      }
      disc.turn(-position * 18);
    }

    function settle() {
      cancelAnimationFrame(animation);
      const from = position;
      const distance = selected - from;
      if (!moving() || Math.abs(distance) < .001) {
        position = selected;
        jump = null;
        paint();
        return;
      }
      const startTime = performance.now();
      const duration = Math.min(680, 290 + Math.abs(distance) * 260);
      function tick(now) {
        if (!stage.isConnected) return;
        const t = Math.min(1, Math.max(0, (now - startTime) / duration));
        const ease = 1 - (1 - t) ** 3 * (1 + 2 * t);
        position = from + distance * ease;
        if (jump && t === 1) jump = null;
        paint();
        if (t < 1) animation = requestAnimationFrame(tick);
      }
      animation = requestAnimationFrame(tick);
    }

    function go(delta) {
      gesture = null;
      stage.classList.remove('is-dragging');
      if (delta) {
        // A distant search result gets one entrance, even across the wrap point.
        jump = null;
        if (Math.abs(delta) > 3) {
          position = selected + delta - Math.sign(delta);
          jump = {seat: position, row: rows[wrap(selected)]};
        } else if (Math.abs(selected + delta - position) > 3) {
          position = selected + delta - Math.sign(delta) * 3;
        }
        selected += delta;
        const row = rows[wrap(selected)];
        disc.display(row);
        onSelection(row, wrap(selected));
      }
      settle();
    }

    function select(name) {
      const index = rows.findIndex(row => row.Name === name);
      if (index === -1) return;
      let delta = index - wrap(selected);
      if (Math.abs(delta) > rows.length / 2) delta -= Math.sign(delta) * rows.length;
      go(delta);
    }

    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      dragged = false;
      gesture = {
        id: event.pointerId, x: event.clientX, y: event.clientY,
        width: stage.clientWidth, time: event.timeStamp, initial: position
      };
    });
    stage.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!dragged) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          gesture = null;
          return;
        }
        if (!event.buttons) {
          gesture = null;
          return;
        }
        dragged = true;
        jump = null;
        stage.setPointerCapture(event.pointerId);
        stage.classList.add('is-dragging');
        cancelAnimationFrame(animation);
        gesture.initial = position;
      }
      if (!moving()) return;
      const shift = Math.max(-1.25, Math.min(1.25, dx / (gesture.width * .36)));
      position = gesture.initial - shift;
      paint();
    });

    function release(event) {
      if (gesture?.id !== event.pointerId) return;
      stage.classList.remove('is-dragging');
      const dx = event.clientX - gesture.x;
      const fast = Math.abs(dx) / Math.max(1, event.timeStamp - gesture.time) > .42;
      const threshold = fast ? 18 : Math.min(76, gesture.width * .13);
      const committed = dragged && event.type === 'pointerup' && Math.abs(dx) >= threshold;
      gesture = null;
      if (dragged) go(committed ? -Math.sign(dx) : 0);
    }
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('lostpointercapture', event => {
      // Touch starts with implicit capture on the individual image button.
      if (event.target === stage) release(event);
    });
    stage.addEventListener('click', event => {
      if (dragged && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);

    disc.display(rows[start]);
    paint();
    return {
      select, go,
      syncMotion() {
        for (const place of places.values()) updateArt(place);
        settle();
      }
    };
  }

  window.AtlasShowcase = {create};
})();
