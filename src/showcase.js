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
        <clipPath id="dial-face"><ellipse cx="500" cy="120" rx="467" ry="112"/></clipPath>
        <linearGradient id="dial-tint" x2="0" y2="1">
          <stop stop-color="#cdffff" stop-opacity=".42"/>
          <stop offset=".17" stop-color="#9eeafa" stop-opacity=".22"/>
          <stop offset=".52" stop-color="#123c56" stop-opacity=".24"/>
          <stop offset=".93" stop-color="#123649" stop-opacity=".46"/>
          <stop offset="1" stop-color="#75e5f4" stop-opacity=".54"/>
        </linearGradient>
        <linearGradient id="dial-crystal">
          <stop stop-color="#faffff"/><stop offset=".036" stop-color="#76cddc"/>
          <stop offset=".1" stop-color="#eeffff"/><stop offset=".21" stop-color="#95e3ee" stop-opacity=".55"/>
          <stop offset=".44" stop-color="#fbffff"/><stop offset=".6" stop-color="#6fb3d1"/>
          <stop offset=".78" stop-color="#a5eff7"/><stop offset=".91" stop-color="#fff9df"/>
          <stop offset=".985" stop-color="#73c3df"/><stop offset="1" stop-color="#e7ffff"/>
        </linearGradient>
        <linearGradient id="dial-wall">
          <stop stop-color="#adf7ff" stop-opacity=".94"/>
          <stop offset=".025" stop-color="#2c8291" stop-opacity=".58"/>
          <stop offset=".06" stop-color="#082233" stop-opacity=".8"/>
          <stop offset=".27" stop-color="#082234" stop-opacity=".92"/>
          <stop offset=".5" stop-color="#163d4c" stop-opacity=".85"/>
          <stop offset=".84" stop-color="#071924" stop-opacity=".97"/>
          <stop offset=".95" stop-color="#0a273b" stop-opacity=".86"/>
          <stop offset=".985" stop-color="#52a6b6" stop-opacity=".68"/>
          <stop offset="1" stop-color="#dbffff"/>
        </linearGradient>
        <linearGradient id="dial-flare" x1="0" y1="0" x2="1" y2=".18">
          <stop stop-color="#eaffff" stop-opacity="0"/>
          <stop offset=".42" stop-color="#ecffff" stop-opacity=".11"/>
          <stop offset=".76" stop-color="#ffffff" stop-opacity=".29"/>
          <stop offset="1" stop-color="#efffff" stop-opacity=".02"/>
        </linearGradient>
        <radialGradient id="dial-focus">
          <stop stop-color="#b7faff" stop-opacity=".08"/>
          <stop offset=".82" stop-color="#77ebff" stop-opacity=".04"/>
          <stop offset=".98" stop-color="#abfaff" stop-opacity=".32"/>
          <stop offset="1" stop-color="#f0ffff" stop-opacity=".1"/>
        </radialGradient>
      </defs>
      <!-- The bevel is below the stat tracks, so reflections cannot wash out a value. -->
      <path d="M30 120 A470 115 0 0 0 970 120 V149 A470 121 0 0 1 30 149 Z"
            fill="url(#dial-wall)" fill-opacity=".8" stroke="url(#dial-crystal)" stroke-width="2"/>
      <path d="M31 144 A469 122 0 0 0 969 144" fill="none" stroke="#91e6fa" stroke-opacity=".3" stroke-width="5"/>
      <path d="M31 149 A469 121 0 0 0 969 149" fill="none" stroke="url(#dial-crystal)" stroke-width="2.5"/>
      <ellipse cx="500" cy="120" rx="470" ry="115" fill="url(#dial-tint)" fill-opacity=".53" stroke="url(#dial-crystal)" stroke-width="4"/>
      <ellipse cx="500" cy="120" rx="460" ry="109" fill="none" stroke="#092740" stroke-opacity=".34" stroke-width="6"/>
      <ellipse cx="500" cy="120" rx="456" ry="106" fill="none" stroke="url(#dial-crystal)" stroke-width="2"/>
      <ellipse cx="500" cy="120" rx="430" ry="100" fill="url(#dial-focus)" fill-opacity=".7" stroke="#d2ffff" stroke-opacity=".55" stroke-width="1.5"/>
      <g transform="translate(500 120) scale(1 .23)" fill="none" stroke="#d9fcff">
        <circle r="366" opacity=".65" stroke-width="2.5"/>
        <circle r="281" opacity=".54" stroke-width="4"/>
        <circle r="272" opacity=".16" stroke-width="10"/>
        <path d="M-270 0 H-58 M58 0 H270" opacity=".42" stroke-width="13"/>
        <circle r="61" opacity=".48" stroke-width="10"/>
        <circle r="42" opacity=".44" stroke-width="5"/>
        <g class="deck-scale"></g>
      </g>
      <g clip-path="url(#dial-face)" class="dial-reflections">
        <g class="dial-sheen">
          <path d="M244 0H492L228 236H-20Z" fill="url(#dial-flare)"/>
          <path d="M502 0H530L266 236H238Z" fill="#e5ffff" opacity=".12"/>
          <path d="M903 0H1074L810 236H639Z" fill="url(#dial-flare)" opacity=".8"/>
          <path d="M887 0H892L628 236H623Z" fill="#fff9de" opacity=".19"/>
        </g>
        <path d="M27 136 Q106 34 503 18 Q802 13 973 109 V-5 H27Z" fill="#edffff" opacity=".17"/>
      </g>
      <path d="M31 116 A469 115 0 0 0 969 116" fill="none" stroke="#c3ffff" stroke-width="6" stroke-opacity=".54"/>
      <path d="M30 120 A470 115 0 0 0 970 120" fill="none" stroke="#071d2b" stroke-opacity=".93" stroke-width="14"/>
      <path d="M30 112 A470 115 0 0 0 970 112" fill="none" stroke="url(#dial-crystal)" stroke-width="2.5"/>
      <path d="M491 274 H509 L500 283 Z" fill="#ffe4a2" stroke="#473b27" stroke-width="1"/>
    `;
    const scale = deck.querySelector('.deck-scale');
    const sheen = deck.querySelector('.dial-sheen');
    for (let i = 0; i < 120; i++) {
      const major = i % 5 === 0;
      const cardinal = i % 10 === 0;
      scale.append(svgNode('line', {
        x1: 0, x2: 0, y1: major ? 371 : 391, y2: 418,
        stroke: cardinal ? '#ffe3a1' : '#d9fcff', opacity: major ? .98 : .68,
        'stroke-width': cardinal ? 6 : major ? 3.5 : 1.8, transform: `rotate(${i * 3})`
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
      turn(angle) {
        scale.setAttribute('transform', `rotate(${angle})`);
        const shift = 158 * Math.sin(angle * Math.PI / 180);
        sheen.setAttribute('transform', `translate(${shift.toFixed(2)} 0)`);
      },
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
    // A distant result travels one visual step. Preserve the dial angle when
    // switching back to real row indices, including interrupted searches.
    let dialOffset = 0;
    let dialPosition = start;
    function landJump(seat) {
      dialOffset = dialPosition - seat;
      position = seat;
      jump = null;
    }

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
      dialPosition = position + dialOffset + direction * blend;
      disc.turn(-dialPosition * 18);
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
        landJump(jump.to);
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
      if (jump) landJump(selected);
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
        if (jump) landJump(selected);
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
