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

    // Measure distance along the projected ellipse so equal stats occupy equal arcs.
    const front = x => 120 + 115 * Math.sqrt(1 - ((x - 500) / 470) ** 2);
    const lengths = [0];
    for (let x = 59; x <= 942; x++) {
      lengths.push(lengths.at(-1) + Math.hypot(1, front(x) - front(x - 1)));
    }
    function xAt(length) {
      const i = lengths.findIndex(d => d >= length);
      if (i < 0) return 942;
      if (i === 0) return 58;
      return 57 + i + (length - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
    }
    const gap = 16;
    const span = (lengths.at(-1) + gap) / stats.length - gap;
    const meters = stats.map((key, i) => {
      const origin = (span + gap) * i;
      const left = xAt(origin);
      const right = xAt(origin + span);
      const mid = xAt(origin + span / 2);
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
  function create(stage, rows, start, stats, onSelection, onProfile, onRest = () => {}) {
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

    // Arrow input queues destinations. The displayed record follows the nearest seat.
    const warm = new Map();
    function preload(center) {
      const wanted = new Set();
      if (!navigator.connection?.saveData) {
        for (const step of [-2, -1, 0, 1, 2]) {
          const name = rows[wrap(center + step)].Name;
          wanted.add(window.POKEMON_IMAGES[name]);
          if (moving()) wanted.add(window.POKEMON_ANIMATED[name]);
        }
      }
      for (const src of warm.keys()) if (!wanted.has(src)) warm.delete(src);
      for (const src of wanted) {
        if (!src || warm.has(src)) continue;
        const img = new Image();
        img.fetchPriority = 'low';
        img.src = src;
        warm.set(src, img);
      }
    }

    let target = start;
    let velocity = 0;
    let lastTime = 0;
    let lastRest = start;
    function paint(blend = 0) {
      const visible = new Set();
      const center = jump && blend >= .5 ? jump.to : Math.round(position);
      const direction = jump ? Math.sign(jump.to - position) : 0;
      function layer(origin, opacity, shift, primary) {
        const nearest = Math.round(origin);
        for (let seat = nearest - 2; seat <= nearest + 2; seat++) {
          const offset = seat - origin;
          const distance = Math.abs(offset);
          if (distance >= 1.84) continue;
          const row = rows[wrap(seat)];
          visible.add(row.Name);
          if (!places.has(row.Name)) places.set(row.Name, makePlace(row));
          const place = places.get(row.Name);
          const active = primary && seat === center;
          const button = place.button;
          const theta = Math.min(distance, 1) * seatAngle;
          const depth = (1 - Math.cos(theta)) / (1 - Math.cos(seatAngle));
          const side = Math.sin(theta) * orbitRadius + Math.max(0, distance - 1) * exitSlope;
          const size = (1 - .53 * depth - Math.max(0, distance - 1) * .28) * (.83 + .17 * opacity);
          const x = Math.sign(offset) * side * 100 + shift;
          const y = (floorY - 300 - depth * 45) / 10;
          button.style.transform = `translate3d(calc(-50% + ${x}cqw), ${y}cqw, 0) scale(${size})`;
          button.style.zIndex = String((primary ? 20 : 10) - Math.round(distance * 4));
          button.style.opacity = String(opacity * Math.min(1, (1.84 - distance) / .84));
          button.style.setProperty('--depth', depth);
          if (place.active !== active) {
            place.active = active;
            button.setAttribute('aria-label', (active ? 'Open profile for ' : 'Select ') + row.Name);
            button.setAttribute('aria-current', String(active));
          }
          const inactive = !primary || Math.abs(seat - center) > 1;
          if (button.inert !== inactive) button.inert = inactive;
        }
      }
      // If search interrupts a turn, align the old trio by the crossover.
      const remaining = Math.max(0, 1 - 2 * blend);
      const oldCenter = Math.round(position);
      const outgoing = oldCenter + (position - oldCenter) * remaining ** 2;
      layer(outgoing, 1 - blend, -direction * blend * 10, blend < .5);
      if (jump) layer(jump.to, blend, direction * (1 - blend) * 10, blend >= .5);
      for (const [name, item] of places) {
        if (visible.has(name)) continue;
        item.button.remove();
        places.delete(name);
      }
      disc.turn(-position * 18 - direction * blend * 18);
      if (center !== selected) {
        selected = center;
        const row = rows[wrap(center)];
        disc.display(row);
        onSelection(row, wrap(center));
        preload(center);
      }
    }

    function finish() {
      cancelAnimationFrame(animation);
      animation = velocity = 0;
      jump = null;
      position = target;
      paint();
      if (lastRest !== selected) {
        lastRest = selected;
        onRest(rows[wrap(selected)]);
      }
    }

    function tick(now) {
      animation = 0;
      if (!stage.isConnected) return;
      const dt = Math.max(0, Math.min(.05, (now - lastTime) / 1000));
      lastTime = now;
      if (jump) {
        // Keep both trios mounted while the destination artwork loads and fades in.
        const incoming = places.get(rows[wrap(jump.to)].Name);
        if (!incoming.img.complete && now < jump.deadline) jump.start = now;
        const t = Math.max(0, Math.min(1, (now - jump.start) / 300));
        paint(t * t * (3 - 2 * t));
        if (t < 1) {
          animation = requestAnimationFrame(tick);
          return;
        }
        position = jump.to;
        jump = null;
        paint();
        settle();
        return;
      }
      // Exact critically damped motion keeps its velocity when input repeats.
      const error = position - target;
      const rate = 16;
      const decay = Math.exp(-rate * dt);
      const slope = velocity + rate * error;
      position = target + (error + slope * dt) * decay;
      velocity = (velocity - slope * rate * dt) * decay;
      if (Math.abs(position - target) < .002 && Math.abs(velocity) < .04) return finish();
      paint();
      animation = requestAnimationFrame(tick);
    }

    function settle() {
      if (!moving()) return finish();
      if (jump) return;
      if (Math.abs(position - target) < .002) return finish();
      if (Math.abs(target - position) > 3.75) {
        velocity = 0;
        const start = performance.now();
        jump = {to: target, start, deadline: start + 220};
        paint();
      }
      if (!animation) {
        lastTime = performance.now();
        animation = requestAnimationFrame(tick);
      }
    }

    function go(delta) {
      gesture = null;
      stage.classList.remove('is-dragging');
      target += delta;
      settle();
    }

    function select(name) {
      const index = rows.findIndex(row => row.Name === name);
      if (index === -1) return;
      // A second explicit choice replaces the old destination.
      if (jump) {
        position = selected;
        jump = null;
      }
      target = selected;
      let delta = index - wrap(selected);
      if (Math.abs(delta) > rows.length / 2) delta -= Math.sign(delta) * rows.length;
      go(delta);
    }

    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      dragged = false;
      gesture = {
        id: event.pointerId, x: event.clientX, y: event.clientY,
        width: stage.clientWidth, lastX: event.clientX, lastTime: event.timeStamp, speed: 0
      };
    });
    stage.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!dragged) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
        if (Math.abs(dy) >= Math.abs(dx) || !event.buttons) {
          gesture = null;
          return;
        }
        dragged = true;
        cancelAnimationFrame(animation);
        animation = velocity = 0;
        if (jump) position = selected;
        jump = null;
        target = selected;
        gesture.initial = position;
        stage.setPointerCapture(event.pointerId);
        stage.classList.add('is-dragging');
      }
      const ms = Math.max(1, event.timeStamp - gesture.lastTime);
      const speed = (gesture.lastX - event.clientX) / ms;
      gesture.speed = .3 * gesture.speed + .7 * speed;
      gesture.lastTime = event.timeStamp;
      gesture.lastX = event.clientX;
      if (!moving()) return;
      const shift = Math.max(-2, Math.min(2, dx / (gesture.width * .36)));
      position = gesture.initial - shift;
      paint();
    });

    function release(event) {
      if (gesture?.id !== event.pointerId) return;
      const drag = gesture;
      gesture = null;
      if (!dragged) return;
      stage.classList.remove('is-dragging');
      if (event.type === 'pointerup') {
        const dx = drag.x - event.clientX;
        const speed = event.timeStamp - drag.lastTime > 85 ? 0 : drag.speed;
        const flick = speed * Math.sign(dx) > .42;
        if (Math.abs(dx) >= (flick ? 18 : Math.min(76, drag.width * .13))) {
          const steps = Math.abs(dx) / (drag.width * .36);
          const projected = steps + (flick ? Math.abs(speed) * 100 / (drag.width * .36) : 0);
          const count = moving() ? Math.min(3, Math.max(1, Math.round(projected))) : 1;
          target += Math.sign(dx) * count;
          if (speed * (target - position) > 0) {
            velocity = Math.sign(speed) * Math.min(12, Math.abs(speed) * 1000 / (drag.width * .36),
              16 * Math.abs(target - position));
          }
        }
      }
      settle();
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
    preload(start);
    paint();
    return {
      select, go,
      syncMotion() {
        preload(selected);
        for (const place of places.values()) updateArt(place);
        if (gesture && dragged) {
          gesture = null;
          stage.classList.remove('is-dragging');
        }
        settle();
      }
    };
  }

  window.AtlasShowcase = {create};
})();
