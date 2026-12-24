(function(){
'use strict';
const $=s=>document.querySelector(s), main=$('#main'), nav=$('#nav'), modal=$('#detail');
const stats=['HP','Attack','Defense','Special Attack','Special Defense','Speed'];
const statLabels={'HP':'HP','Attack':'Attack','Defense':'Defense','Special Attack':'Sp. Attack','Special Defense':'Sp. Defense','Speed':'Speed'};
const colors={Normal:'#656454',Fire:'#b34816',Water:'#2466b6',Electric:'#856511',Grass:'#397c30',Ice:'#287e87',Fighting:'#a02f29',Poison:'#86438d',Ground:'#876c23',Flying:'#705bb0',Psychic:'#bd3764',Bug:'#62781c',Rock:'#7b6b2e',Ghost:'#65508c',Dragon:'#5e47b4',Dark:'#5e4d43',Steel:'#5e7280',Fairy:'#a94e83'};
const types=Object.keys(colors), compareColors=['#78edda','#ffda86','#c1afff'];
const db={pokemon:[],moves:[],evolution:[],matchups:[]};
let pendingComparison=null,loaded=false,tab='Overview',page=0,movePage=0,selected=['Charizard','Blastoise','Venusaur'],filters={search:'',type:'All',gen:'All',forms:'All',min:0,sort:'Dex'},moveFilters={search:'',type:'All',cat:'All',sort:'Name'},evo='Bulbasaur',def1='Fire',def2='Flying',views=[];
function el(t,c,text){const n=document.createElement(t);if(c)n.className=c;if(text!==undefined)n.textContent=String(text);return n;}
function add(p,...nodes){nodes.forEach(n=>n&&p.appendChild(n));return p;}
function button(text,fn,c){const n=el('button',c,text);n.type='button';n.addEventListener('click',()=>{try{fn();}catch(e){error(e);}});return n;}
function image(name,c){const n=el('img',c);n.src=(window.POKEMON_IMAGES||{})[name]||'assets/bulbasaur.png';n.alt=name;n.loading='lazy';n.addEventListener('error',()=>{n.hidden=true;const p=n.parentElement;if(p&&!p.querySelector('.image-fallback')){const f=el('span','pokeball image-fallback');f.title='Artwork unavailable for '+name;p.appendChild(f);}});return n;}
function tags(p){const box=el('div','tags');p.types.forEach(t=>{const n=el('span','tag',t);n.style.setProperty('--type',colors[t]||'#444');n.style.setProperty('--tint',(colors[t]||'#444')+'18');box.appendChild(n);});return box;}
function field(parent,label,node,grow){const box=el('div','field'+(grow?' grow':''));const id='f-'+label.toLowerCase().replace(/[^a-z0-9]+/g,'-');node.id=id;const l=el('label','',label);l.htmlFor=id;add(box,l,node);parent.appendChild(box);return node;}
function select(values,current,fn){const n=el('select');values.forEach(v=>{const a=Array.isArray(v)?v:[v,v];const o=el('option','',a[1]);o.value=a[0];n.appendChild(o);});n.value=current;n.addEventListener('change',()=>{try{fn(n.value);}catch(e){error(e);}});return n;}
function search(value,placeholder,fn){
 const n=el('input');
 n.type='search';
 n.value=value;
 n.placeholder=placeholder;
 let timer;
 n.addEventListener('input',()=>{
  clearTimeout(timer);
  timer=setTimeout(()=>{
   // Reset, navigation and other filter changes may have retired this input.
   if(!n.isConnected)return;
   const active=document.activeElement;
   const start=n.selectionStart, end=n.selectionEnd;
   fn(n.value);
   if(active===n){
    const next=document.getElementById(n.id);
    if(next){next.focus({preventScroll:true}); next.setSelectionRange(start,end);}
   }else if(active?.id && !active.isConnected){
    document.getElementById(active.id)?.focus({preventScroll:true});
   }
  },220);
 });
 return n;
}
function dexQuery(value){
 return value.trim().toLowerCase().replace(/^#\s*(?=\d+$)/,'');
}
function matchesPokemon(p,query){
 return /^\d+$/.test(query) ? p.Dex===Number(query) : p.Name.toLowerCase().includes(query);
}
function clampPage(index,count,size){
 return Math.max(0,Math.min(index,Math.ceil(count/size)-1));
}
function heading(title,desc){const n=el('div','section-heading');add(n,add(el('div'),el('div','eyebrow','TRAINER’S FIELD NOTES'),el('h1','',title),el('p','',desc)));main.appendChild(n);return n;}
function panel(parent,title,desc){const p=el('section','panel');add(p,el('h2','',title),desc?el('p','',desc):null);parent.appendChild(p);return p;}
function note(p,text){p.appendChild(el('div','note',text));}
function error(e){if(window.AtlasMotion)AtlasMotion.clean();document.getElementById('compare-dock')?.remove();document.body.classList.remove('has-dock');const d=el('div','error','Could not load Pokémon Atlas: '+(e.message||String(e)));add(d,button('Try again',()=>location.reload()));main.replaceChildren(d);}
function empty(p,text){p.appendChild(el('div','empty',text));}
function goto(name){if(name!=='Compare')pendingComparison=null;if(window.AtlasAudio)AtlasAudio.stop();tab=name;render();window.scrollTo(0,0);}
function filtered(){const query=dexQuery(filters.search);let rows=db.pokemon.filter(p=>matchesPokemon(p,query)&&(filters.type==='All'||p.types.includes(filters.type))&&(filters.gen==='All'||p.Generation===+filters.gen)&&(filters.forms==='All'||(filters.forms==='Base'? !p.form:p.form))&&p.Total>=+filters.min);return rows.sort((a,b)=>filters.sort==='Name'?a.Name.localeCompare(b.Name):filters.sort==='Dex'?a.Dex-b.Dex||a.Name.localeCompare(b.Name):b[filters.sort]-a[filters.sort]||a.Dex-b.Dex);}
function filterBar(parent=main){const b=el('div','filters');parent.appendChild(b);const change=(key,v)=>{filters[key]=v;page=0;render();};field(b,'Search Pokémon',search(filters.search,'Name or Pokédex no.',v=>change('search',v)),true);field(b,'Type',select([['All','All types'],...types],filters.type,v=>change('type',v)));field(b,'Generation',select([['All','All generations'],...['I','II','III','IV','V','VI'].map((x,i)=>[String(i+1),'Generation '+x])],filters.gen,v=>change('gen',v)));field(b,'Forms',select([['All','All forms'],['Base','Base forms'],['Alternate','Alternate forms']],filters.forms,v=>change('forms',v)));if(tab==='Pokédex'){field(b,'Order by',select(['Dex','Name','Total','HP','Attack','Defense','Special Attack','Special Defense','Speed'],filters.sort,v=>change('sort',v)));}const n=el('input');n.type='number';n.min=0;n.max=1000;n.value=filters.min;n.addEventListener('change',()=>change('min',Math.min(1000,Math.max(0,+n.value||0))));field(b,'Min. stat total',n);add(b,button('Reset',()=>{filters={search:'',type:'All',gen:'All',forms:'All',min:0,sort:'Dex'};page=0;render();}));}
let chartObservers=[];
// One ordered, shared load for Compare and collection analytics.
let chartsReady;
function loadCharts(){
 if(!chartsReady) chartsReady=(async()=>{
  for(const item of document.querySelectorAll('[data-chart-src]')){
   await new Promise((resolve,reject)=>{
    const script=el('script');
    script.onload=resolve;
    script.onerror=()=>reject(new Error('Chart library unavailable'));
    script.src=item.dataset.chartSrc;
    document.head.appendChild(script);
   });
  }
 })();
 return chartsReady;
}
function chartTable(parent,spec,onClick){
 const rows=spec.data.values;
 const columns=spec.encoding.tooltip.map(t=>t.field);
 const details=el('details','chart-data'),summary=el('summary','','View chart data');
 const content=el('div');
 add(parent,add(details,summary,content));
 function draw(index){
  const table=el('table'),head=el('tr'),body=el('tbody');
  table.setAttribute('aria-label',parent.querySelector('h2').textContent);
  for(const field of columns)head.appendChild(el('th','',field));
  for(const row of rows.slice(index*20,index*20+20)){
   const tr=el('tr');
   columns.forEach((field,i)=>{
    const cell=el('td');
    if(!i && onClick){
     const action=button(row[field],()=>onClick(row));
     action.setAttribute('aria-label',(field==='Type'?'Filter by ':'View profile for ')+row[field]);
     cell.appendChild(action);
    }else cell.textContent=row[field];
    tr.appendChild(cell);
   });
   body.appendChild(tr);
  }
  content.replaceChildren(add(el('div','table-wrap'),add(table,add(el('thead'),head),body)));
  if(rows.length>20)pager(content,index,Math.ceil(rows.length/20),next=>{
   draw(next);
   summary.focus();
  });
 }
 details.addEventListener('toggle',()=>{if(details.open&&!content.firstChild)draw(0);});
 return details;
}
async function chart(parent,spec,onClick){
 const c=el('div','chart','Loading chart…');
 parent.appendChild(c);
 const data=chartTable(parent,spec,onClick);
 function fallback(){
  if(!c.isConnected)return;
  c.className='note';
  c.textContent='Chart unavailable. The values are listed below.';
  data.open=true;
 }
 try{
  await loadCharts();
  if(!c.isConnected)return;
  c.replaceChildren();
  const width=Math.max(240,(parent.clientWidth||500)-54);const base={width,height:300,background:'transparent',config:{font:'Segoe UI, system-ui, sans-serif',axis:{labelFontSize:13,titleFontSize:13,gridColor:'#35515d',domain:false,tickColor:'#58707d',labelColor:'#c5dbe2',titleColor:'#eaf6fa'},view:{stroke:null},legend:{labelFontSize:13,labelColor:'#d4e8f1',titleColor:'#f4fafb',title:null}}};const r=await vegaEmbed(c,Object.assign(base,spec),{actions:false,renderer:'svg'});
  if(!c.isConnected){r.view.finalize();return;}views.push(r.view);if(window.AtlasMotion)AtlasMotion.chart(c);if('ResizeObserver' in window){let oldWidth=width;const observer=new ResizeObserver(()=>{const next=Math.max(240,parent.clientWidth-54);if(Math.abs(next-oldWidth)>8&&c.isConnected){oldWidth=next;r.view.width(next).resize().runAsync().catch(fallback);}});observer.observe(parent);chartObservers.push(observer);}if(onClick)r.view.addEventListener('click',(event,item)=>{try{if(item&&item.datum&&(item.datum.Name||item.datum.Type))onClick(item.datum);}catch(e){error(e);}});
  if(spec.params){
   const controls=el('div','plot-tools');
   async function zoom(factor){
    try{
     for(const name of ['x','y']){
      const [lo,hi]=r.view.scale(name).domain(),mid=(lo+hi)/2;
      const half=(hi-lo)*factor/2;
      r.view.signal('atlasZoom_'+spec.encoding[name].field,factor?[mid-half,mid+half]:null);
     }
     await r.view.runAsync();
    }catch{fallback();}
   }
   add(controls,button('Zoom in',()=>zoom(.75)),button('Zoom out',()=>zoom(4/3)),button('Reset zoom',()=>zoom(0)));
   data.before(controls);
  }
 }catch{fallback();}
}
function kpistrip(rows,parent=main){const b=el('div','kpis');const avg=rows.length?Math.round(rows.reduce((a,p)=>a+p.Total,0)/rows.length):'—';const best=rows.slice().sort((a,b)=>b.Total-a.Total)[0];[[rows.length,'Pokémon forms',new Set(rows.map(p=>p.Dex)).size+' unique species'],[new Set(rows.flatMap(p=>p.types)).size,'Types represented','Dual types count toward both types'],[avg,'Average stat total','Mean across the filtered forms'],[best?best.Total:'—','Highest stat total',best?best.Name:'No matching Pokémon']].forEach(([v,l,d])=>{add(b,add(el('div','kpi'),el('small','',l),el('strong','',v),el('span','',d)));});parent.appendChild(b);}

let sceneName='Charizard',collectionExpanded=false;
const sceneFeatured=['Charmander','Squirtle','Bulbasaur','Charizard','Pikachu','Blastoise','Venusaur','Gengar','Dragonite','Eevee','Lucario','Gardevoir','Mewtwo','Snorlax','Lapras','Scizor','Arcanine','Gyarados','Raichu','Vaporeon','Jolteon','Flareon'];
function sceneCollection(){const featured=sceneFeatured.map(n=>db.pokemon.find(p=>p.Name===n)).filter(Boolean);return [...featured,...db.pokemon.filter(p=>!sceneFeatured.includes(p.Name)).sort((a,b)=>a.Dex-b.Dex||a.Name.localeCompare(b.Name))];}
function createFamilyIndex() {
  // Baby Pokémon can have higher Pokédex numbers than their evolutions.
  const parent = new Map();
  const children = new Map();
  for (const link of db.evolution) {
    const from = link['Evolving from'];
    const to = link['Evolving to'];
    parent.set(to, from);
    if (!children.has(from)) children.set(from, new Set());
    children.get(from).add(to);
  }
  const pokemon = new Map(db.pokemon.map(row => [row.Name, row]));
  return function familyOf(name) {
    const ancestors = new Set();
    let root = name;
    while (parent.has(root) && !ancestors.has(root)) {
      ancestors.add(root);
      root = parent.get(root);
    }
    const family = new Set([root]);
    for (const relative of family) {
      for (const child of children.get(relative) || []) family.add(child);
    }
    return [...family].map(n => pokemon.get(n)).filter(Boolean);
  };
}
let showcase = null;

function syncSceneMotion() {
  showcase?.syncMotion();
}

function quickFind() {
  if (tab !== 'Overview' || modal.open) return openPalette();
  openPalette(name => {
    showcase.select(name);
    const stage = main.querySelector('.scene-stage');
    stage.focus({preventScroll: true});
    if (stage.getBoundingClientRect().bottom < 120) window.scrollTo(0, 0);
  });
}

// Small inline strokes keep the instrument controls sharp at any scale.
function instrumentIcon(key) {
  const paths = {
    stats: 'M3 20h18M5 16v-5m7 5V4m7 12V8',
    shield: 'M12 2 21 6v5c0 5-4 9-9 11-5-2-9-6-9-11V6z M12 7v5m0 4h.01',
    family: 'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M12 8v4M5 16v-4h14v4M2 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M16 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    profile: 'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    compare: 'M3 7h17l-4-4m5 14H4l4 4'
  };
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('class', 'instrument-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  path.setAttribute('d', paths[key]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}

function finishSheet(panel) {
  for (const [selector, icon] of [
    ['.sheet-heading h2', 'stats'], ['.sheet-section h2', 'shield'],
    ['.sheet-section + .sheet-section h2', 'family'],
    ['.show-profile', 'profile'], ['.show-compare', 'compare']
  ]) panel.querySelector(selector).prepend(instrumentIcon(icon));

  const canReflect = matchMedia('(hover:hover) and (pointer:fine) and (min-width:901px)');
  const reflection = el('div', 'sheet-reflection');
  reflection.setAttribute('aria-hidden', 'true');
  panel.prepend(reflection);
  let frame;
  panel.addEventListener('pointermove', event => {
    if (frame || !canReflect.matches || !window.AtlasMotion?.active()) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!panel.isConnected) return;
      const rect = panel.getBoundingClientRect();
      reflection.style.setProperty('--shine-x', (event.clientX - rect.left) + 'px');
      reflection.style.setProperty('--shine-y', (event.clientY - rect.top) + 'px');
    });
  }, {passive:true});
  panel.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    reflection.style.removeProperty('--shine-x');
    reflection.style.removeProperty('--shine-y');
  });
}

function drawScene(scene) {
  const rows = sceneCollection();
  const familyOf = createFamilyIndex();
  const index = Math.max(0, rows.findIndex(p => p.Name === sceneName));
  const field = el('div', 'field-layout');
  const showcaseArea = el('div', 'showcase-area');
  const identity = el('div', 'scene-identity');
  const identifier = el('div', 'scene-id');
  const name = el('h1');
  const typeList = el('div', 'scene-types');
  const hear = button('Hear Pikachu', () => window.AtlasAudio?.cry(current), 'hear-cry');
  add(identity, identifier, name, add(el('div', 'scene-badges'), typeList, hear));

  const stage = el('div', 'scene-stage');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Pokémon showcase. Drag or use the left and right arrow keys.');
  const previous = button('', () => showcase.go(-1), 'stage-nav stage-prev');
  const next = button('', () => showcase.go(1), 'stage-nav stage-next');
  previous.setAttribute('aria-label', 'Previous Pokémon in carousel');
  next.setAttribute('aria-label', 'Next Pokémon in carousel');
  const orbit = add(el('div', 'scene-orbit'), stage, previous, next);

  const trail = el('section', 'carousel-trail');
  trail.setAttribute('aria-label', 'Pokémon carousel selectors');
  const count = el('span', 'trail-count');
  const hint = el('span', 'trail-hint', 'Drag or use the arrow keys');
  const touchHint = el('span', 'trail-touch', 'Swipe to browse');
  const trailHeading = add(el('div', 'trail-heading'), hint, touchHint, count);
  const thumbs = el('div', 'trail-thumbs');
  add(trail, trailHeading, thumbs);
  const compact = el('div', 'compact-stats');
  compact.setAttribute('aria-hidden', 'true');
  const readings = ['HP', 'ATK', 'DEF', 'SP. A', 'SP. D', 'SPE'].map((key, i) => {
    const value = el('b');
    compact.append(add(el('div', 'stat-' + i), el('span', '', key), value));
    return value;
  });
  add(showcaseArea, identity, orbit, compact, trail);

  // Keep the full database name for lookups, profiles and assistive technology.
  function formLabel(full) {
    const parts = full.match(/^(.+?)-\s*(.+) (Forme|Cloak|Mode|Size)$/);
    if (parts) return [parts[1], parts[2], parts[2] + ' ' + parts[3]];
    if (full.startsWith('Mega ')) {
      const species = full.slice(5).replace(/ [XY]$/, '');
      const form = 'Mega' + full.slice(5 + species.length);
      return [species, form, form];
    }
    return [full, '', ''];
  }
  const variant = el('span', 'scene-variant');
  identifier.after(variant);
  const tiles = new Map();
  function updateTrail(slot, initial) {
    const wanted = new Set();
    const animate = !initial && window.AtlasMotion?.active();
    const old = new Map();
    for (const [key, tile] of tiles) {
      if (animate) old.set(key, tile.getBoundingClientRect());
      for (const effect of tile.getAnimations()) effect.cancel();
    }
    for (let step = -3; step <= 3; step++) {
      const q = rows[(slot + step + rows.length) % rows.length];
      wanted.add(q.Name);
      let thumb = tiles.get(q.Name);
      if (!thumb) {
        thumb = button('', () => showcase.select(q.Name), 'trail-thumb');
        thumb.setAttribute('aria-label', 'Show ' + q.Name + ' in carousel');
        thumb.title = q.Name;
        const [species, form] = formLabel(q.Name);
        add(thumb, image(q.Name), el('span', '', species));
        if (form) thumb.append(el('b', 'thumb-form', form));
        tiles.set(q.Name, thumb);
      }
      thumb.setAttribute('aria-current', String(step === 0));
      const at = thumbs.children[step + 3];
      if (at !== thumb) thumbs.insertBefore(thumb, at || null);
    }
    for (const [key, tile] of tiles) {
      if (!wanted.has(key)) {
        tile.remove();
        tiles.delete(key);
      }
    }
    if (!animate) return;
    const positions = Array.from(tiles, ([key, tile]) => [tile, old.get(key), tile.getBoundingClientRect()]);
    for (const [tile, before, after] of positions) {
      if (!after.width) continue;
      const dx = before?.width ? before.left - after.left : 0;
      if (Math.abs(dx) < 1 && before?.width) continue;
      tile.animate([
        {transform: `translateX(${dx}px)`, opacity: before?.width ? 1 : 0},
        {transform: 'none', opacity: 1}
      ], {duration: 155, easing: 'ease-out'});
    }
  }


  const panel = el('aside', 'research-sheet');
  const score = el('strong', 'stat-total');
  const header = add(el('div', 'sheet-heading'), el('h2', '', 'Base stats'),
    add(el('div', 'sheet-total'), el('span', '', 'Total'), score));
  const grid = el('div', 'stat-grid');
  const bars = stats.map((key, i) => {
    const value = el('b');
    const fill = el('i');
    const meter = add(el('span', 'stat-meter'), fill);
    const label = el('span', 'stat-key', statLabels[key]);
    add(grid, add(el('div', 'stat-line stat-' + i), label, meter, value));
    return {key, value, fill};
  });
  const statScale = el('div', 'sheet-scale', 'Bars and platform share a 0–255 scale.');
  const weaknesses = el('div', 'scene-damage');
  const immunities = el('p', 'immunities');
  const lab = button('Type Lab', () => {
    [def1, def2 = 'None'] = current.types;
    goto('Type Lab');
  }, 'sheet-link');
  const matchups = add(el('section', 'sheet-section'),
    add(el('div', 'sheet-heading'), el('h2', '', 'Weaknesses'), lab),
    weaknesses, immunities, el('p', 'sheet-note', 'Incoming damage before abilities'));
  const family = el('div', 'family-portraits');
  const evolutions = button('View path', () => {
    evo = current.Name;
    goto('Evolution');
  }, 'sheet-link');
  const lineage = add(el('section', 'sheet-section'),
    add(el('div', 'sheet-heading'), el('h2', '', 'Evolution family'), evolutions), family);
  const actions = add(el('div', 'sheet-actions'),
    button('Full profile', () => detail(current.Name), 'show-profile'),
    button('Compare', () => openComparison(current.Name), 'show-compare'));
  add(panel, header, grid, statScale, matchups, lineage, actions);
  finishSheet(panel);
  add(field, showcaseArea, panel);
  scene.append(field);

  let current = rows[index];
  function display(p, slot, initial = false) {
    current = p;
    sceneName = p.Name;
    const generation = ['I', 'II', 'III', 'IV', 'V', 'VI'][p.Generation - 1];
    identifier.textContent = `#${String(p.Dex).padStart(3, '0')}   /   Generation ${generation}`;
    const [species, , form] = formLabel(p.Name);
    variant.hidden = !form;
    variant.textContent = form;
    name.textContent = species;
    name.setAttribute('aria-label', p.Name);
    name.classList.toggle('long-form', species.length > 12);
    typeList.replaceChildren(...p.types.map(type => {
      const tag = el('span', 'scene-type', type);
      tag.style.setProperty('--badge', colors[type]);
      return tag;
    }));
    hear.hidden = !window.AtlasAudio?.available(p);
    panel.setAttribute('aria-label', p.Name + ' field notes');
    score.textContent = p.Total;
    readings.forEach((value, i) => { value.textContent = p[stats[i]]; });
    for (const {key, value, fill} of bars) {
      value.textContent = p[key];
      fill.style.transform = `scaleX(${p[key] / 255})`;
    }

    const damage = defense(p.types);
    const weak = damage.filter(d => d.Multiplier > 1).sort((a,b) => b.Multiplier - a.Multiplier);
    weaknesses.replaceChildren();
    for (const {Type, Multiplier} of weak) {
      const chip = add(el('span', 'damage-chip'), el('span', '', Type), el('b', '', Multiplier + '×'));
      chip.style.setProperty('--badge', colors[Type]);
      weaknesses.append(chip);
    }
    if (!weak.length) weaknesses.textContent = 'No recorded weaknesses';
    const immune = damage.filter(d => d.Multiplier === 0).map(d => d.Type);
    immunities.hidden = immune.length === 0;
    immunities.textContent = 'Immune to ' + immune.join(' / ');

    const active = document.activeElement;
    const returnToFamily = family.contains(active);
    const returnToTrail = thumbs.contains(active);
    family.replaceChildren();
    const relatives = familyOf(p.Name);
    if (relatives.length === 1) {
      family.append(el('span', 'no-evolutions', 'No evolution links recorded for this form.'));
    } else {
      for (const q of relatives) {
        const portrait = button('', () => showcase.select(q.Name), 'family-portrait');
        portrait.setAttribute('aria-label', 'Select ' + q.Name + ' from evolution family');
        portrait.setAttribute('aria-pressed', String(q === p));
        portrait.title = q.Name;
        add(portrait, image(q.Name), el('span', '', q.Name));
        family.append(portrait);
      }
      const chosen = family.querySelector('[aria-pressed=true]');
      if (chosen && relatives.length > 3) {
        family.scrollLeft = chosen.offsetLeft - (family.clientWidth - chosen.offsetWidth) / 2;
      }
    }

    count.textContent = `${String(slot + 1).padStart(3, '0')} / ${rows.length}`;
    updateTrail(slot, initial);
    if (returnToFamily) (family.querySelector('[aria-pressed=true]') || stage).focus({preventScroll:true});
    if (returnToTrail) thumbs.querySelector('[aria-current=true]').focus({preventScroll:true});
    if (!initial) window.AtlasAudio?.stop();
  }

  function announce(p) {
    if (!modal.open) {
      if (window.AtlasAudio?.available(p)) window.AtlasAudio.cry(p);
      $('#scene-announcer').textContent = `${p.Name}, ${p.types.join(' and ')}. Base stat total ${p.Total}.`;
    }
  }

  showcase = window.AtlasShowcase.create(stage, rows, index, stats, display, detail, announce);
  display(current, index, true);
}

function overview(){
 main.classList.add('scenic-overview');
 const scene = el('section','forest-scene');
 scene.setAttribute('aria-label','Pokémon forest showcase');
 scene.setAttribute('aria-roledescription','carousel');
 main.appendChild(scene);
 drawScene(scene);
 const insights=el('details','collection-insights');insights.open=collectionExpanded;const summary=el('summary','','Explore collection analytics');insights.appendChild(summary);insights.appendChild(el('p','meta','Type distribution, strength versus speed, rankings and collection filters.'));const content=el('div','collection-content');insights.appendChild(content);main.appendChild(insights);if(collectionExpanded)analyticsOverview(content);insights.addEventListener('toggle',()=>{if(insights.open===collectionExpanded)return;collectionExpanded=insights.open;content.replaceChildren();views.forEach(v=>v.finalize());views=[];chartObservers.forEach(o=>o.disconnect());chartObservers=[];if(insights.open){analyticsOverview(content);if(window.AtlasMotion)AtlasMotion.mount(content,'collection-analytics');}});
}
function analyticsOverview(parent){filterBar(parent);const rows=filtered();kpistrip(rows,parent);if(!rows.length){empty(parent,'No Pokémon match these filters. Try resetting them.');return;}const grids=el('div','panels');parent.appendChild(grids);const counts=types.map(t=>({Type:t,Count:rows.filter(p=>p.types.includes(t)).length})).filter(x=>x.Count).sort((a,b)=>b.Count-a.Count);const a=panel(grids,counts[0].Type+' is the most common type','Forms with two types contribute to both bars. Click a bar to filter.');chart(a,{height:360,data:{values:counts},mark:{type:'bar',cornerRadiusEnd:3,cursor:'pointer'},encoding:{x:{field:'Count',type:'quantitative',title:'Pokémon forms',scale:{zero:true}},y:{field:'Type',type:'nominal',sort:'-x',title:null},color:{condition:{test:'datum.Type === '+JSON.stringify(counts[0].Type),value:'#ffe09a'},value:'#68bdb9'},tooltip:[{field:'Type'},{field:'Count'}]}},d=>{if(d.Type){filters.type=d.Type;page=0;render();document.getElementById('f-type')?.focus({preventScroll:true});}});const b=panel(grids,'Find the balance between strength and speed','Drag to pan · scroll to zoom · double-click to reset · click a dot for its profile.');chart(b,{height:360,data:{values:rows},params:[{name:'atlasZoom',select:'interval',bind:'scales'},{name:'atlasHover',select:{type:'point',on:'pointerover',clear:'pointerout',fields:['Name']}}],mark:{type:'circle',cursor:'pointer'},encoding:{opacity:{condition:{param:'atlasHover',empty:false,value:1},value:.55},size:{condition:{param:'atlasHover',empty:false,value:140},value:55},x:{field:'Attack',type:'quantitative',scale:{zero:true},title:'Base Attack'},y:{field:'Speed',type:'quantitative',scale:{zero:true},title:'Base Speed'},color:{field:'Total',type:'quantitative',scale:{range:['#5391bb','#74ebd3','#ffe8a0']},legend:{title:'Stat total',orient:'bottom'}},tooltip:[{field:'Name'},{field:'Attack'},{field:'Speed'},{field:'Total'}]}},d=>detail(d.Name));const lead=panel(parent,'The heavy hitters','Top five forms by base stat total in the current selection.');const rank=el('div','ranking');rows.slice().sort((a,b)=>b.Total-a.Total).slice(0,5).forEach(p=>{const n=button('',()=>detail(p.Name),'rank-item');add(n,image(p.Name),el('strong','',p.Name),el('small','',p.Total+' base stat total'));rank.appendChild(n);});lead.appendChild(rank);note(parent,'Stats and matchups come from your uploaded workbook, which is a historical snapshot. Base stats describe potential; they do not predict a battle winner.');}
function card(p){const c=el('article','card');const open=button('',()=>detail(p.Name),'card-open');open.setAttribute('aria-label','View '+p.Name);const art=add(el('div','art'),el('span','number','#'+String(p.Dex).padStart(3,'0')),image(p.Name));art.style.setProperty('--tint',(colors[p.types[0]]||'#2379a8')+'15');add(open,art,add(el('div','card-body'),el('h3','',p.Name),tags(p)));const pinned=selected.includes(p.Name);if(pinned)c.classList.add('is-pinned');const compare=button(pinned?'Pinned':'Pin to compare',()=>togglePin(p.Name),'pin-button'+(pinned?' selected':''));compare.setAttribute('aria-pressed',String(pinned));compare.setAttribute('aria-label',(pinned?'Unpin ':'Pin ')+p.Name+' for comparison');add(c,open,add(el('div','card-bottom'),add(el('span'),el('span','meta','TOTAL '),el('b','',p.Total)),compare));return c;}
function pager(parent,current,total,fn){const p=el('div','pager');const prev=button('Previous',()=>fn(current-1));prev.disabled=current===0;const next=button('Next',()=>fn(current+1));next.disabled=current+1>=total;add(p,prev,el('span','meta','Page '+(current+1)+' of '+Math.max(1,total)),next);parent.appendChild(p);}
function pokedex(){heading('Meet your next partner.','Search the collection, inspect base stats and add up to three forms to compare.');filterBar();const rows=filtered();page=clampPage(page,rows.length,24);main.appendChild(el('p','meta',rows.length+(rows.length===1?' form · ':' forms · ')+new Set(rows.map(p=>p.Dex)).size+' unique species · Showing '+(rows.length?page*24+1:0)+'–'+Math.min((page+1)*24,rows.length)));const cards=el('div','cards');rows.slice(page*24,(page+1)*24).forEach(p=>cards.appendChild(card(p)));main.appendChild(cards);if(!rows.length)empty(cards,'No Pokémon found. Try a different name or reset your filters.');if(rows.length>24)pager(main,page,Math.ceil(rows.length/24),p=>{page=p;render();main.scrollIntoView();});}
function matchup(atk,def){const m=db.matchups.find(x=>x.Attack.toLowerCase()===atk.toLowerCase()&&x.Defense.toLowerCase()===def.toLowerCase());if(!m)throw Error('Missing type matchup: '+atk+' / '+def);return +m.Multiplier;}
function defense(typesToTest){return types.map(t=>({Type:t,Multiplier:typesToTest.reduce((n,d)=>n*matchup(t,d),1)}));}
function defchips(parent,rows){const box=el('div','defenses');rows.forEach(x=>{const n=el('span','def-chip');n.dataset.damage=x.Multiplier===0?'immune':x.Multiplier<1?'resisted':'weak';add(n,el('span','',x.Type),el('b','',x.Multiplier+'×'));box.appendChild(n);});parent.appendChild(box);}
function detail(name){const p=db.pokemon.find(x=>x.Name===name);if(!p)return;if(window.AtlasAudio)AtlasAudio.cry(p);const navIndex=[...modal.querySelectorAll('.detail-navigation button')].indexOf(document.activeElement);
modal.setAttribute('aria-label',p.Name+' profile');
modal.replaceChildren();const top=el('div','detail-top');const title=add(el('div'),el('div','eyebrow','#'+String(p.Dex).padStart(3,'0')+' · GENERATION '+p.Generation),el('h1','',p.Name),tags(p));add(top,title,p.Dex===25?button('Hear Pikachu',()=>{if(window.AtlasAudio)AtlasAudio.cry(p);},'hear-cry'):null,button('Close',()=>modal.close()));modal.appendChild(top);const body=el('div','detail-layout');const bars=el('div');add(bars,el('h2','','Base stats'),el('p','meta','Total '+p.Total+' · Scale 0–255'));stats.forEach((s,i)=>{const track=el('div','track stat-'+i),fill=el('i');fill.style.width=(p[s]/255*100)+'%';track.appendChild(fill);add(bars,add(el('div','stat-row'),el('span','',statLabels[s]),track,el('b','',p[s])));});add(body,image(p.Name,'detail-art'),bars);modal.appendChild(body);const weak=el('div','detail-section');weak.appendChild(el('h2','','Incoming damage by type'));defchips(weak,defense(p.types).filter(x=>x.Multiplier!==1).sort((a,b)=>b.Multiplier-a.Multiplier));weak.appendChild(el('p','meta','Unlisted types deal 1× damage. Dual-type multipliers are multiplied. Abilities are not included.'));modal.appendChild(weak);const actions=el('div','detail-section');add(actions,button('Compare this Pokémon',()=>{modal.close();openComparison(name);},'primary'),document.createTextNode(' '),button('Explore evolution',()=>{evo=name;modal.close();goto('Evolution');}));modal.appendChild(actions);addDetailNavigation(name);if(!modal.open)modal.showModal();
 else if(navIndex>=0){
  modal.querySelectorAll('.detail-navigation button')[navIndex]?.focus();
  document.getElementById('scene-announcer').textContent=p.Name+' profile';
 }
 if(window.AtlasMotion)AtlasMotion.detail(modal);}
function radar(parent,rows){const ns='http://www.w3.org/2000/svg';const s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 440 350');s.setAttribute('class','radar');s.setAttribute('role','img');s.setAttribute('aria-label','Base stat profiles on a shared zero to 255 scale');const pt=(i,r)=>[220+Math.sin(i*Math.PI/3)*r,170-Math.cos(i*Math.PI/3)*r];function svg(t,attrs,text){const n=document.createElementNS(ns,t);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text)n.textContent=text;s.appendChild(n);return n;}[.25,.5,.75,1].forEach(v=>svg('polygon',{points:stats.map((_,i)=>pt(i,115*v).join(',')).join(' '),fill:'none',stroke:'#a2e2ed55'}));stats.forEach((st,i)=>{const p=pt(i,145),end=pt(i,115);svg('line',{x1:220,y1:170,x2:end[0],y2:end[1],stroke:'#a2e2ed66'});svg('text',{x:p[0],y:p[1],fill:'#d4e8f1','text-anchor':'middle','font-size':12},statLabels[st]);});rows.forEach((p,j)=>svg('polygon',{points:stats.map((st,i)=>pt(i,p[st]/255*115).join(',')).join(' '),fill:compareColors[j]+'18',stroke:compareColors[j],'stroke-width':2,'data-series':p.Name,class:'radar-series'}));parent.appendChild(s);parent.appendChild(el('p','meta','All axes use 0–255. Use the aligned bars for exact comparison.'));}
function compare(){heading('Side by side. Stat by stat.','Compare up to three forms on shared scales. These are base stats, not battle simulations.');if(pendingComparison){
 const prompt=el('div','comparison-prompt');
 add(prompt,el('p','',`All three slots are full. Choose who to replace with ${pendingComparison}.`),button('Cancel',()=>{pendingComparison=null;render();focusComparison();}));
 main.appendChild(prompt);
}const picks=el('div','comparison-picks');main.appendChild(picks);const names=db.pokemon.map(p=>p.Name).sort();selected=selected.filter(n=>names.includes(n));const rows=selected.map(n=>db.pokemon.find(p=>p.Name===n));for(let i=0;i<3;i++){const p=rows[i],box=el('div','pick');box.style.borderTop='4px solid '+compareColors[i];const picker=pokemonPicker(p?'Change Pokémon':'Add Pokémon',name=>{
 selected.splice(Math.min(i,selected.length),p?1:0,name);
 pendingComparison=null;
 render();
 focusComparison(i);
},'comparison-search',name=>!selected.includes(name));
picker.setAttribute('aria-label',`Slot ${i+1} · ${p?'Change '+p.Name:'Add Pokémon'}`);
add(box,add(el('div','pick-actions'),picker,p?button('Remove',()=>{
 selected.splice(i,1);
 pendingComparison=null;
 render();
 focusComparison(i);
}):null));
if(p)box.querySelector('.pick-actions button:last-child').setAttribute('aria-label','Remove '+p.Name);
if(p&&pendingComparison)add(box,button('Replace '+p.Name,()=>{
 selected[i]=pendingComparison;
 pendingComparison=null;
 render();
 focusComparison(i);
},'primary'));
if(p)add(box,image(p.Name),el('h3','pick-name',p.Name),tags(p),el('div','score',p.Total),el('div','meta','BASE STAT TOTAL'));picks.appendChild(box);}if(!rows.length){empty(main,'Choose a Pokémon to start comparing.');return;}const grid=el('div','two-col');main.appendChild(grid);const a=panel(grid,'Each partner has a different strength','Click a name below to spotlight its six-stat profile.');radar(a,rows);const leg=el('div','legend');rows.forEach((p,i)=>{const n=button('',()=>{const same=n.getAttribute('aria-pressed')==='true';leg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));a.querySelectorAll('.radar-series').forEach(poly=>poly.classList.toggle('is-muted',!same&&poly.getAttribute('data-series')!==p.Name));if(!same)n.setAttribute('aria-pressed','true');},'legend-focus'),dot=el('i');n.setAttribute('aria-pressed','false');n.setAttribute('aria-label','Highlight '+p.Name+' on radar');dot.style.background=compareColors[i];add(n,dot,document.createTextNode(p.Name));leg.appendChild(n);});a.appendChild(leg);const b=panel(grid,'Compare each stat precisely','Bar lengths share a zero baseline. Hover for exact values.');chart(b,{data:{values:rows.flatMap(p=>stats.map(s=>({Name:p.Name,Stat:statLabels[s],Value:p[s]})))},height:330,mark:{type:'bar',cornerRadiusEnd:2},encoding:{x:{field:'Value',type:'quantitative',scale:{domain:[0,255]},title:'Base stat'},y:{field:'Stat',type:'nominal',sort:stats.map(s=>statLabels[s]),title:null},yOffset:{field:'Name',sort:selected},color:{field:'Name',type:'nominal',scale:{domain:selected,range:compareColors},legend:{orient:'bottom'}},tooltip:[{field:'Name'},{field:'Stat'},{field:'Value'}]}});const defensesPanel=panel(main,'Check their defensive trade-offs','Weaknesses and resistances from your uploaded type chart. Unlisted types deal 1× damage.');rows.forEach(p=>{defensesPanel.appendChild(el('h3','',p.Name));defchips(defensesPanel,defense(p.types).filter(x=>x.Multiplier!==1).sort((a,b)=>b.Multiplier-a.Multiplier));defensesPanel.appendChild(el('br'));});}
function evolution(){heading('From first steps to final form.','Trace the evolution links and conditions recorded in your workbook. Alternate-form transformations are not included.');const controls=el('div','filters');main.appendChild(controls);const picker=pokemonPicker('Find Pokémon',name=>{
 evo=name;
 render();
 main.querySelector('.evolution-search').focus({preventScroll:true});
},'evolution-search');
add(controls,picker);const edges=db.evolution,visited=new Set([evo]);let change=true;while(change){change=false;edges.forEach(e=>{if(visited.has(e['Evolving from'])||visited.has(e['Evolving to'])){for(const n of [e['Evolving from'],e['Evolving to']])if(!visited.has(n)){visited.add(n);change=true;}}});}const chain=edges.filter(e=>visited.has(e['Evolving from'])&&visited.has(e['Evolving to']));const box=panel(main,evo+' · evolution family',chain.length?chain.length+' recorded evolution links. Click any Pokémon to view its profile.':'No evolution links are recorded for this exact form in the uploaded dataset.');if(!chain.length){const n=button('',()=>detail(evo),'evo-node');add(n,image(evo),el('strong','',evo));box.appendChild(n);return;}const depth=n=>{const seen=new Set();let d=0,cur=n;while(!seen.has(cur)){seen.add(cur);const e=chain.find(e=>e['Evolving to']===cur);if(!e)break;cur=e['Evolving from'];d++;}return d;};chain.sort((a,b)=>depth(a['Evolving from'])-depth(b['Evolving from']));chain.forEach(e=>{const row=el('div','evolution-edge');const from=button('',()=>detail(e['Evolving from']),'evo-node');add(from,image(e['Evolving from']),el('strong','',e['Evolving from']));const to=button('',()=>detail(e['Evolving to']),'evo-node');add(to,image(e['Evolving to']),el('strong','',e['Evolving to']));const desc=[e['Evolution Type'],e.Level!=null?'Level '+e.Level:null,e.Condition].filter(Boolean).join(' · ');add(row,from,el('div','evo-condition',desc||'Condition not provided'),to);box.appendChild(row);});note(main,'Evolution links describe the uploaded snapshot. Missing links or conditions mean “not recorded here”; they do not establish that a Pokémon cannot evolve.');}
function moves(){heading('Make every move count.','Explore all '+db.moves.length+' recorded moves. This dataset does not include Pokémon-specific learnsets.');const b=el('div','filters');main.appendChild(b);const change=(k,v)=>{moveFilters[k]=v;movePage=0;render();};field(b,'Search move or effect',search(moveFilters.search,'e.g. Thunderbolt or paralyze',v=>change('search',v)),true);field(b,'Type',select([['All','All types'],...types],moveFilters.type,v=>change('type',v)));field(b,'Category',select([['All','All categories'],'Physical','Special','Status'],moveFilters.cat,v=>change('cat',v)));field(b,'Order by',select([['Name','Name'],['Power','Highest power'],['Acc.','Highest accuracy'],['PP','Highest PP']],moveFilters.sort,v=>change('sort',v)));const rows=db.moves.filter(m=>(m.Name+' '+(m.Effect||'')).toLowerCase().includes(moveFilters.search.toLowerCase())&&(moveFilters.type==='All'||m.Type.toLowerCase()===moveFilters.type.toLowerCase())&&(moveFilters.cat==='All'||m['Cat.']===moveFilters.cat)).sort((a,b)=>moveFilters.sort==='Name'?a.Name.localeCompare(b.Name):(b[moveFilters.sort]??-1)-(a[moveFilters.sort]??-1)||a.Name.localeCompare(b.Name));movePage=clampPage(movePage,rows.length,30);main.appendChild(el('p','meta',rows.length+(rows.length===1?' move':' moves')+' · — means not provided or not applicable'));const box=el('div','panel table-wrap'),table=el('table'),head=el('thead'),tr=el('tr');['Move','Type','Category','Power','Accuracy','PP','TM','Effect','Effect chance'].forEach(h=>tr.appendChild(el('th','',h)));head.appendChild(tr);table.appendChild(head);const tbody=el('tbody');rows.slice(movePage*30,(movePage+1)*30).forEach(m=>{const r=el('tr');const vals=[m.Name,m.Type,m['Cat.'],m.Power,m['Acc.']!=null?m['Acc.']+'%':null,m.PP,m.TM,m.Effect,m['Prob. (%)']!=null?m['Prob. (%)']+'%':null];vals.forEach((v,i)=>{const td=el('td',i===7?'effect':'',v==null?'—':v);if(i===0)td.style.fontWeight='700';if(i===1){td.textContent='';td.appendChild(tags({types:[String(v).charAt(0)+String(v).slice(1).toLowerCase()]}));}r.appendChild(td);});tbody.appendChild(r);});add(table,tbody);box.appendChild(table);main.appendChild(box);if(!rows.length)empty(main,'No moves match your filters.');if(rows.length>30)pager(main,movePage,Math.ceil(rows.length/30),p=>{movePage=p;render();});}
function matrixNavigation(table){
 const cells=[...table.querySelectorAll('tbody button')];
 const n=types.length;
 let current=cells[0],selected;
 for(const cell of cells)cell.tabIndex=cell===current?0:-1;
 function activate(cell){
  current.tabIndex=-1;
  current=cell;
  current.tabIndex=0;
 }
 table.setAttribute('aria-label','Attacking types by defending type');
 table.addEventListener('focusin',e=>{if(e.target.matches('button'))activate(e.target);});
 table.addEventListener('click',e=>{
  const cell=e.target.closest('button');
  if(!cell)return;
  activate(cell);
  selected?.removeAttribute('aria-pressed');
  selected=cell;
  cell.setAttribute('aria-pressed','true');
 });
 table.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.shiftKey)return;
  const i=cells.indexOf(e.target);
  if(i<0)return;
  const col=i%n;
  const dest={ArrowUp:i-n,ArrowDown:i+n,ArrowLeft:col?i-1:i,ArrowRight:col<n-1?i+1:i,
   Home:e.ctrlKey?0:i-col,End:e.ctrlKey?cells.length-1:i-col+n-1}[e.key];
  if(dest===undefined)return;
  e.preventDefault();
  cells[dest]?.focus();
 });
}
function typeLab(){heading('Know your matchups.','Explore the complete 18 × 18 type chart, then test a single or dual-type defense.');const calc=panel(main,'Build a defensive profile','Choose defending types. The multipliers below show damage received from each attacking type.');const b=el('div','filters');calc.appendChild(b);field(b,'Primary defending type',select(types,def1,v=>{def1=v;if(def2===v)def2='None';render();}));field(b,'Secondary defending type',select(['None',...types.filter(t=>t!==def1)],def2,v=>{def2=v;render();}));const results=defense(def2==='None'?[def1]:[def1,def2]);['Weak to','Resists','Immune to'].forEach((label,i)=>{const subset=results.filter(x=>i===0?x.Multiplier>1:i===1?x.Multiplier>0&&x.Multiplier<1:x.Multiplier===0).sort((a,b)=>b.Multiplier-a.Multiplier);calc.appendChild(el('h3','',label));if(subset.length)defchips(calc,subset);else calc.appendChild(el('p','meta','None'));});calc.appendChild(el('p','meta','Unlisted attacking types deal 1× damage. Abilities, items and special move effects are excluded.'));const matrix=panel(main,'The type-effectiveness field guide','Rows attack; columns defend. Use arrow keys to move. Press Enter or tap a cell for damage.');const status=el('div','match-result','Select a matchup in the chart. 0× immune · ½× resisted · 1× neutral · 2× super effective');status.setAttribute('aria-live','polite');matrix.appendChild(status);const wrap=el('div','table-wrap'),t=el('table','matrix'),head=el('thead'),hr=el('tr');hr.appendChild(el('th','','ATK / DEF'));types.forEach(tp=>hr.appendChild(el('th','',tp)));head.appendChild(hr);t.appendChild(head);const body=el('tbody');types.forEach(atk=>{const row=el('tr');row.appendChild(el('th','',atk));types.forEach(def=>{const m=matchup(atk,def),td=el('td','x'+String(m).replace('.',''));const text=m===.5?'½':String(m);const btn=button(text+'×',()=>{status.textContent=atk+' attacking '+def+': '+m+'× damage ('+(m===0?'immune':m<1?'not very effective':m>1?'super effective':'neutral')+').';});btn.setAttribute('aria-label',atk+' versus '+def+': '+m+' times damage');btn.title=atk+' attacking '+def+': '+m+'×';btn.addEventListener('pointerenter',()=>highlightMatch(t,types.indexOf(atk),types.indexOf(def)));btn.addEventListener('focus',()=>highlightMatch(t,types.indexOf(atk),types.indexOf(def)));td.appendChild(btn);row.appendChild(td);});body.appendChild(row);});add(t,body);matrixNavigation(t);t.addEventListener('pointerleave',()=>highlightMatch(t,-1,-1));t.addEventListener('focusout',e=>{if(!t.contains(e.relatedTarget))highlightMatch(t,-1,-1);});wrap.appendChild(t);matrix.appendChild(wrap);}
function render(){
 const active=document.activeElement;
 const fieldId=main.contains(active)&&active.matches('select,input')?active.id:null;
 const fromNav=nav.contains(active);
 showcase=null;chartObservers.forEach(o=>o.disconnect());chartObservers=[];views.forEach(v=>v.finalize());views=[];nav.replaceChildren();['Overview','Pokédex','Compare','Evolution','Moves','Type Lab'].forEach(name=>{const b=button(name,()=>goto(name),tab===name?'active':'');b.setAttribute('aria-current',tab===name?'page':'false');nav.appendChild(b);});if(!loaded)return;main.classList.remove('scenic-overview');main.replaceChildren();main.appendChild(el('div','connection','Historical data snapshot · 22 Nov 2026 · Generations I–VI'));try{({'Overview':overview,'Pokédex':pokedex,'Compare':compare,'Evolution':evolution,'Moves':moves,'Type Lab':typeLab}[tab])();renderDock();
 if(fieldId)document.getElementById(fieldId)?.focus({preventScroll:true});
 if(fromNav)nav.querySelector('.active')?.focus({preventScroll:true});
 if(window.AtlasMotion)AtlasMotion.mount(main,tab+':'+page+':'+movePage);}catch(e){error(e);}}

let toastTimer=0,palette=null,paletteInput=null,paletteResults=null,paletteIndex=-1;
function notify(message){let n=document.getElementById('atlas-toast');if(!n){n=el('div','toast');n.id='atlas-toast';n.setAttribute('role','status');n.setAttribute('aria-live','polite');document.body.appendChild(n);}clearTimeout(toastTimer);n.textContent=message;n.classList.add('is-visible');toastTimer=setTimeout(()=>n.classList.remove('is-visible'),3000);}
function togglePin(name){let message;if(selected.includes(name)){selected=selected.filter(n=>n!==name);message=name+' removed from comparison.';}else{if(selected.length===3){openComparison(name);return;}selected.push(name);message=name+' pinned.';}const scroll=window.scrollY;render();window.scrollTo(0,scroll);const control=[...main.querySelectorAll('.pin-button')].find(b=>b.getAttribute('aria-label').includes(name+' for comparison'));if(control)control.focus({preventScroll:true});notify(message);}
function focusComparison(index=0){
 const first=main.querySelector('.comparison-prompt button');
 (first||main.querySelectorAll('.comparison-search')[index])?.focus({preventScroll:true});
}
function openComparison(name){
 pendingComparison=null;
 if(!selected.includes(name)){
  if(selected.length===3)pendingComparison=name;
  else selected.push(name);
 }
 goto('Compare');
 focusComparison(Math.max(0,selected.indexOf(name)));
}
function renderDock(){document.getElementById('compare-dock')?.remove();document.body.classList.toggle('has-dock',tab==='Pokédex'&&selected.length>0);if(tab!=='Pokédex'||!selected.length)return;const dock=el('aside','compare-dock');dock.id='compare-dock';dock.setAttribute('aria-label','Comparison shortlist');add(dock,add(el('div','dock-title'),el('strong','','Comparison lab'),el('small','',selected.length+' / 3 slots')));const chips=el('div','dock-chips');selected.forEach(name=>{const chip=el('div','dock-chip');const remove=button('×',()=>{selected=selected.filter(n=>n!==name);render();const next=document.querySelector('#compare-dock button')||main.querySelector('.pin-button');if(next)next.focus({preventScroll:true});notify(name+' removed.');});remove.setAttribute('aria-label','Remove '+name+' from comparison');add(chip,image(name),el('span','',name),remove);chips.appendChild(chip);});add(dock,chips,button('Compare now',()=>goto('Compare'),'primary'));document.body.appendChild(dock);}
function addDetailNavigation(name){const list=filtered();const index=list.findIndex(p=>p.Name===name);if(index<0||list.length<2)return;const controls=el('div','detail-navigation');const prev=button('Previous Pokémon',()=>detail(list[(index-1+list.length)%list.length].Name));const next=button('Next Pokémon',()=>detail(list[(index+1)%list.length].Name));add(controls,prev,el('span','meta',(index+1)+' of '+list.length+' in current selection'),next);modal.appendChild(controls);}
function highlightMatch(table,attack,defend){table.querySelectorAll('tbody tr').forEach((row,i)=>{row.classList.toggle('match-row',i===attack);row.querySelectorAll('td').forEach((cell,j)=>{cell.classList.toggle('match-col',j===defend);cell.classList.toggle('match-cross',i===attack&&j===defend);});});table.querySelectorAll('thead th').forEach((n,i)=>n.classList.toggle('match-header',i===defend+1&&defend>=0));}
let paletteSelect=detail,paletteIncludes=()=>true;
function pokemonPicker(label,onSelect,className,includes){
 const control=button(label,()=>openPalette(onSelect,includes,label),className);
 control.setAttribute('aria-haspopup','dialog');
 return control;
}
function renderPalette(){paletteResults.replaceChildren();paletteIndex=-1;const query=dexQuery(paletteInput.value);
 const results=db.pokemon.filter(p=>paletteIncludes(p.Name)&&matchesPokemon(p,query)).sort((a,b)=>{
  if(!query)return 0;
  const rank=p=>p.Name.toLowerCase()===query?0:p.Name.toLowerCase().startsWith(query)?1:2;
  return rank(a)-rank(b);
 }).slice(0,8);results.forEach(p=>{const b=button('',()=>{palette.close();paletteSelect(p.Name);},'palette-result');add(b,image(p.Name),add(el('span'),el('strong','',p.Name),el('small','','#'+String(p.Dex).padStart(3,'0')+' · '+p.types.join(' / '))),el('span','meta',p.Total+' BST'));paletteResults.appendChild(b);});if(!results.length)empty(paletteResults,'No matching Pokémon. Try a name or National Dex number.');}
function openPalette(onSelect=detail,includes=()=>true,label='Quick find a Pokémon'){
 if(!loaded||palette.open)return;
 if(modal.open)modal.close();
 paletteSelect=onSelect;
 paletteIncludes=includes;
 paletteInput.value='';
 palette.setAttribute('aria-label',label);
 renderPalette();
 palette.showModal();
 paletteInput.focus();
}
function glassSwitch() {
  const key = 'atlas.useGlass';
  const control = button('Glass', () => {
    const enabled = control.getAttribute('aria-checked') !== 'true';
    apply(enabled);
    try { localStorage.setItem(key, enabled ? '1' : '0'); } catch { /* Keep the session choice. */ }
  }, 'glass-switch');
  control.setAttribute('role', 'switch');
  function apply(enabled) {
    document.documentElement.classList.toggle('atlas-solid', !enabled);
    control.setAttribute('aria-checked', String(enabled));
    control.title = enabled ? 'Turn off glass transparency' : 'Turn on glass transparency';
  }
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== '0'; } catch { /* Storage unavailable. */ }
  apply(enabled);
  return control;
}
function setupInteractions(){const live=el('div','sr-only');live.id='scene-announcer';live.setAttribute('role','status');live.setAttribute('aria-live','polite');document.body.appendChild(live);window.addEventListener('atlas-motion-change',syncSceneMotion);const actions=el('div','header-actions');const quick=button('Quick find',quickFind,'quick-find');quick.setAttribute('aria-label','Quick find');quick.setAttribute('aria-keyshortcuts','/');const motion=button('Motion on',()=>{},'motion-toggle');const sound=button('Sound on',()=>{},'sound-toggle');add(actions,quick,glassSwitch(),motion,sound);if(window.AtlasAudio)AtlasAudio.initialize(sound);$('.topbar').insertBefore(nav,$('.edition'));$('.topbar').insertBefore(actions,$('.edition'));if(window.AtlasMotion)AtlasMotion.initialize(motion);
 palette=el('dialog','command-palette');palette.id='quick-find';palette.setAttribute('aria-label','Quick find a Pokémon');const top=el('div','palette-top');paletteInput=el('input');paletteInput.type='search';paletteInput.placeholder='Find any Pokémon…';paletteInput.setAttribute('aria-label','Quick find Pokémon by name or number');paletteInput.setAttribute('autocomplete','off');add(top,paletteInput,button('Close',()=>palette.close()));paletteResults=el('div','palette-results');add(palette,top,el('p','palette-help','Type a name or Pokédex number · use Up / Down and Enter · Escape to close'),paletteResults);document.body.appendChild(palette);paletteInput.addEventListener('input',renderPalette);
 palette.addEventListener('keydown',e=>{const matches=[...paletteResults.querySelectorAll('button')];if((e.key==='ArrowDown'||e.key==='ArrowUp')&&matches.length){e.preventDefault();paletteIndex=paletteIndex<0?(e.key==='ArrowDown'?0:matches.length-1):(paletteIndex+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;matches[paletteIndex].focus();}else if(e.key==='Enter'&&document.activeElement===paletteInput&&matches.length){e.preventDefault();matches[0].click();}});
 document.addEventListener('keydown',e=>{const editing=e.target.closest&&e.target.closest('input,select,textarea,[contenteditable=true]');if(e.key==='/'&&!editing&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();quickFind();return;}
  if (editing || !showcase || modal.open || palette.open || e.defaultPrevented ||
      e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (e.target.closest('.collection-insights, nav')) return;
    e.preventDefault();
    showcase.go(e.key === 'ArrowRight' ? 1 : -1);
  }
 });
 palette.addEventListener('click',e=>{if(e.target===palette){const r=palette.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)palette.close();}});
}
let loadStage='initialization';
function setLoadStage(stage){loadStage=stage;const n=$('#load-status');if(n)n.textContent=stage;}
function errorMessage(e){if(!e)return 'Unknown error';const parts=[e.message,e.errorCode,e.code];if(e.details&&typeof e.details==='string')parts.push(e.details);return [...new Set(parts.filter(Boolean))].join(' · ')||String(e);}
async function boot(){setupInteractions();render();$('.brand').addEventListener('click',e=>{e.preventDefault();goto('Overview');});modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});try{const snapshot=window.POKEMON_DATA_SNAPSHOT;if(!snapshot)throw Error('The bundled Pokémon data could not load. Please reload the page.');const data=['Pokemon','Moves','Evolution','TypeChart'].map(n=>snapshot[n]);setLoadStage('Preparing Pokémon profiles and charts…');db.pokemon=data[0].map(p=>{stats.concat(['Dex','Generation','Total']).forEach(s=>p[s]=+p[s]);p.types=p.Types.split(' / ');const defaultForms=['Ho-oh','Porygon-Z','Deoxys- Normal Forme','Wormadam- Plant Cloak','Giratina- Altered Forme','Shaymin- Land Forme','Darmanitan- Standard Mode','Tornadus- Incarnate Forme','Thundurus- Incarnate Forme','Landorus- Incarnate Forme','Keldeo- Ordinary Forme','Meloetta- Aria Forme','Aegislash- Blade Forme','Pumpkaboo- Average Size','Gourgeist- Average Size'];p.form=/^(Mega |Heat Rotom|Wash Rotom|Frost Rotom|Fan Rotom|Mow Rotom|White Kyurem|Black Kyurem)/.test(p.Name)||/-/.test(p.Name)&&!defaultForms.includes(p.Name);return p;});db.moves=data[1];db.evolution=data[2];db.matchups=data[3];if(!db.pokemon.length||db.matchups.length!==324)throw Error('Dataset incomplete: expected Pokémon records and 324 type matchups.');loaded=true;render();}catch(e){error(Error(loadStage+' — '+errorMessage(e)));}}
window.addEventListener('error',e=>error(e.error||e.message));window.addEventListener('unhandledrejection',e=>error(e.reason||'Unknown app error'));boot();
})();
