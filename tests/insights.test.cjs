// Run with node --test tests/insights.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const root = existsSync(__dirname + '/../dist/src/data-snapshot.js') ? '../dist/src/' : '../src/';
global.window = {};
require(root + 'data-snapshot.js');
require(root + 'insights.js');
const {peerGroups, leaders, coordinates, median} = window.AtlasInsights;
const forms = window.POKEMON_DATA_SNAPSHOT.Pokemon.map(p => ({...p, types:p.Types.split(' / ')}));
const stats = ['HP','Attack','Defense','Special Attack','Special Defense','Speed'];
const peers = peerGroups(forms,stats);

test('full collection, generation and type benchmarks match independently sorted scores', () => {
  const groups = new Map([['All', forms]]);
  for (const form of forms) {
    for (const key of [form.Generation, ...form.types]) {
      if(!groups.has(key)) groups.set(key, []);
      groups.get(key).push(form);
    }
  }
  for (const [key, rows] of groups) {
    const group = typeof key === 'number' ? 'Generation' : key;
    const expected = stats.map(k => rows.map(p=>p[k]).sort((a,b)=>b-a));
    for (const p of rows) {
      const model = peers(p,group);
      assert.equal(model.size,rows.length);
      for (const [i,field] of stats.entries()) {
        const scores=expected[i], x=p[field];
        const m=(scores[Math.floor((scores.length-1)/2)]+scores[Math.floor(scores.length/2)])/2;
        const stat=model.stats[i];
        assert.equal(stat.rank,scores.indexOf(x)+1);
        assert.equal(stat.tied,scores.lastIndexOf(x)-scores.indexOf(x)+1);
        assert.equal(stat.gap,x-m);
        assert.equal(stat.median,m);
        assert.equal(stat.bins.reduce((a,b)=>a+b,0),rows.length);
        assert.ok(stat.bins[Math.floor(x/10)] >= stat.tied);
      }
    }
  }
  assert.equal(median([90,75,60,50]),67.5);
  assert.equal(peers(forms.find(p=>p.Name==='Blissey'),'All').stats[0].bins[25],2);
});

test('competition ranks include every form tied at the cutoff', () => {
  assert.deepEqual(leaders(forms,'Total').map(x=>x.rank),[1,1,3,4,4,4,4]);
  assert.deepEqual(leaders(forms,'Speed').map(x=>x.rank),[1,2,3,3,3,3]);
  assert.deepEqual(leaders([],'Total'),[]);
  assert.equal(leaders(forms.slice(0,1),'Total')[0].rank,1);
  for (const key of ['Total',...stats]) {
    const ranking=leaders(forms,key);
    for(const p of forms) {
      const rank=1+forms.filter(q=>q[key]>p[key]).length;
      assert.equal(ranking.find(x=>x.p===p)?.rank,rank<=5 ? rank : undefined);
    }
  }
});

test('shared coordinates group exact scores and preserve each filtered form and total', () => {
  for(const rows of [forms,forms.filter(p=>p.types.includes('Water')),forms.slice(0,1),[]]) {
    const {points,groups}=coordinates(rows);
    const seen=new Set();
    for(const pt of points) {
      const group=groups.get(pt.key);
      const totals=group.map(p=>p.Total);
      assert.equal(pt.Forms,group.length);
      assert.equal(pt.Lowest,Math.min(...totals));
      assert.equal(pt.Highest,Math.max(...totals));
      assert.equal(pt.Average,totals.reduce((a,b)=>a+b,0)/pt.Forms);
      for(const p of group){
        assert.equal(pt.Attack,p.Attack);
        assert.equal(pt.Speed,p.Speed);
        assert.ok(!seen.has(p));
        seen.add(p);
      }
    }
    assert.equal(seen.size,rows.length);
  }
  const {points,groups}=coordinates(forms);
  assert.equal(points.length,574);
  assert.equal(groups.get('100/100').length,8);
  assert.equal(points.filter(p=>p.Forms>1).length,124);
});
