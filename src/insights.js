// The unit of analysis is one recorded form, including the featured form.
// Do not round medians, scatter averages or scores before comparing them.
(function () {
  'use strict';

  function median(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function summarize(rows, fields) {
    return fields.map(field => {
      const values = rows.map(p => p[field]);
      const bins = Array(26).fill(0);
      const counts = Array(256).fill(0);
      for (const value of values) {
        counts[value]++;
        bins[Math.floor(value / 10)]++;
      }
      const ranks = [];
      let rank = 1;
      for (let value = 255; value >= 0; value--) {
        ranks[value] = rank;
        rank += counts[value];
      }
      return {field, median: median(values), counts, ranks, bins};
    });
  }

  function peerGroups(rows, fields) {
    const cache = new Map();
    return (p, group) => {
      const key = group === 'Generation' ? 'Gen ' + p.Generation : group;
      if (!cache.has(key)) {
        const peers = group === 'All' ? rows : rows.filter(q => group === 'Generation'
          ? q.Generation === p.Generation : q.types.includes(group));
        cache.set(key, {size: peers.length, summary: summarize(peers, fields)});
      }
      const {size, summary} = cache.get(key);
      const stats = summary.map(({field, median, bins, ranks, counts}) => {
        const score = p[field];
        return {field, score, median, bins, gap: score - median, rank: ranks[score], tied: counts[score]};
      });
      return {size, stats};
    };
  }

  // Match rank 1 + number strictly higher, including every tie at the cutoff.
  function leaders(rows, field, limit = 5) {
    const sorted = rows.slice().sort((a, b) =>
      b[field] - a[field] || a.Dex - b.Dex || a.Name.localeCompare(b.Name));
    const result = [];
    let rank = 0;
    for (const [i, p] of sorted.entries()) {
      if (i === 0 || sorted[i - 1][field] !== p[field]) rank = i + 1;
      if (rank > limit) break;
      result.push({p, rank});
    }
    return result;
  }

  function coordinates(rows) {
    const groups = new Map();
    for (const p of rows) {
      const key = p.Attack + '/' + p.Speed;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    }
    const points = [];
    for (const [key, members] of groups) {
      const {Attack, Speed} = members[0];
      const totals = members.map(p => p.Total);
      points.push({key, Attack, Speed, Forms: members.length,
        Label: members.length === 1 ? members[0].Name : 'Shared point',
        Average: totals.reduce((sum, x) => sum + x, 0) / members.length,
        Lowest: Math.min(...totals), Highest: Math.max(...totals)});
    }
    points.sort((a,b) => b.Forms - a.Forms || b.Attack - a.Attack || b.Speed - a.Speed);
    return {groups, points};
  }

  window.AtlasInsights = {peerGroups, leaders, coordinates, median};
})();
