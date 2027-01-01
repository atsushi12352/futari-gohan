(function () {
  'use strict';
  var KEY = 'gohan-v1', C = Calc, $ = function (s) { return document.querySelector(s); };
  var DEF = { ready: false, nameW: '妻', nameH: '夫', due: '', stage: 1, ageW: '30', ageH: '30', actW: 1, actH: 1, share: 0, riceW: 150, riceH: 200, rice: true, supFo: 400, supFe: 0, exclude: [] };
  var MEAL = { breakfast: '朝食', lunch: '昼食', dinner: '夕食', snack: '間食' };
  var CATS = ['よく使う', '野菜', '肉', '魚介', '大豆・卵・乳', 'いも・きのこ・海藻', '主食・果物など'];
  var ACT = ['低い', 'ふつう', '高い'];

  var demo = '', st = load(), tab = 'today', day = C.key(new Date()), person = 'w', tipText = '', open = '', easy = null, ed = null;
  function load() {
    var s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    s = s && s.set ? s : { set: {}, days: {}, last: {} };
    s.set = Object.assign({}, DEF, s.set); s.last = s.last || {}; s.days = s.days || {};
    Object.keys(DEF).forEach(function (k) { if (typeof DEF[k] === 'number') s.set[k] = Math.max(0, +s.set[k] || 0); });
    s.set.share = Math.round(s.set.share / 10) * 10;
    return s;
  }
  function save() {
    if (demo) return true; // サンプルは保存しない
    try { localStorage.setItem(KEY, JSON.stringify(st)); return true; }
    catch (e) { toast('保存できませんでした。端末の空き容量を確認してください'); return false; }
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function nm(w) { return esc(w === 'w' ? st.set.nameW : st.set.nameH); }
  function today() { return C.key(new Date()); }
  function dlabel(k) { var d = C.parse(k); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + '日月火水木金土'[d.getDay()] + '）'; }
  function qty(q, u) {
    var m = { 0.13: '1/8', 0.25: '1/4', 0.33: '1/3', 0.5: '1/2', 0.67: '2/3', 0.75: '3/4' }, r = Math.round(q * 100) / 100, t = m[r] || String(r);
    return u === '大さじ' ? u + t : t + u;
  }
  function fmt(v, d) { return v.toLocaleString('ja-JP', { maximumFractionDigits: d, minimumFractionDigits: d }); }
  var tt; function toast(m) { var t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(tt); tt = setTimeout(function () { t.className = ''; }, 2600); }
  function seg(name, val, opts, label) {
    return '<div class="seg" role="group" aria-label="' + label + '">' + opts.map(function (o) {
      return '<button data-act="' + name + '" data-v="' + o[0] + '" aria-pressed="' + (String(o[0]) === String(val)) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function sw(act, on, label, small) {
    return '<label class="row"><span class="grow">' + label + (small ? '<small>' + small + '</small>' : '') + '</span><input type="checkbox" role="switch" class="sw" data-act="' + act + '"' + (on ? ' checked' : '') + '></label>';
  }
  var L = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', R = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  /* ---------- きょう ---------- */
  function entryText(e) {
    if (e.type === 'skip') return '外食など（計算に入れない）';
    if (e.type === 'none') return '食べなかった';
    var t = e.items.map(function (i) { return C.BY[i.k] ? C.BY[i.k].name : ''; });
    if (e.rice) t.unshift('ごはん');
    return t.join('、') || '（食材なし）';
  }
  function vToday() {
    var d = st.days[day] || {}, g = C.gest(st.set, day), h = '<h1>' + (day === today() ? 'きょう' : 'きろく') + '</h1>';
    h += '<p class="sub">' + (g !== null && g >= 0 && g <= 294 ? '妊娠' + Math.floor(g / 7) + '週' + g % 7 + '日・' : '') + '妊娠' + ['', '初期', '中期', '後期'][C.stage(st.set, day)] + 'の目安で計算</p>';
    if (g !== null && (g < 0 || g > 294)) h += '<div class="warn"><b>出産予定日を確認してください</b><p>' + (g > 294 ? '予定日から2週間以上たっています。産後や授乳中は必要な栄養が変わりますが、このアプリはまだ対応していません。' : '予定日が先すぎるようです。設定で直せます。') + '</p></div>';
    h += '<div class="daynav"><button class="round" data-act="day" data-v="-1" aria-label="前の日">' + L + '</button><b>' + dlabel(day) + '</b><button class="round" data-act="day" data-v="1" aria-label="次の日"' + (day >= today() ? ' disabled' : '') + '>' + R + '</button></div>';
    ['dinner', 'lunch', 'breakfast', 'snack'].sort(function (a, b) { return Object.keys(MEAL).indexOf(a) - Object.keys(MEAL).indexOf(b); }).forEach(function (m) {
      var es = d[m] || [], y = st.days[C.shift(day, -1)], b = m === 'lunch' && y ? (y.dinner || []).filter(function (e) { return e.bento; }) : [];
      h += '<h2>' + MEAL[m] + '</h2><div class="card">';
      b.forEach(function (e) { h += '<div class="row"><span class="grow">前の日の夕食をお弁当に<small>' + esc(entryText(e)) + '</small></span></div>'; });
      es.forEach(function (e, i) {
        h += '<button class="row chev" data-act="edit" data-m="' + m + '" data-i="' + i + '"><span class="grow">' + esc(entryText(e)) + '<small>' + (e.who === 'both' ? '2人分' : nm(e.who) + 'だけ') + (e.bento ? '・明日のお弁当にも' : '') + '</small></span></button>';
      });
      h += '<button class="row tint" data-act="add" data-m="' + m + '">' + (es.length || b.length ? 'さらに追加' : '記録する') + '</button></div>';
      if (b.length && m === 'lunch') h += '<p class="note">お弁当を食べなかった日は、昼食に「食べない」か「外食など」を記録すると外れます。</p>';
    });
    h += '<h2>' + nm('w') + 'の体調</h2><div class="card">' +
      sw('sup', d.sup, 'サプリを飲んだ', '葉酸' + st.set.supFo + 'µg' + (st.set.supFe ? '・鉄' + st.set.supFe + 'mg' : '') + '（設定で変更）') +
      sw('sick', d.sick, 'あまり食べられなかった', 'この日は過不足の計算から外します') + '</div>';
    var recent = 0; for (var i = 0; i < 3; i++) if ((st.days[C.shift(day, -i)] || {}).sick) recent++;
    if (recent >= 2) h += sickCard();
    return h;
  }
  function sickCard() {
    return '<div class="warn"><b>食べられない日が続いています</b><p>つわりの時期は、食べられるものを食べられるときに、で大丈夫です。</p><p>水分がとれない、尿が減った、体重が減り続けるときは、次の健診を待たずに産婦人科へ連絡してください。</p></div>';
  }

  /* ---------- 1週間 ---------- */
  var LV = { good: ['✓', '足りていそう'], mid: ['–', 'もう少し'], low: ['!', '少なめかも'] };
  function vWeek() {
    var w = C.week(st, person, today()), h = '<h1>1週間</h1><p class="sub">' + dlabel(w.days[0].day) + '〜' + dlabel(w.days[6].day) + '</p>';
    h += '<div style="margin:.8rem 0">' + seg('person', person, [['w', nm('w')], ['h', nm('h')]], '表示する人') + '</div>';
    var MK = { ok: ['✓', '計算に入れた日'], part: ['△', '昼か夜の記録がない日'], out: ['外', '外食などの日'], sick: ['休', '食べられなかった日'], none: ['', '記録なし'] };
    h += '<div class="card pad"><div class="week">' + w.days.map(function (d) {
      return '<div>' + '日月火水木金土'[C.parse(d.day).getDay()] + '<i class="' + d.status + '" role="img" aria-label="' + MK[d.status][1] + '">' + MK[d.status][0] + '</i></div>';
    }).join('') + '</div><p class="sub" style="text-align:center;margin:.7rem 0 0">' + (w.n ? '✓の' + w.n + '日分で計算' : 'まだ計算できる日がありません') + '</p></div>';
    h += '<p class="note">昼と夜の両方が記録された日だけを平均します。△=片方だけ　外=外食など　休=食べられなかった日</p>';
    if (!w.enough && person === 'w' && w.sick >= 2) h += '<div class="card empty" style="margin-top:1rem"><b>今週は栄養の計算をお休みします</b><p class="sub">食べられない日が続いているので、過不足は気にしなくて大丈夫です。食べられるものと水分を優先しましょう。</p></div>' + sickCard();
    else if (!w.enough) h += '<div class="card empty" style="margin-top:1rem"><b>あと' + (3 - w.n) + '日分で見られます</b><p class="sub">日によるばらつきが大きいので、3日分たまってから表示します。</p></div>';
    else {
      var low = w.nut.filter(function (n) { return n.level !== 'good'; }).sort(function (a, b) { return a.ratio - b.ratio; })[0];
      h += '<div class="card pad" style="margin-top:1rem"><b>' + (low ? 'まずは' + low.name + 'から' : '記録した4つの栄養は足りていそうです') + '</b><p class="sub">' + (low ? '一度に全部そろえなくて大丈夫です。「おすすめ」から1つ足してみましょう。' : 'いまの食事を続けましょう。') + '</p></div>';
      h += '<h2>1日あたりの平均</h2><div class="card">' + w.nut.map(function (n) {
        var on = open === n.k, u = n.unit;
        return '<button class="nut ' + n.level + '" data-act="open" data-v="' + n.k + '" aria-expanded="' + on + '"><span class="top"><b>' + n.name + '</b><span class="badge"><span aria-hidden="true">' + LV[n.level][0] + '</span>' + LV[n.level][1] + '</span></span>' +
          '<span class="meter" style="display:block" aria-hidden="true"><span style="width:' + Math.min(n.ratio / 1.2 * 100, 100) + '%"></span></span><span class="sub">約' + fmt(n.avg, n.d) + u + '　目標' + fmt(n.target, n.d) + u + '</span>' +
          (on ? '<span class="src" style="display:block">' + (n.top.map(function (t) { return '<div><span>' + (t.k === '_sup' ? 'サプリ' : C.BY[t.k].name) + '</span><span>' + fmt(t.v, n.d) + u + '</span></div>'; }).join('') || '記録した食材に含まれていません') + '</span>' : '') + '</button>';
      }).join('') + '</div><p class="note">食材の大体の量からの推定です。調味料やだしは含みません。朝食や間食を記録していないと、実際より少なく出ます。エネルギーと塩分は見ていません。項目をタップすると、多くとれた食材が見られます。</p>';
    }
    if (person === 'w') {
      if (C.stage(st.set, today()) === 1) h += '<h2>葉酸サプリ</h2><div class="card pad"><b>7日のうち' + w.sup + '日</b><p class="sub">妊娠初期は、食事の葉酸とは別に、サプリなどで1日400µgとることが勧められています。</p></div>';
      C.cautions(st, w).forEach(function (c) { h += '<div class="warn"><b>' + c.t + '</b><p>' + c.b + '</p></div>'; });
    }
    return h;
  }

  /* ---------- おすすめ ---------- */
  function vTips() {
    if (easy === null) easy = !!((st.days[today()] || {}).sick || (st.days[C.shift(today(), -1)] || {}).sick);
    var s = C.suggest(st, today(), { easy: easy }), h = '<h1>おすすめ</h1><p class="sub">' + (s.estimated ? '記録がたまるまでは、妊娠中に不足しやすい栄養から選んでいます' : nm('w') + 'の1週間の平均で、足りなさそうな栄養から選んでいます') + '</p>';
    h += '<div class="card" style="margin-top:.9rem">' + sw('easy', easy, 'かんたんで食べやすいもの', '料理がつらい日に') + '</div>';
    if (!s.any) return h + '<div class="card empty" style="margin-top:1rem"><b>記録した4つの栄養は足りていそうです</b><p class="sub">いまの食事を続けましょう。</p></div>' + guide();
    function list(a, solo) {
      return a.length ? '<div class="card">' + a.map(function (x) {
        return '<div class="row"><span class="grow"><b>' + x.f.name + '</b>　' + qty(x.q, x.f.unit) + '<small>' + x.why.map(function (n) { return n.name + ' +' + fmt(x.add[n.k], n.d) + n.unit; }).join('　') + '</small></span></div>';
      }).join('') + '</div>' : '<div class="card pad sub">条件に合う食材がありません</div>';
    }
    tipText = 'ごはん帳の買い物候補\n' + s.shared.concat(s.solo).map(function (x) { return '・' + x.f.name + ' ' + qty(x.q, x.f.unit); }).join('\n') + '\n（どれか1〜2つで大丈夫）';
    h += '<h2>2人の料理に使う</h2>' + list(s.shared) + '<p class="note">肉や魚は、いつもの主菜と置きかえてください。量は2人分、栄養は' + nm('w') + 'に入る分です。</p>';
    h += '<h2>' + nm('w') + 'だけに1品</h2>' + list(s.solo, 1) + '<p class="note">全部でなく、どれか1つで大丈夫です。</p><button class="btn soft" style="margin-top:1rem" data-act="send">買い物候補を送る</button>';
    if (C.stage(st.set, today()) > 1 && s.gap.fe) h += '<div class="card pad" style="margin-top:1rem"><b>鉄は食事だけで足りないこともあります</b><p class="sub">中期からは必要量が大きく増えます。健診の血液検査の結果をもとに、医師に相談してください。</p></div>';
    return h + guide();
  }
  function guide() { return '<h2>妊娠中に気をつけたい食べ物</h2><div class="card"><button class="row chev" data-act="guide"><span class="grow">避けるもの・量に気をつけるもの</span></button></div>'; }

  /* ---------- 設定 ---------- */
  function sel(k, opts, label) {
    return '<label class="row"><span class="grow">' + label + '</span><select data-act="set" data-k="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(st.set[k]) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
  }
  function inp(k, type, label, unit, small) {
    return '<label class="row"><span class="grow">' + label + (small ? '<small>' + small + '</small>' : '') + '</span><input type="' + type + '" data-act="set" data-k="' + k + '" value="' + esc(st.set[k]) + '"' + (type === 'number' ? ' inputmode="decimal" min="0"' : type === 'text' ? ' maxlength="8"' : '') + '>' + (unit ? '<span class="sub">' + unit + '</span>' : '') + '</label>';
  }
  function basics() {
    var act = ACT.map(function (a, i) { return [i, a]; });
    return '<h2>' + nm('w') + '（妊娠中）</h2><div class="card">' + inp('nameW', 'text', '呼び名') + inp('due', 'date', '出産予定日') +
      (st.set.due ? '' : sel('stage', [[1, '初期（〜13週）'], [2, '中期（14〜27週）'], [3, '後期（28週〜）']], '予定日が未定のとき')) + sel('ageW', [['18', '18〜29歳'], ['30', '30〜49歳']], '年齢') + sel('actW', act, '活動量') + '</div>' +
      '<h2>' + nm('h') + '</h2><div class="card">' + inp('nameH', 'text', '呼び名') + sel('ageH', [['18', '18〜29歳'], ['30', '30〜49歳'], ['50', '50〜64歳']], '年齢') + sel('actH', act, '活動量') + '</div>';
  }
  function shareUI() {
    var a = C.autoShare(st.set, today()), v = st.set.share || a;
    return '<h2>料理の分け方</h2><div class="card pad"><b id="sharetext">' + nm('w') + ' ' + v + '%　' + nm('h') + ' ' + (100 - v) + '%</b><input type="range" data-act="share" min="10" max="90" step="10" value="' + v + '" aria-label="' + nm('w') + 'が食べる割合" style="width:100%;height:2.75rem;accent-color:var(--tint)">' +
      '<p class="sub">' + (st.set.share ? '手動で設定中' : '必要なエネルギーの比率から自動で設定中') + '。おかずを取り分けたときの量に合わせてください。</p>' + (st.set.share ? '<button class="tint" style="min-height:2.75rem" data-act="autoshare">自動（' + a + '%）に戻す</button>' : '') + '</div>';
  }
  function supLimit() { return st.set.ageW === '18' ? 900 : 1000; }
  function vSet() {
    var h = '<h1>設定</h1>' + basics() + shareUI();
    h += '<h2>ごはん</h2><div class="card">' + sw('rice', st.set.rice, '昼と夜に自動で足す', 'めんやパンの日は自動で外れます') + inp('riceW', 'number', nm('w') + 'の1杯', 'g') + inp('riceH', 'number', nm('h') + 'の1杯', 'g') + '</div><p class="note">普通のお茶わん1杯で約150gです。</p>';
    h += '<h2>サプリ（1日分）</h2><div class="card">' + inp('supFo', 'number', '葉酸', 'µg') + inp('supFe', 'number', '鉄', 'mg') + '</div><p class="note">商品の表示どおりに入れてください。マルチビタミンは、ビタミンA（レチノール）が入っていないかも確認しましょう。妊娠前から葉酸の量を指示されている方や、過去の妊娠で赤ちゃんに二分脊椎などがあった方は、量を主治医に確認してください。</p>';
    var ul = supLimit();
    h += '<div class="warn" id="ul"' + (st.set.supFo > ul ? '' : ' hidden') + '><b>葉酸サプリの量が多めです</b><p>サプリなどからの葉酸は、1日' + ul + 'µgが上限の目安です。医師の指示で飲んでいる場合は、そのまま指示に従ってください。</p></div>';
    h += '<h2>提案に出さない食材</h2><div class="card"><button class="row chev" data-act="exclude"><span class="grow">アレルギー・苦手なもの</span><span class="val">' + (st.set.exclude.length ? st.set.exclude.length + '品' : 'なし') + '</span></button></div>';
    if (!demo) h += '<h2>サンプル</h2><div class="card"><button class="row chev" data-act="demo" data-v="normal"><span class="grow">サンプルで動きを見る<small>架空の1週間分の記録を表示します。あなたの記録はそのまま残ります</small></span></button></div>';
    if (!demo) h += '<h2>データ</h2><div class="card"><button class="row tint" data-act="export">バックアップを書き出す</button><label class="row tint" style="cursor:pointer">バックアップから戻す<input type="file" accept="application/json,.json" data-act="import" style="position:absolute;inset:0;opacity:0"></label><button class="row red" data-act="wipe">すべて消去</button></div><p class="note">記録はこの端末の中だけに保存され、外部には送信されません。2台のスマホで同じ記録は見られないので、記録する端末を1台に決めてください。</p><p class="note">iPhoneのSafariでは、しばらく開かないと記録が消えることがあります。共有ボタンから「ホーム画面に追加」して使い、ときどきバックアップを書き出してください。</p>';
    h += '<h2>このアプリについて</h2><div class="card"><button class="row chev" data-act="about"><span class="grow">計算方法と出典</span></button></div><p class="note">健康づくりの参考用です。診断や治療の代わりにはなりません。糖尿病（妊娠糖尿病を含む）、甲状腺や腎臓の病気などで治療中の方、食事の指示を受けている方は、医師や管理栄養士の指示を優先してください。</p>';
    return h;
  }
  function vWelcome() {
    return '<h1>ふたりごはん帳</h1><p>2人分の料理に使った食材をざっくり記録すると、1週間単位で栄養の過不足がわかります。</p>' + basics() +
      '<p class="note">料理の分け方は自動で設定します。あとから設定で変えられます。</p><p class="note">健康づくりの参考用で、医師の診断や指示に代わるものではありません。</p><button class="btn" style="margin-top:1.2rem" data-act="start">はじめる</button><button class="btn soft" style="margin-top:.7rem" data-act="demo" data-v="normal">サンプルで動きを見る</button>';
  }

  function render(keep) {
    var y = scrollY, w = !st.set.ready, f = keep ? focusKey() : '';
    $('.tabs').style.display = w ? 'none' : '';
    $('#view').innerHTML = (demo ? '<div class="demo"><div class="demohead"><span><b>サンプルを表示中</b><small>自由にさわれます。変更は保存されません</small></span><button data-act="demo" data-v="">終了</button></div>' + seg('demo', demo, Demo.SCENES, 'サンプルの種類') + '</div>' : '') + (w ? vWelcome() : { today: vToday, week: vWeek, tips: vTips, set: vSet }[tab]());
    document.querySelectorAll('[data-tab]').forEach(function (b) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    scrollTo(0, keep ? y : 0); refocus(f);
  }

  // 描き直したあとも同じボタンに戻す（読み上げやキーボードで位置を見失わないように）
  var pressed = null;
  function focusKey() {
    var d = pressed && pressed.dataset; pressed = null; if (!d || !d.act) return '';
    return '[data-act="' + d.act + '"]' + ['v', 'i', 'm'].map(function (k) { return d[k] == null ? '' : '[data-' + k + '="' + d[k] + '"]'; }).join('');
  }
  function refocus(s) { var x = s && document.querySelector(($('#sheet').open ? '#sheet ' : '#view ') + s); if (x) x.focus({ preventScroll: true }); }

  /* ---------- 食事のシート ---------- */
  function sheet(title, body, left, right) {
    var s = $('#sheet');
    s.innerHTML = '<div class="bar"><button data-act="' + (left ? 'cancel' : 'none') + '">' + (left || '') + '</button><h2 id="sheet-title">' + title + '</h2><button data-act="' + (right === '保存' ? 'save' : 'cancel') + '">' + right + '</button></div><div class="body">' + body + '</div>';
    if (!s.open) s.showModal();
  }
  function openMeal(m, i) {
    var e = i == null ? { type: 'food', who: m === 'breakfast' || m === 'snack' ? 'w' : 'both', items: [], rice: st.set.rice && (m === 'lunch' || m === 'dinner'), bento: false, ateW: 1, ateH: 1 } : JSON.parse(JSON.stringify(st.days[day][m][i]));
    ed = { m: m, i: i, e: e, cat: 'よく使う', q: '', riceTouched: i != null, base: JSON.stringify(e) };
    drawMeal();
  }
  function recentFoods() {
    var a = Object.keys(st.last).filter(function (k) { return C.BY[k]; }).sort(function (x, y) { return (st.last[y].n || 0) - (st.last[x].n || 0); });
    'egg natto momen komatsuna carrot onion pork_momo chicken_momo salmon broccoli cabbage shimeji milk yogurt'.split(' ').forEach(function (k) { if (a.indexOf(k) < 0) a.push(k); });
    return a.slice(0, 16).map(function (k) { return C.BY[k]; });
  }
  function foodList() {
    var q = ed.q.trim().toLowerCase().replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 96); });
    var l = q ? FOODS.filter(function (f) { return f.yomi.indexOf(q) >= 0 || f.name.toLowerCase().replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 96); }).indexOf(q) >= 0; }) : ed.cat === 'よく使う' ? recentFoods() : FOODS.filter(function (f) { return f.cat === ed.cat; });
    return l.length ? '<div class="chips">' + l.map(function (f) { var on = ed.e.items.some(function (i) { return i.k === f.k; }); return '<button class="chip" data-act="food" data-v="' + f.k + '" aria-pressed="' + on + '">' + f.name + '</button>'; }).join('') + '</div>' : '<p class="sub">見つかりません。近い食材で代用してください。</p>';
  }
  function mealBody() {
    var e = ed.e, m = ed.m, h = '', rm = ed.i == null ? '' : '<button class="btn soft red" style="margin-top:1.6rem;background:var(--card);color:var(--red)" data-act="remove">この記録を消す</button>';
    h += seg('who', e.who, [['both', '2人分'], ['w', nm('w') + 'だけ'], ['h', nm('h') + 'だけ']], '誰の分か') + '<div style="height:.7rem"></div>';
    h += seg('type', e.type, [['food', '家のごはん'], ['skip', '外食など'], ['none', '食べない']], '食事の種類');
    if (e.type === 'skip') return h + '<p class="note">この日は過不足の計算から外します。</p>' + rm;
    if (e.type === 'none') return h + '<p class="note">食べなかった食事として計算します。</p>' + rm;
    var prev = null; for (var i = 1; i <= 14 && !prev; i++) { var d = st.days[C.shift(day, -i)]; prev = d && (d[m] || []).filter(function (x) { return x.type === 'food' && x.items.length; })[0]; }
    if (!e.items.length && prev) { ed.prev = prev; h += '<button class="btn soft" style="margin-top:1rem" data-act="copy">前回の' + MEAL[m] + 'と同じにする</button><p class="note">' + esc(entryText(prev)) + '</p>'; }
    if (e.items.length) h += '<h2>使った量' + (e.who === 'both' ? '（2人分）' : '') + '</h2><div class="card">' + e.items.map(function (x, n) {
      var f = C.BY[x.k], g = f.unit === 'g', b = function (d, t, w) { return '<button class="step" data-act="step" data-i="' + n + '" data-v="' + d + '" aria-label="' + f.name + 'を' + w + '"' + (C.step(f, x.q, d) === x.q ? ' disabled' : '') + '>' + t + '</button>'; };
      var gram = '<label class="g"><input type="number" inputmode="decimal" min="0" max="5000" data-act="g" data-i="' + n + '" value="' + Math.round(x.q * f.g) + '" aria-label="' + f.name + 'のグラム数">g</label>';
      return '<div class="item"><div class="head"><b>' + f.name + '</b><button class="del" data-act="del" data-i="' + n + '" aria-label="' + f.name + 'を外す">外す</button></div><div class="amount">' + b(-1, '−', '減らす') +
        (g ? gram : '<select data-act="q" data-i="' + n + '" aria-label="' + f.name + 'の量">' + qopts(f, x.q) + '</select>') + b(1, '＋', '増やす') + (g ? '' : gram) + '</div></div>';
    }).join('') + '</div>';
    h += '<h2>食材をえらぶ</h2><input type="search" id="q" placeholder="食材をさがす" aria-label="食材をさがす" value="' + esc(ed.q) + '" autocomplete="off"><div class="chips scroll" style="margin-top:.7rem;margin-bottom:.7rem">' + CATS.map(function (c) { return '<button class="chip" data-act="cat" data-v="' + c + '" aria-pressed="' + (c === ed.cat) + '">' + c + '</button>'; }).join('') + '</div><div id="foods" class="card pad">' + foodList() + '</div>';
    h += '<h2>そのほか</h2><div class="card">' + sw('erice', e.rice, 'ごはんも食べた', 'いつもの1杯を1人ずつ足します') + (m === 'dinner' ? sw('bento', e.bento, '明日のお弁当にも使う', '3分の1をお弁当の分として計算します') : '') + '</div>';
    h += '<h2>どのくらい食べた？</h2><div class="card pad">' + ['w', 'h'].filter(function (p) { return e.who === 'both' || e.who === p; }).map(function (p) {
      return '<p class="sub">' + nm(p) + '</p>' + seg('ate' + p, p === 'w' ? e.ateW : e.ateH, [[1, '全部'], [.5, '半分'], [.1, '少しだけ']], nm(p) + 'が食べた量');
    }).join('') + '</div>';
    h += rm;
    return h;
  }
  function qopts(f, q) {
    var l = C.steps(f); if (!l.some(function (o) { return Math.abs(o - q) < .001; })) l.push(q);
    return l.sort(function (a, b) { return a - b; }).map(function (o) { return '<option value="' + o + '"' + (Math.abs(o - q) < .001 ? ' selected' : '') + '>' + qty(o, f.unit) + '</option>'; }).join('');
  }
  function drawMeal() {
    var b = $('#sheet .body'), was = b && $('#sheet').open, y = was ? b.scrollTop : 0, f = focusKey(), top = function () { var x = $('#foods'); return x ? x.getBoundingClientRect().top : null; };
    var t = was ? top() : null;
    sheet(MEAL[ed.m], mealBody(), 'キャンセル', '保存');
    $('#sheet .body').scrollTop = y;
    // 食材をえらんだとき、上に行が増えても一覧の位置を動かさない（押し間違い防止）
    if (t !== null && top() !== null && f && f.indexOf('"food"') > 0) $('#sheet .body').scrollTop = y + top() - t;
    refocus(f);
  }
  function saveMeal() {
    var e = ed.e, d = st.days[day] = st.days[day] || {}, a = d[ed.m] = d[ed.m] || [];
    e.items = e.items.filter(function (x) { return x.q > 0; });
    if (e.type === 'food' && !e.items.length && !e.rice) return toast('食材をえらんでください');
    if (e.type !== 'food') { e.items = []; e.rice = false; e.bento = false; }
    if (ed.i == null) a.push(e); else a[ed.i] = e;
    e.items.forEach(function (x) { var l = st.last[x.k] = st.last[x.k] || { n: 0 }; l.n++; l[e.who === 'both' ? 'q2' : 'q1'] = x.q; });
    if (save()) { $('#sheet').close(); ed = null; render(true); toast('保存しました'); }
  }
  function close() {
    if (ed && JSON.stringify(ed.e) !== ed.base && !confirm('入力した内容を保存せずに閉じますか？')) return;
    ed = null; $('#sheet').close(); render(true);
  }

  var GUIDE = '<h2>避けましょう</h2><div class="card pad"><ul><li><b>加熱していないナチュラルチーズ、生ハム、肉や魚のパテ、スモークサーモン</b><br><span class="sub">リステリア菌に感染しやすい時期です。冷蔵庫でも増えるので、十分に加熱します。</span></li><li><b>加熱が不十分な肉</b><br><span class="sub">トキソプラズマなどを防ぐため、中心まで火を通します。</span></li><li><b>お酒</b><br><span class="sub">授乳が終わるまで控えます。</span></li></ul></div>' +
    '<h2>量に気をつけましょう</h2><div class="card pad"><ul><li><b>レバー</b><br><span class="sub">ビタミンAがとても多く、特に妊娠初期はなるべく控えます。鶏や豚のレバーは20gほどで1日の上限を超えます。サプリのビタミンAも確認してください。</span></li><li><b>金目鯛、めかじき、くろまぐろ、めばちまぐろ</b><br><span class="sub">合わせて週に1回（約80g）まで。きはだ、びんなが、ツナ缶、鮭、あじ、さば、いわし、ぶりなどは普段どおりで大丈夫です。</span></li><li><b>コーヒーなどのカフェイン</b><br><span class="sub">飲みすぎに注意します。海外の機関では、1日200〜300mgまでが目安です（コーヒー200mLで約120mg）。</span></li></ul></div>' +
    '<p class="note">食べてしまったことに気づいても、1回で慌てる必要はありません。心配なときや、発熱などの症状があるときは産婦人科に相談してください。</p><p class="note">出典: <a href="https://www.fsc.go.jp/okaasan.html" target="_blank" rel="noopener">食品安全委員会</a>、<a href="https://www.mhlw.go.jp/topics/bukyoku/iyaku/syoku-anzen/suigin/" target="_blank" rel="noopener">厚生労働省（魚と水銀）</a></p>';
  var ABOUT = '<h2>計算のしかた</h2><div class="card pad"><ul><li>食材の量に成分表の値を掛け、設定した割合で2人に分けます。</li><li>束や個の重さは、このアプリで決めた目安です。実際とは2〜3割ずれることがあります。</li><li>葉物などの野菜は、ゆでて減る分を引いています。</li><li>調味料、だし、飲み物は含みません。</li><li>昼と夜の両方が記録された日だけを平均します。</li><li>目標の9割以上を「足りていそう」、7割以上を「もう少し」、それ未満を「少なめかも」と表示します。この区切りはこのアプリで決めたものです。</li></ul></div><h2>出典</h2><div class="card pad"><ul><li><a href="https://www.mhlw.go.jp/stf/newpage_44138.html" target="_blank" rel="noopener">厚生労働省 日本人の食事摂取基準（2025年版）</a></li><li><a href="https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html" target="_blank" rel="noopener">文部科学省 日本食品標準成分表（八訂）増補2023年</a>を加工して作成</li></ul></div>';
  function exBody() {
    return '<p class="sub">選んだ食材は「おすすめ」に出なくなります。</p>' + CATS.slice(1).map(function (c) {
      return '<h2>' + c + '</h2><div class="chips">' + FOODS.filter(function (f) { return f.cat === c && (f.sd || f.ss); }).map(function (f) { return '<button class="chip" data-act="ex" data-v="' + f.k + '" aria-pressed="' + (st.set.exclude.indexOf(f.k) >= 0) + '">' + f.name + '</button>'; }).join('') + '</div>';
    }).join('');
  }
  function flag(k, v) { var d = st.days[day] = st.days[day] || {}; if (v) d[k] = true; else delete d[k]; save(); }

  /* ---------- 操作 ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; if (tab === 'today') day = today(); return render(); }
    var b = ev.target.closest('button[data-act]'); if (!b) return;
    var a = b.dataset.act, v = b.dataset.v, i = +b.dataset.i; pressed = b;
    if (a === 'day') { var n = C.shift(day, +v); if (n <= today()) { day = n; render(true); } }
    else if (a === 'add') openMeal(b.dataset.m);
    else if (a === 'edit') openMeal(b.dataset.m, i);
    else if (a === 'person') { person = v; render(true); }
    else if (a === 'open') { open = open === v ? '' : v; render(true); }
    else if (a === 'send') {
      if (navigator.share) navigator.share({ text: tipText }).catch(function () { });
      else if (navigator.clipboard) navigator.clipboard.writeText(tipText).then(function () { toast('コピーしました'); }, function () { toast('コピーできませんでした'); });
      else toast('この端末では送れません');
    }
    else if (a === 'demo') {
      demo = v; easy = null; open = ''; day = today();
      if (v) { st = Demo.make(v, day); st.set = Object.assign({}, DEF, st.set); if (!b.closest('.demo')) { tab = 'week'; person = 'w'; } }
      else { st = load(); tab = 'today'; }
      render(!!(v && b.closest('.demo')));
    }
    else if (a === 'guide') sheet('気をつけたい食べ物', GUIDE, '', '閉じる');
    else if (a === 'about') sheet('計算方法と出典', ABOUT, '', '閉じる');
    else if (a === 'exclude') sheet('提案に出さない食材', exBody(), '', '完了');
    else if (a === 'ex') { var x = st.set.exclude, p = x.indexOf(v); if (p < 0) x.push(v); else x.splice(p, 1); save(); b.setAttribute('aria-pressed', p < 0); }
    else if (a === 'cancel') close();
    else if (a === 'start') { st.set.ready = true; save(); render(); }
    else if (a === 'autoshare') { st.set.share = 0; save(); render(true); }
    else if (a === 'export') {
      var u = URL.createObjectURL(new Blob([JSON.stringify(st)], { type: 'application/json' })), l = document.createElement('a');
      l.href = u; l.download = 'gohan-' + today() + '.json'; l.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    }
    else if (a === 'wipe') { if (confirm('記録と設定をすべて消します。元に戻せません。')) { localStorage.removeItem(KEY); st = load(); tab = 'today'; render(); } }
    else if (ed) {
      var e = ed.e;
      if (a === 'save') return saveMeal();
      if (a === 'who') e.who = v;
      else if (a === 'type') e.type = v;
      else if (a === 'atew') e.ateW = +v;
      else if (a === 'ateh') e.ateH = +v;
      else if (a === 'cat') { ed.cat = v; ed.q = ''; }
      else if (a === 'copy') { ed.e = Object.assign(JSON.parse(JSON.stringify(ed.prev)), { ateW: 1, ateH: 1 }); ed.riceTouched = true; }
      else if (a === 'food') {
        var at = e.items.findIndex(function (z) { return z.k === v; }), f = C.BY[v];
        if (at >= 0) e.items.splice(at, 1);
        else { e.items.push({ k: v, q: (st.last[v] || {})[e.who === 'both' ? 'q2' : 'q1'] || C.defQty(f, e.who) }); }
        if (!ed.riceTouched && (ed.m === 'lunch' || ed.m === 'dinner')) e.rice = st.set.rice && !e.items.some(function (z) { return C.BY[z.k].tag.indexOf('staple') >= 0; });
      }
      else if (a === 'step') e.items[i].q = C.step(C.BY[e.items[i].k], e.items[i].q, +v);
      else if (a === 'del') e.items.splice(i, 1);
      else if (a === 'remove') { if (!confirm('この記録を消しますか？')) return; st.days[day][ed.m].splice(ed.i, 1); save(); ed = null; $('#sheet').close(); return render(true); }
      else return;
      drawMeal();
    }
  });
  document.addEventListener('input', function (ev) {
    if (ev.target.dataset.act === 'share') $('#sharetext').textContent = st.set.nameW + ' ' + ev.target.value + '%　' + st.set.nameH + ' ' + (100 - ev.target.value) + '%';
    if (ev.target.id === 'q') { ed.q = ev.target.value; $('#foods').innerHTML = foodList(); }
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target, a = t.dataset.act; if (!a) return; pressed = t;
    if (a === 'sup' || a === 'sick') { flag(a, t.checked); render(true); }
    else if (a === 'easy') { easy = t.checked; render(true); }
    else if (a === 'rice') { st.set.rice = t.checked; save(); }
    else if (a === 'erice') { ed.e.rice = t.checked; ed.riceTouched = true; }
    else if (a === 'bento') ed.e.bento = t.checked;
    else if (a === 'g') { var x = ed.e.items[+t.dataset.i]; x.q = Math.max(0, Math.min(5000, +t.value || 0)) / C.BY[x.k].g; var sl = t.closest('.amount').querySelector('select'); if (sl) sl.innerHTML = qopts(C.BY[x.k], x.q); }
    else if (a === 'q') { ed.e.items[+t.dataset.i].q = +t.value; drawMeal(); }
    else if (a === 'share') { st.set.share = +t.value; save(); render(true); }
    else if (a === 'set') {
      var k = t.dataset.k, v = t.value;
      if (typeof DEF[k] === 'number') v = Math.max(0, +v || 0);
      if (k === 'nameW' || k === 'nameH') v = v.trim() || DEF[k];
      st.set[k] = v; save(); if (t.type === 'number' || t.type === 'text') { t.value = v; if ($('#ul')) $('#ul').hidden = st.set.supFo <= supLimit(); } else render(true);
    }
    else if (a === 'import') {
      var r = new FileReader(); r.onload = function () {
        try { var s = JSON.parse(r.result); if (!s.set || !s.days) throw 0; if (!confirm('いまの記録を、バックアップの内容に置き換えます。')) return; localStorage.setItem(KEY, JSON.stringify(s)); st = load(); render(); toast('戻しました'); }
        catch (e) { toast('このファイルは読み込めませんでした'); }
      }; if (t.files[0]) r.readAsText(t.files[0]);
    }
  });
  $('#sheet').addEventListener('cancel', function (ev) { ev.preventDefault(); close(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !ed && !$('#sheet').open) { if (tab === 'today' && day > today()) day = today(); render(true); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  render();
})();
