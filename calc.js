// 計算だけを担当（画面には触らない）。目標値の出典: 厚生労働省 日本人の食事摂取基準（2025年版）
var Calc = (function () {
  'use strict';
  var FD = typeof FOODS !== 'undefined' ? FOODS : require('./foods.js');
  var BY = {}; FD.forEach(function (f) { BY[f.k] = f; });

  var NUT = [
    { k: 'fe', name: '鉄', unit: 'mg', d: 1 },
    { k: 'fo', name: '葉酸', unit: 'µg', d: 0 },
    { k: 'p', name: 'たんぱく質', unit: 'g', d: 0 },
    { k: 'ca', name: 'カルシウム', unit: 'mg', d: 0 }
  ];
  // 推奨量
  var H = { '18': { fe: 7.0, fo: 240, p: 65, ca: 800 }, '30': { fe: 7.5, fo: 240, p: 65, ca: 750 }, '50': { fe: 7.0, fo: 240, p: 65, ca: 750 } };
  var W = { '18': { fe: 6.0, fo: 240, p: 50, ca: 650 }, '30': { fe: 6.0, fo: 240, p: 50, ca: 650 } }; // 鉄は月経なしの値に付加量を足す
  var ADD = { 1: { fe: 2.5, fo: 0, p: 0, ca: 0 }, 2: { fe: 8.5, fo: 240, p: 5, ca: 0 }, 3: { fe: 8.5, fo: 240, p: 25, ca: 0 } };
  // 推定エネルギー必要量（配分の初期値だけに使う）
  var EH = { '18': [2250, 2600, 3000], '30': [2350, 2750, 3150], '50': [2250, 2650, 3000] };
  var EW = { '18': [1700, 1950, 2250], '30': [1750, 2050, 2350] };
  var EADD = { 1: 50, 2: 250, 3: 450 };
  var BENTO = 1 / 3; // 夕食を翌日の弁当にも使うとき、弁当に回る割合

  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function parse(k) { var a = k.split('-'); return new Date(+a[0], a[1] - 1, +a[2], 12); }
  function shift(k, n) { var d = parse(k); d.setDate(d.getDate() + n); return key(d); }
  function diff(a, b) { return Math.round((parse(a) - parse(b)) / 864e5); }

  // 出産予定日は妊娠40週0日
  function gest(s, day) {
    if (!s.due) return null;
    return 280 - diff(s.due, day);
  }
  function stage(s, day) {
    var g = gest(s, day);
    if (g === null) return s.stage || 1;
    return g < 98 ? 1 : g < 196 ? 2 : 3;
  }
  function target(s, who, day) {
    if (who === 'h') return H[s.ageH];
    var b = W[s.ageW], a = ADD[stage(s, day)], o = {};
    NUT.forEach(function (n) { o[n.k] = b[n.k] + a[n.k]; });
    return o;
  }
  function autoShare(s, day) {
    var w = EW[s.ageW][s.actW] + EADD[stage(s, day)], h = EH[s.ageH][s.actH];
    return Math.round(w / (w + h) * 10) * 10; // 大体の割合で十分なので10%単位
  }
  function share(s, day) { return (s.share || autoShare(s, day)) / 100; }

  // その人・その日の食事ごとの記録。弁当は前日の夕食から作る
  function slots(st, who, day) {
    var out = { breakfast: [], lunch: [], dinner: [], snack: [] };
    var has = function (e) { return e.who === 'both' || e.who === who; };
    var d = st.days[day];
    if (d) Object.keys(out).forEach(function (m) {
      (d[m] || []).filter(has).forEach(function (e) { out[m].push({ e: e, f: m === 'dinner' && e.bento ? 1 - BENTO : 1 }); });
    });
    var y = st.days[shift(day, -1)];
    // 昼に「食べない」「外食など」と記録した人は、お弁当を食べていない
    var noBento = out.lunch.some(function (x) { return x.e.type !== 'food'; });
    if (y && !noBento) (y.dinner || []).filter(has).forEach(function (e) { if (e.bento && e.type === 'food') out.lunch.push({ e: e, f: BENTO, bento: true }); });
    return out;
  }
  function entryAdd(tot, src, st, who, day, x) {
    var e = x.e; if (e.type !== 'food') return;
    var sh = e.who === 'both' ? (who === 'w' ? share(st.set, day) : 1 - share(st.set, day)) : 1;
    // 「どのくらい食べたか」は夕食に対する答えなので、弁当に回した分には掛けない
    var ate = x.bento ? 1 : (who === 'w' ? e.ateW : e.ateH);
    if (ate == null) ate = 1;
    var put = function (f, g) {
      ['p', 'fe', 'ca', 'fo', 'rt', 'io'].forEach(function (k) {
        var v = f.n[k] * g / 100; tot[k] += v;
        (src[k][f.k] = src[k][f.k] || 0); src[k][f.k] += v;
      });
      tot.g[f.k] = (tot.g[f.k] || 0) + g;
    };
    e.items.forEach(function (i) { var f = BY[i.k]; if (f) put(f, i.q * f.g * x.f * sh * ate); });
    if (e.rice) put(BY.rice, (who === 'w' ? st.set.riceW : st.set.riceH) * ate);
  }
  function blank() { var o = { g: {} }, s = {}; ['p', 'fe', 'ca', 'fo', 'rt', 'io'].forEach(function (k) { o[k] = 0; s[k] = {}; }); return { tot: o, src: s }; }

  // ok=計算に入れる / part=昼か夜の記録がない / out=外食など / sick=食べられなかった日 / none=記録なし
  function dayInfo(st, who, day) {
    var s = slots(st, who, day), r = blank(), any = false, skip = false;
    Object.keys(s).forEach(function (m) {
      s[m].forEach(function (x) { any = true; if (x.e.type === 'skip') skip = true; entryAdd(r.tot, r.src, st, who, day, x); });
    });
    var d = st.days[day] || {};
    r.status = who === 'w' && d.sick ? 'sick' : !any ? 'none' : skip ? 'out' : (s.lunch.length && s.dinner.length) ? 'ok' : 'part';
    return r;
  }

  function week(st, who, end) {
    var days = [], sum = blank(), n = 0, sup = 0, sick = 0, tg = {}, g = {}, maxRt = 0;
    NUT.forEach(function (x) { tg[x.k] = 0; });
    for (var i = 6; i >= 0; i--) {
      var k = shift(end, -i), r = dayInfo(st, who, k), d = st.days[k] || {};
      days.push({ day: k, status: r.status });
      if (who === 'w' && d.sup) sup++;
      if (r.status === 'sick') sick++;
      // 食べ過ぎの注意は、計算から外した日も含めて見る
      Object.keys(r.tot.g).forEach(function (f) { g[f] = (g[f] || 0) + r.tot.g[f]; });
      maxRt = Math.max(maxRt, r.tot.rt);
      if (r.status !== 'ok') continue;
      n++;
      var t = target(st.set, who, k), stg = stage(st.set, k);
      NUT.forEach(function (x) { tg[x.k] += t[x.k]; });
      ['p', 'fe', 'ca', 'fo', 'rt', 'io'].forEach(function (c) {
        sum.tot[c] += r.tot[c];
        Object.keys(r.src[c]).forEach(function (f) { sum.src[c][f] = (sum.src[c][f] || 0) + r.src[c][f]; });
      });
      if (who === 'w' && d.sup) {
        sum.tot.fe += st.set.supFe; sum.src.fe._sup = (sum.src.fe._sup || 0) + st.set.supFe;
        // 初期の葉酸サプリは食事分とは別に必要な量なので、食事の合計には足さない
        if (stg !== 1) { sum.tot.fo += st.set.supFo; sum.src.fo._sup = (sum.src.fo._sup || 0) + st.set.supFo; }
      }
    }
    var nut = NUT.map(function (x) {
      var avg = n ? sum.tot[x.k] / n : 0, t = n ? tg[x.k] / n : target(st.set, who, end)[x.k], q = avg / t;
      var top = Object.keys(sum.src[x.k]).map(function (f) { return { k: f, v: n ? sum.src[x.k][f] / n : 0 }; })
        .filter(function (a) { return a.v > 0; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
      return { k: x.k, name: x.name, unit: x.unit, d: x.d, avg: avg, target: t, ratio: q, level: q >= .9 ? 'good' : q >= .7 ? 'mid' : 'low', top: top };
    });
    return { days: days, n: n, enough: n >= 3, nut: nut, sup: sup, sick: sick, g: g, io: n ? sum.tot.io / n : 0, rt: n ? sum.tot.rt / n : 0, maxRt: maxRt };
  }

  // 妊娠中のとりすぎ注意（週の合計で判断）
  function cautions(st, w) {
    var out = [];
    var hg = 0, fish = [];
    FD.forEach(function (f) {
      var lim = f.tag.indexOf('m1') >= 0 ? 80 : 0;
      if (lim && w.g[f.k]) { hg += w.g[f.k] / lim; fish.push(f.name); }
    });
    if (hg > 1.05) out.push({ t: '水銀を多めに含む魚が続いています', b: fish.join('、') + 'は、妊娠中は合わせて週に1回（約80g）までが目安です。来週は鮭、あじ、さばなどに替えると安心です。' });
    if (w.maxRt > 2700) out.push({ t: 'ビタミンAをとりすぎた日があります', b: 'レバーやうなぎに多い成分です。毎日続けるのは避け、しばらくは控えめにしましょう。気になるときは健診で相談してください。' });
    if (w.io > 2000) out.push({ t: 'ヨウ素が多めです', b: '海藻に多い成分です。ひじきなどが続いている場合は、少し間をあけましょう。' });
    return out;
  }

  // 不足をうめる食材。shared=2人の料理 / solo=本人だけの1品
  function suggest(st, day, opt) {
    opt = opt || {};
    var w = week(st, 'w', day), t = target(st.set, 'w', day), sh = share(st.set, day), gap = {}, est = !w.enough;
    w.nut.forEach(function (x) {
      var g = est ? t[x.k] * .3 : t[x.k] - x.avg;
      if (g > t[x.k] * .05) gap[x.k] = g;
    });
    var no = st.set.exclude || [];
    function pick(solo) {
      var list = FD.filter(function (f) {
        return (solo ? f.ss : f.sd) > 0 && f.tag.indexOf('no') < 0 && no.indexOf(f.k) < 0 && (!opt.easy || f.tag.indexOf('q') >= 0);
      }).map(function (f) {
        var q = solo ? f.ss : f.sd, g = q * f.g * (solo ? 1 : sh), add = {}, score = 0;
        NUT.forEach(function (x) {
          add[x.k] = f.n[x.k] * g / 100;
          if (gap[x.k]) score += Math.min(add[x.k] / gap[x.k], 1) * Math.min(gap[x.k] / t[x.k], 1);
        });
        return { f: f, q: q, add: add, score: score };
      }).filter(function (a) { return a.score > 0; }).sort(function (a, b) { return b.score - a.score; });
      var c = {}, r = [];
      list.forEach(function (a) { c[a.f.cat] = c[a.f.cat] || 0; if (r.length < 5 && c[a.f.cat] < 2) { c[a.f.cat]++; r.push(a); } });
      r.forEach(function (a) {
        a.why = NUT.filter(function (x) { return gap[x.k] && a.add[x.k] >= t[x.k] * .05; })
          .sort(function (x, y) { return a.add[y.k] / t[y.k] - a.add[x.k] / t[x.k]; }).slice(0, 3);
      });
      return r;
    }
    return { estimated: est, gap: gap, any: Object.keys(gap).length > 0, shared: pick(false), solo: pick(true) };
  }

  // はじめて使う食材の量の初期値。2人分なのに最小の量が入ると、少なく記録されてしまうため
  function defQty(f, who) {
    if (who !== 'both') return f.ss || f.opts[0];
    if (f.sd) return f.sd;
    var veg = f.cat === '野菜' || f.cat === 'いも・きのこ・海藻';
    return veg ? f.opts[Math.floor((f.opts.length - 1) / 2)] : f.opts[1];
  }

  // 選べる量の一覧。1個ずつ数えるもの、1/2束のように分けるもの、グラムで量るものの3種類
  function steps(f) {
    var r = [], i;
    if (f.unit === 'g') { var s = f.opts[0] >= 50 ? 50 : f.opts[0] >= 30 ? 10 : 5; for (i = 1; i <= 20; i++) r.push(i * s); return r; }
    if (f.opts.some(function (o) { return o % 1; })) { r = [1 / 8, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 1.5, 2, 2.5, 3]; for (i = 4; i <= 10; i++) r.push(i); return r; }
    r.push(.5); for (i = 1; i <= (f.opts[0] >= 4 ? 50 : 20); i++) r.push(i); return r;
  }
  function step(f, q, dir) {
    var l = steps(f).filter(function (x) { return dir > 0 ? x > q + .001 : x < q - .001; });
    return l.length ? (dir > 0 ? l[0] : l[l.length - 1]) : q;
  }

  return { steps: steps, step: step, defQty: defQty, NUT: NUT, BY: BY, BENTO: BENTO, key: key, parse: parse, shift: shift, diff: diff, gest: gest, stage: stage, target: target, autoShare: autoShare, share: share, slots: slots, dayInfo: dayInfo, week: week, cautions: cautions, suggest: suggest };
})();
if (typeof module !== 'undefined') module.exports = Calc;
