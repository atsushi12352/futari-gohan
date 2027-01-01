// サンプルモード用の架空の記録。画面の動きを見るためだけに使い、保存はしない
var Demo = (function () {
  'use strict';
  var F = typeof Calc !== 'undefined' ? Calc : require('./calc.js');
  var SCENES = [['normal', 'ふつうの週'], ['sick', 'つわりの週'], ['care', '注意が出る週']];
  // 'egg:2 natto:1' の形から1食分を作る
  function meal(who, s, o) {
    var e = { type: 'food', who: who, items: s.split(' ').filter(Boolean).map(function (x) { var a = x.split(':'); return { k: a[0], q: +a[1] }; }), rice: false, bento: false, ateW: 1, ateH: 1 };
    return Object.assign(e, o || {});
  }
  var DIN = [
    'salmon:2 spinach:1 shimeji:1 momen:0.5', 'pork_momo:250 cabbage:0.25 onion:1 egg:2', 'chicken_mune:250 broccoli:1 carrot:0.5 atsuage:1',
    'iwashi:4 komatsuna:1 natto:2', 'beef_lean:200 piman:4 potato:2 egg:2', 'saba_can:1 hakusai:0.125 kinu:1', 'pork_hire:250 komatsuna:1 renkon:1 egg:2'
  ];
  function make(scene, today) {
    var days = {}, R = { rice: true, bento: true };
    for (var i = 0; i < 8; i++) {
      var d = {}; days[F.shift(today, -i)] = d;
      d.sup = i % 4 !== 2;
      d.dinner = [meal('both', DIN[i % 7], R)];
      d.breakfast = [meal('w', i % 2 ? 'natto:1 yogurt:1 kiwi:1' : 'bread:1 milk:1 egg:1')];
      if (i % 3 === 0) d.snack = [meal('w', 'strawberry:8')];
      if (i === 2) d.lunch = [{ type: 'skip', who: 'h', items: [], rice: false, bento: false, ateW: 1, ateH: 1 }];
      if (scene === 'sick' && i < 5) {
        d.sick = true; d.sup = i > 2; d.snack = [meal('w', 'mikan:2')];
        d.dinner = [meal('both', DIN[i], { rice: true, ateW: i % 2 ? 0.1 : 0.5 })];
      }
      if (scene === 'care') {
        d.breakfast = [];
        if (i === 1) d.dinner = [meal('both', 'kinmedai:2 daikon:0.25', R)];
        if (i === 3) d.dinner = [meal('both', 'liver_chicken:200 nira:1 moyashi:1', R)];
        if (i === 4) d.dinner = [meal('both', 'mebachi:10 cucumber:1', R)];
      }
    }
    return { set: { ready: true, due: F.shift(today, 280 - 65) }, days: days, last: {} };
  }
  return { SCENES: SCENES, make: make };
})();
if (typeof module !== 'undefined') module.exports = Demo;
