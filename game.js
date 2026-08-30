(function () {
  'use strict';

  // ---------- 工具 ----------
  function $(id) { return document.getElementById(id); }
  function showScreen(id) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.remove('active');
    $(id).classList.add('active');
  }
  function portrait(id) { return 'assets/portraits/' + id + '.jpg'; }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2000);
  }

  // ---------- 音效引擎 ----------
  var audioCtx = null;
  var SOUND_ENABLED = true;
  var SOUND_VOLUME = 0.7;
  var SOUND_KEY = 'waishi_sound_cfg';

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended' && audioCtx.resume) { audioCtx.resume(); }
      return audioCtx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    return audioCtx;
  }

  function playSound(name, delay) {
    if (!SOUND_ENABLED) return;
    var ctx = ensureAudio();
    if (!ctx) return;
    var fn = SOUNDS[name];
    if (!fn) return;
    var t = ctx.currentTime + (delay || 0);
    try { fn(ctx, t, SOUND_VOLUME); } catch (e) {}
  }

  function tone(ctx, freq, t, dur, type, vol, glideTo) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (glideTo) { o.frequency.exponentialRampToValueAtTime(Math.max(1, glideTo), t + dur); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(ctx, t, dur, vol, filterFreq, filterType) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var n = ctx.createBufferSource();
    n.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = filterType || 'lowpass';
    f.frequency.value = filterFreq || 1000;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(ctx.destination);
    n.start(t); n.stop(t + dur + 0.03);
  }

  var SOUNDS = {
    click: function (c, t, v) { tone(c, 600, t, 0.05, 'square', v * 0.4); tone(c, 900, t + 0.02, 0.04, 'square', v * 0.25); },
    step: function (c, t, v) { tone(c, 320, t, 0.05, 'sine', v * 0.22); },
    select: function (c, t, v) { tone(c, 440, t, 0.07, 'triangle', v * 0.45); tone(c, 660, t + 0.06, 0.1, 'triangle', v * 0.4); },
    start: function (c, t, v) { tone(c, 392, t, 0.12, 'triangle', v * 0.45); tone(c, 523, t + 0.1, 0.12, 'triangle', v * 0.45); tone(c, 659, t + 0.2, 0.22, 'triangle', v * 0.45); },
    pickup: function (c, t, v) { tone(c, 660, t, 0.09, 'sine', v * 0.45); tone(c, 880, t + 0.08, 0.13, 'sine', v * 0.45); },
    heal: function (c, t, v) { tone(c, 523, t, 0.11, 'sine', v * 0.4); tone(c, 659, t + 0.09, 0.13, 'sine', v * 0.4); tone(c, 784, t + 0.18, 0.2, 'sine', v * 0.4); },
    exp: function (c, t, v) { tone(c, 587, t, 0.07, 'triangle', v * 0.38); tone(c, 740, t + 0.07, 0.11, 'triangle', v * 0.38); },
    dark: function (c, t, v) { tone(c, 120, t, 0.3, 'sawtooth', v * 0.35); tone(c, 92, t + 0.1, 0.4, 'sawtooth', v * 0.3); },
    bond: function (c, t, v) { tone(c, 784, t, 0.1, 'sine', v * 0.38); tone(c, 988, t + 0.09, 0.16, 'sine', v * 0.38); },
    hurt: function (c, t, v) { tone(c, 200, t, 0.16, 'square', v * 0.4); noise(c, t, 0.1, v * 0.28, 500); },
    theft: function (c, t, v) { tone(c, 700, t, 0.09, 'square', v * 0.35); tone(c, 500, t + 0.1, 0.09, 'square', v * 0.35); tone(c, 700, t + 0.2, 0.12, 'square', v * 0.35); },
    equip: function (c, t, v) { tone(c, 330, t, 0.08, 'sine', v * 0.38); tone(c, 495, t + 0.07, 0.13, 'sine', v * 0.38); },
    sleep: function (c, t, v) { tone(c, 392, t, 0.28, 'sine', v * 0.32); tone(c, 330, t + 0.24, 0.34, 'sine', v * 0.28); },
    craft: function (c, t, v) { tone(c, 330, t, 0.09, 'square', v * 0.35); tone(c, 523, t + 0.09, 0.15, 'square', v * 0.35); },
    gift: function (c, t, v) { tone(c, 698, t, 0.09, 'sine', v * 0.4); tone(c, 880, t + 0.09, 0.14, 'sine', v * 0.4); },
    phone: function (c, t, v) { tone(c, 1050, t, 0.12, 'square', v * 0.28); tone(c, 1050, t + 0.22, 0.12, 'square', v * 0.28); },
    choice: function (c, t, v) { tone(c, 494, t, 0.1, 'triangle', v * 0.42); },
    attack: function (c, t, v) { noise(c, t, 0.08, v * 0.55, 1800, 'bandpass'); tone(c, 150, t, 0.12, 'triangle', v * 0.45); },
    skill: function (c, t, v) { tone(c, 300, t, 0.24, 'sawtooth', v * 0.32, 900); noise(c, t, 0.14, v * 0.28, 1200, 'highpass'); },
    hit: function (c, t, v) { noise(c, t, 0.1, v * 0.5, 700); tone(c, 110, t, 0.14, 'square', v * 0.38); },
    battleStart: function (c, t, v) { tone(c, 196, t, 0.13, 'sawtooth', v * 0.35); tone(c, 262, t + 0.12, 0.13, 'sawtooth', v * 0.35); tone(c, 392, t + 0.24, 0.22, 'sawtooth', v * 0.4); },
    victory: function (c, t, v) { var n = [523, 659, 784, 1047]; for (var i = 0; i < n.length; i++) tone(c, n[i], t + i * 0.1, 0.2, 'triangle', v * 0.45); },
    defeat: function (c, t, v) { var n = [400, 330, 262, 196]; for (var i = 0; i < n.length; i++) tone(c, n[i], t + i * 0.16, 0.28, 'sawtooth', v * 0.32); },
    scare: function (c, t, v) { tone(c, 900, t, 0.5, 'sawtooth', v * 0.45, 180); noise(c, t, 0.35, v * 0.35, 2500, 'highpass'); },
    assist: function (c, t, v) { tone(c, 523, t, 0.1, 'triangle', v * 0.45); tone(c, 784, t + 0.08, 0.16, 'triangle', v * 0.45); },
    unlock: function (c, t, v) { var n = [440, 554, 659]; for (var i = 0; i < n.length; i++) tone(c, n[i], t + i * 0.08, 0.14, 'triangle', v * 0.42); },
    fail: function (c, t, v) { tone(c, 240, t, 0.18, 'square', v * 0.4); tone(c, 190, t + 0.12, 0.22, 'square', v * 0.35); },
    levelUp: function (c, t, v) { var n = [523, 659, 784, 1047, 1319]; for (var i = 0; i < n.length; i++) tone(c, n[i], t + i * 0.08, 0.18, 'triangle', v * 0.45); }
  };

  function loadSoundPrefs() {
    try {
      var raw = localStorage.getItem(SOUND_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o.muted !== undefined) SOUND_ENABLED = !o.muted;
        if (o.volume !== undefined) SOUND_VOLUME = Math.max(0, Math.min(1, o.volume));
      }
    } catch (e) {}
  }
  function persistSoundPrefs() {
    try { localStorage.setItem(SOUND_KEY, JSON.stringify({ muted: !SOUND_ENABLED, volume: SOUND_VOLUME })); } catch (e) {}
  }
  function setSoundVolume(v) {
    SOUND_VOLUME = Math.max(0, Math.min(1, v));
    if (SOUND_VOLUME > 0 && !SOUND_ENABLED) { SOUND_ENABLED = true; }
    persistSoundPrefs();
    syncSoundUI();
    syncBgmVolume();
  }
  function toggleMute() {
    SOUND_ENABLED = !SOUND_ENABLED;
    persistSoundPrefs();
    syncSoundUI();
    syncBgmVolume();
    if (SOUND_ENABLED) playSound('click');
  }
  function syncSoundUI() {
    var m = $('btn-mute'); if (m) m.textContent = SOUND_ENABLED ? '音效：开' : '音效：关';
    var s = $('volume-slider'); if (s) s.value = SOUND_VOLUME;
  }

  // ---------- BGM 引擎（Web Audio 合成循环背景音乐）----------
  var NOTE_FREQ = {};
  (function () {
    var names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    for (var oct = 1; oct <= 7; oct++) {
      for (var i = 0; i < 12; i++) {
        var midi = (oct + 1) * 12 + i;
        NOTE_FREQ[names[i] + oct] = 440 * Math.pow(2, (midi - 69) / 12);
      }
    }
  })();

  var BGM_VOL = 0.5;   // BGM 相对音量系数
  var BGM_TRACKS = {
    title: { bpm: 66, wave: 'triangle', vol: 0.9,
      bass: ['A2', 'A2', 'F2', 'F2', 'C3', 'C3', 'G2', 'G2'],
      seq: ['E4', null, 'A4', null, 'C5', null, 'B4', null, 'E4', null, 'A4', null, 'G4', null, 'E5', null] },
    explore: { bpm: 84, wave: 'sine', vol: 0.7,
      bass: ['A2', null, null, null, 'F2', null, null, null, 'C3', null, null, null, 'G2', null, null, null],
      seq: ['A4', 'C5', 'E5', 'C5', 'A4', 'C5', 'E5', 'A5', 'G4', 'B4', 'D5', 'B4', 'E4', 'G4', 'B4', 'E5'] },
    battle: { bpm: 138, wave: 'sawtooth', vol: 0.42,
      bass: ['A2', 'A2', 'A2', 'A2', 'F2', 'F2', 'G2', 'G2'],
      seq: ['A4', 'A4', 'C5', 'A4', 'E5', 'E5', 'D5', 'C5', 'A4', 'A4', 'C5', 'A4', 'G4', 'G4', 'E5', 'D5'] },
    dark: { bpm: 60, wave: 'sine', vol: 0.85,
      bass: ['A2', null, 'A2', null, 'D#3', null, 'D#3', null],
      seq: ['A3', null, 'D#4', null, 'A3', null, 'D#4', 'C#4'] },
    ending: { bpm: 60, wave: 'triangle', vol: 0.8,
      bass: ['A2', 'F2', 'C3', 'E2'],
      seq: ['A4', null, 'G4', null, 'F4', null, 'E4', null] }
  };

  var bgmGain = null;
  var bgmId = null;
  var bgmTimer = null;
  var bgmStep = 0;
  var bgmStepDur = 0.25;

  function ensureBgmGain() {
    if (bgmGain) return bgmGain;
    var ctx = ensureAudio();
    if (!ctx) return null;
    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0;
    bgmGain.connect(ctx.destination);
    return bgmGain;
  }

  function bgmTone(freq, t, dur, type, vol) {
    if (!audioCtx || !bgmGain) return;
    var o = audioCtx.createOscillator();
    var g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bgmGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function targetBgmVolume() {
    return SOUND_ENABLED ? BGM_VOL * SOUND_VOLUME : 0;
  }

  function playBgm(id) {
    var ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    if (!ensureBgmGain()) return;
    var track = BGM_TRACKS[id];
    if (!track) return;
    if (bgmId === id && bgmTimer) return;
    stopBgmScheduler();
    bgmId = id;
    bgmStep = 0;
    bgmStepDur = 60 / track.bpm / 2;
    var now = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
    bgmGain.gain.linearRampToValueAtTime(targetBgmVolume(), now + 1.2);
    bgmTimer = setInterval(bgmTick, Math.max(120, bgmStepDur * 1000));
  }

  function bgmTick() {
    if (!audioCtx || !bgmId) return;
    var track = BGM_TRACKS[bgmId];
    if (!track) return;
    var seq = track.seq, bass = track.bass;
    var len = Math.max(seq.length, bass.length);
    var step = bgmStep % len;
    var t = audioCtx.currentTime + 0.03;
    var dur = bgmStepDur * 1.6;
    var n = seq[step];
    if (n) bgmTone(NOTE_FREQ[n], t, dur, track.wave, track.vol);
    var b = bass[step];
    if (b) bgmTone(NOTE_FREQ[b], t, bgmStepDur * 3.6, 'sine', track.vol * 0.55);
    bgmStep++;
  }

  function stopBgmScheduler() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  function stopBgm(fade) {
    stopBgmScheduler();
    bgmId = null;
    bgmStep = 0;
    if (bgmGain && audioCtx) {
      var now = audioCtx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
      bgmGain.gain.linearRampToValueAtTime(0, now + (fade || 0.6));
    }
  }

  function syncBgmVolume() {
    if (bgmGain && audioCtx) {
      var now = audioCtx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
      bgmGain.gain.linearRampToValueAtTime(targetBgmVolume(), now + 0.25);
    }
  }

  // ---------- 数据：角色 ----------
  var ATTRS = ['攻击', '防御', '速度', '异能', '洞察', '社交'];
  var ATTR_MAX = 8;

  function renderRadar(stats) {
    var n = ATTRS.length;
    var size = 260, cx = size / 2, cy = size / 2, R = 72, labelR = 110;
    var step = (Math.PI * 2) / n, base = -Math.PI / 2;
    function pt(i, r) {
      var a = base + i * step;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    }
    function ring(rr) {
      var p = [];
      for (var i = 0; i < n; i++) { var q = pt(i, rr); p.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); }
      return p.join(' ');
    }
    var grid = '';
    for (var k = 1; k <= 4; k++) grid += '<polygon points="' + ring(R * k / 4) + '" class="radar-grid"/>';
    var axes = '';
    for (var j = 0; j < n; j++) { var e = pt(j, R); axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" class="radar-axis"/>'; }
    var vp = [];
    for (var m = 0; m < n; m++) { var v = Math.min(ATTR_MAX, Math.max(0, stats[m])); var q = pt(m, R * v / ATTR_MAX); vp.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); }
    var area = '<polygon points="' + vp.join(' ') + '" class="radar-area"/>';
    var dots = '';
    for (var d = 0; d < n; d++) { var vd = Math.min(ATTR_MAX, Math.max(0, stats[d])); var qd = pt(d, R * vd / ATTR_MAX); dots += '<circle cx="' + qd[0].toFixed(1) + '" cy="' + qd[1].toFixed(1) + '" r="3" class="radar-dot"/>'; }
    var labels = '';
    for (var t = 0; t < n; t++) {
      var lp = pt(t, labelR);
      var a = base + t * step, sin = Math.sin(a), cos = Math.cos(a);
      var anchor = Math.abs(sin) > 0.7 ? 'middle' : (cos > 0 ? 'start' : 'end');
      var dy = Math.abs(sin) > 0.7 ? (sin > 0 ? '1.1em' : '-0.2em') : '0.35em';
      labels += '<text x="' + lp[0].toFixed(1) + '" y="' + lp[1].toFixed(1) + '" class="radar-label" text-anchor="' + anchor + '" dy="' + dy + '">' + ATTRS[t] + '</text>';
    }
    return '<svg class="radar" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="属性维度图">' +
      grid + axes + area + dots + labels + '</svg>';
  }

  var CHARACTERS = [
    {
      id: 'lihaoyu', name: '李浩宇', tag: '体育部前部长 · 吟游诗人', portrait: portrait('lihaoyu'),
      stats: [5, 4, 5, 6, 6, 7], skill: { name: '战歌·昂扬', kind: 'buff', val: 6 },
      opening: [
        '试炼？我们体育部的字典里，没有「认命」这两个字。',
        '大家叫我牛大，不是因为我最能打，是因为我嗓门大、朋友多。',
        '既然没得选，那就边唱边打，把人都带出去。'
      ],
      dilemma: {
        Q: '李瑞丹——你的恋人——的声音在脑中响起：「浩宇，我们不是说好要一起走到最后吗？这一次，也听我的，好吗？」',
        A: { label: '任由她操控', dark: 30 },
        B: { label: '守住自我', dark: 0, resist: true }
      },
      goodEnding: { title: '不败的战歌', text: '你以战歌唤醒同伴，无人死于无意义的厮杀，试炼在你的歌声里被唱破。' },
      badEnding: { title: '孤独的王座', text: '你杀光所有人，站在空荡的操场。吉他的弦，早已断了。' }
    },
    {
      id: 'liruidan', name: '李瑞丹', tag: '可心灵操控 · 李浩宇的恋人', portrait: portrait('liruidan'),
      stats: [3, 3, 4, 7, 7, 5], skill: { name: '心灵篡夺', kind: 'stun' },
      opening: [
        '人心于我，不过是一根可以拨动的琴弦。',
        '浩宇——我的恋人——总以为是他自己在做决定。',
        '但这一次，我想试试不操控，会不会有不同的答案。'
      ],
      dilemma: {
        Q: '面对挡路的同伴，你要如何过去？',
        A: { label: '操控他们互相残杀，为自己让路', dark: 25 },
        B: { label: '不再操控，赌一次人心', dark: 0, resist: true }
      },
      goodEnding: { title: '无弦之音', text: '第一次没有操控任何人，反而赢得真正的同盟，全员获救。' },
      badEnding: { title: '提线木偶的终点', text: '你操控所有人自相残杀到最后，独自立于中央，却发现自己也早被谁提在手里。' }
    },
    {
      id: 'qiuguozhu', name: '邱国柱', tag: '学生会副主席 · 无能力', portrait: portrait('qiuguozhu'),
      stats: [3, 3, 4, 1, 7, 8], skill: { name: '权谋·反杀', kind: 'flat', val: 20 },
      opening: [
        '我没有异能。在这个满是怪物的试炼里，我只是一介凡人。',
        '但规则本身，就是最锋利的武器。动脑子，比动拳头更省力。',
        '我会用权谋，给这场闹剧写个体面的收场。'
      ],
      dilemma: {
        Q: '为了活下去，是否牺牲一个无辜同学去探路？',
        A: { label: '牺牲他，换情报', dark: 30 },
        B: { label: '一起想办法，谁都不丢', dark: 0, resist: true }
      },
      goodEnding: { title: '凡人的规则', text: '你以凡人之身改写了试炼的规则，保全了所有人。' },
      badEnding: { title: '权谋者的孤独', text: '你靠算计坑害同伴活到最后，也再无人可信。' }
    },
    {
      id: 'liuhanting', name: '刘瀚艇', tag: '神（231 宿舍）', portrait: portrait('liuhanting'),
      stats: [8, 7, 6, 8, 7, 5], skill: { name: '神罚', kind: 'flat', val: 45 },
      opening: [
        '他们都叫我「神」。可神，也有解不开的命题。',
        '这场试炼最初的命题只有一个——在绝境里，人究竟会变成什么。',
        '我很想知道答案。包括我自己的。'
      ],
      dilemma: {
        Q: '你拥有碾压一切的力量，面对这场厮杀——',
        A: { label: '神罚清场，无人能挡', dark: 40 },
        B: { label: '只作旁观，把选择还给凡人', dark: 0, resist: true }
      },
      goodEnding: { title: '神的考题', text: '你甘愿不作神，把真相交还众人，试炼因「神的不干预」而终结。' },
      badEnding: { title: '神之裁决', text: '你以神罚清场，世界安静了，也只剩你一人——永恒的孤独。' }
    },
    {
      id: 'jiangyudong', name: '蒋驭东', tag: '涅槃重生归来（433）', portrait: portrait('jiangyudong'),
      stats: [6, 7, 4, 7, 5, 5], skill: { name: '涅槃', kind: 'heal', val: 60 },
      opening: [
        '我已经死过一次了。在 433 的床上痛到极点，然后……回来了。',
        '有人说这是恩赐，我只觉得是一场没有尽头的惩罚。',
        '如果这次真的能死透，也许反而是解脱。'
      ],
      dilemma: {
        Q: '生死关头，这一次的你——',
        A: { label: '一次次复活反杀，冷眼相待', dark: 25 },
        B: { label: '用仅有的这次涅槃，保护别人', dark: 0, resist: true }
      },
      goodEnding: { title: '真正的长眠', text: '你把唯一一次的涅槃用来保护同伴，终于可以安然「死一次」。' },
      badEnding: { title: '不朽者的轮回', text: '你反复复活、反复厮杀，坠入永无止境的轮回，精神先于肉体死去。' }
    },
    {
      id: 'sujiawei', name: '苏嘉伟', tag: '富商 · 郑渼馨的恋人', portrait: portrait('sujiawei'),
      stats: [4, 4, 3, 5, 6, 6], skill: { name: '钞能力·雇凶', kind: 'flat', val: 26 },
      opening: [
        '钱能买到的东西，我从不缺。可惜命不在商品清单里。',
        '雇打手、买情报、砸资源——试炼？不过是一场烧钱的游戏。',
        '但我也想知道，钱到底能不能买到「信任」。'
      ],
      dilemma: {
        Q: '手握重金的你，选择哪条路？',
        A: { label: '重金雇凶，替你解决对手', dark: 25 },
        B: { label: '花钱救人、买和解', dark: 0, resist: true }
      },
      goodEnding: { title: '最贵的一单', text: '你花光身家买来的是同伴的命与信任，倾家荡产却赢回了人。' },
      badEnding: { title: '钞能力的尽头', text: '你用钱堆出了唯一幸存的位置，才发现最后的代价是所有人的命。' }
    },
    {
      id: 'zhengmeixin', name: '郑渼馨', tag: '女强人 · 苏嘉伟的恋人', portrait: portrait('zhengmeixin'),
      stats: [6, 5, 5, 7, 8, 7], skill: { name: '果决·破局', kind: 'strike', val: 1.9 },
      opening: [
        '商场如战场。我郑渼馨走到今天，靠的从不是眼泪，是拿得出手的成绩。',
        '苏嘉伟总说，钱能解决一切。我就偏要证明，有些事得靠本事和手腕。',
        '这场试炼很公平——不看出身，只看你够不够强。而我，从来不做输家。'
      ],
      dilemma: {
        Q: '苏嘉伟把一叠钱推到你面前：「别硬撑了，我养你，也护你，不好吗？」你知道他心疼你，可这偏偏戳中了你最不能输的地方。',
        A: { label: '退到他身后，接受庇护', dark: 25 },
        B: { label: '并肩而非依附，各自独当一面', dark: 0, resist: true }
      },
      goodEnding: { title: '并肩的王牌', text: '你没躲在他身后，也没要他躲在你身后。你们各扛半边天，把同伴都护了出去。' },
      badEnding: { title: '孤高的代价', text: '你为证明自己强到不需要任何人，亲手推开了唯一想拉你一把的人，赢到最后，身边却空无一人。' }
    },
    {
      id: 'wujiayi', name: '吴佳怡', tag: '现任体育部部长 · 力大无穷', portrait: portrait('wujiayi'),
      stats: [7, 6, 5, 3, 4, 5], skill: { name: '力大无穷·碎地', kind: 'strike', val: 2.0 },
      opening: [
        '我们体育部，靠的是拳头，不是嘴皮子。',
        '一拳打不死的问题，就两拳。部长的脸面不能砸在我手里。',
        '但……如果对手是我自己的部员呢？'
      ],
      dilemma: {
        Q: '面对可能挡路的昔日部员——',
        A: { label: '用绝对力量碾压一切挡路者', dark: 25 },
        B: { label: '先护住并肩的部员', dark: 0, resist: true }
      },
      goodEnding: { title: '部长的拳头', text: '你的拳头没有挥向同伴，反而成了守护大家的墙。' },
      badEnding: { title: '力竭的孤王', text: '你把所有人都打倒了，最后连自己，也站不起来了。' }
    },
    {
      id: 'mashuang', name: '马爽', tag: '恋爱脑', portrait: portrait('mashuang'),
      stats: [6, 4, 6, 4, 3, 4], skill: { name: '恋爱脑·暴走', kind: 'strike', val: 2.4, selfDmg: 8 },
      opening: [
        '他（她）在看着我吗？一定在看着我吧！',
        '为了喜欢的人，我什么都做得出来——哪怕是做错的事。',
        '可是，喜欢一个人，真的值得让我变成怪物吗？'
      ],
      dilemma: {
        Q: '为了心上人，你愿意做到哪一步？',
        A: { label: '不择手段，清除情敌与阻碍', dark: 35 },
        B: { label: '克制执念，学会放手', dark: 0, resist: true }
      },
      goodEnding: { title: '学会放手', text: '你第一次不是为谁而战，而是为自己。执念化作了清醒。' },
      badEnding: { title: '执念的囚笼', text: '你用疯狂的爱清空了一切，最后连那个「心上人」，也被你亲手吓走。' }
    },
    {
      id: 'zhouzijian', name: '周子健', tag: '现任体育部部长', portrait: portrait('zhouzijian'),
      stats: [7, 6, 4, 3, 4, 5], skill: { name: '力大无穷·压制', kind: 'strike', val: 1.6, debuff: 4 },
      opening: [
        '部长不是官，是扛事的。下面的人能倒，我不能。',
        '我的拳头能打死一头猪，但扛不起兄弟的命。',
        '不管这试炼是什么，我先把人带齐了再说。'
      ],
      dilemma: {
        Q: '队伍遇险时，你如何带队？',
        A: { label: '带头冲锋、以力破局', dark: 20 },
        B: { label: '殿后护人、稳扎稳打', dark: 0, resist: true }
      },
      goodEnding: { title: '扛事的人', text: '你殿后扛下了一切，把部员们都安全带了出去。' },
      badEnding: { title: '冲阵', text: '你一路冲锋陷阵，回头时，身后已经没有一个人跟得上你。' }
    },
    {
      id: 'lichangxing', name: '李昌兴', tag: '现任体育部部长', portrait: portrait('lichangxing'),
      stats: [7, 5, 5, 3, 4, 5], skill: { name: '力大无穷·冲撞', kind: 'strike', val: 1.8 },
      opening: [
        '我没什么大道理，就一条——兄弟不能白死。',
        '谁敢动我的人，我李昌兴第一个不答应。',
        '可这破试炼，非要让我把兄弟当敌人，这算什么？'
      ],
      dilemma: {
        Q: '面对可能的威胁，你的原则是？',
        A: { label: '为自保，对威胁者下死手', dark: 25 },
        B: { label: '即便误解，也先给彼此留一步', dark: 0, resist: true }
      },
      goodEnding: { title: '兄弟', text: '你留的那一步，换来的是并肩作战到最后的人。' },
      badEnding: { title: '孤狼', text: '你把所有人都当成了威胁，最后真的成了孤家寡人。' }
    },
    {
      id: 'gaoyuhe', name: '高雨禾', tag: '酒量最小 · 最爱喝酒 · 对别人好', portrait: portrait('gaoyuhe'),
      stats: [3, 4, 4, 5, 5, 8], skill: { name: '一饮而尽', kind: 'heal', val: 55 },
      opening: [
        '我酒量最差，却最贪杯……因为醉了，才能忘记害怕。',
        '从小别人对我好一点，我就想十倍还回去。',
        '如果喝下这口酒能换大家平安，该多好。'
      ],
      dilemma: {
        Q: '面对不断对你索取的人，这一次——',
        A: { label: '借酒麻醉、继续对谁都好', dark: 20 },
        B: { label: '拒绝做个老好人，先保护好自己', dark: 0, resist: true }
      },
      goodEnding: { title: '清醒的温柔', text: '你终于懂得先爱自己，也用这份清醒救了更多人。' },
      badEnding: { title: '酒醒之后', text: '最温柔的人被逼到黑化。治愈的手，最终掐住了别人的喉咙。' }
    },
    {
      id: 'zhaomanshi', name: '赵曼诗', tag: '特殊能力 · 预知', portrait: portrait('zhaomanshi'),
      stats: [5, 4, 6, 7, 6, 5], skill: { name: '预知·闪避', kind: 'dodge' },
      opening: [
        '我看见了。每一个选择之后的结局，血淋淋地摊在眼前。',
        '预知不是祝福，是诅咒——你明知一切，却常常无力改变。',
        '但至少，我要试着改一次。'
      ],
      dilemma: {
        Q: '你预见了「未来的背叛」，此刻——',
        A: { label: '提前铲除那个会背叛的人', dark: 30 },
        B: { label: '相信人心可以改变预言', dark: 0, resist: true }
      },
      goodEnding: { title: '改写的结局', text: '你赌了一次「预言可被改写」，也真的改写了所有人的命运。' },
      badEnding: { title: '自证预言', text: '你为规避预言而行动，却亲手促成了那个最坏的未来。' }
    },
    {
      id: 'liuyijing', name: '刘伊静', tag: '特殊能力 · 幻象', portrait: portrait('liuyijing'),
      stats: [4, 5, 5, 7, 7, 5], skill: { name: '幻象·分身', kind: 'debuff', val: 5 },
      opening: [
        '真与假之间，只隔一层薄薄的幻象。',
        '人们宁愿相信温柔的假象，也不愿面对残忍的真相。',
        '而我，是最擅长骗人的人。'
      ],
      dilemma: {
        Q: '关键时刻，你选择——',
        A: { label: '用幻象欺骗、操纵众人', dark: 25 },
        B: { label: '说一次真话', dark: 0, resist: true }
      },
      goodEnding: { title: '真实之镜', text: '你唯一一次说真话，戳破了幻象，也唤醒了所有人。' },
      badEnding: { title: '谎言的国度', text: '你活在自导自演的假象里，到最后，连自己都分不清真假。' }
    },
    {
      id: 'yanbaihui', name: '闫百慧', tag: '会隐身术', portrait: portrait('yanbaihui'),
      stats: [6, 3, 7, 6, 6, 4], skill: { name: '潜行背刺', kind: 'strike', val: 2.5, ignoreDef: true },
      opening: [
        '藏在暗处，才最安全。我一直是这么活过来的。',
        '没人看得见我，也就没人能伤害我。',
        '可这场试炼，是不是也在考验我敢不敢走到光里？'
      ],
      dilemma: {
        Q: '面对正面而来的对峙——',
        A: { label: '永远隐身偷袭、绝不正面相对', dark: 20 },
        B: { label: '现身一次，正面对峙', dark: 0, resist: true }
      },
      goodEnding: { title: '走到光里', text: '你第一次正面迎敌，也第一次被同伴看见、被同伴托付。' },
      badEnding: { title: '影子', text: '你从头到尾活在阴影里，成了学院里一个永不被记得的名字。' }
    },
    {
      id: 'baoshixu', name: '鲍施序', tag: '无畏契约高手 · 精通枪械', portrait: portrait('baoshixu'),
      stats: [7, 4, 7, 2, 5, 5], skill: { name: '精准点杀', kind: 'flat', val: 28, ignoreDef: true },
      opening: [
        '一枪一个，是我玩 FPS 的原则。',
        '在游戏里，输了大不了重开一局，可这里没有重来键。',
        '我不想把鼠标，变成握在人命上的扳机。'
      ],
      dilemma: {
        Q: '面对下一个挡路者——',
        A: { label: '用枪弹扫清一切阻碍', dark: 25 },
        B: { label: '放下枪，试着用对决以外的方式解决', dark: 0, resist: true }
      },
      goodEnding: { title: '停火', text: '你放下了枪，也换来了一场不需要流血的胜利。' },
      badEnding: { title: '最后一人', text: '你的弹匣空了，四周也空了，只剩你和一张不再跳动的计分板。' }
    },
    {
      id: 'liwenbo', name: '李文博', tag: '在校大四学生 · 实习老师', portrait: portrait('liwenbo'),
      stats: [3, 3, 4, 5, 8, 8], skill: { name: '循循善诱', kind: 'buff', val: 6 },
      opening: [
        '站在讲台上，我是实习老师；走出教室，我也还只是个大四学生。',
        '老师的天职，是引导学生自己找到答案，而不是替他们走完每一步。',
        '这场试炼，也许就是一道需要所有人一起，才解得开的难题。'
      ],
      dilemma: {
        Q: '角落里，两个学生为瓜分物资起了争执，眼看就要动手。你身为实习老师，会怎么做？',
        A: { label: '以师长身份厉声喝止，强行分开', dark: 20 },
        B: { label: '耐心倾听双方，先化解心结', dark: 0, resist: true }
      },
      goodEnding: { title: '良师益友', text: '你没有用「老师」的权威压服谁，而是用倾听和信任，把所有人都安全带出了试炼。' },
      badEnding: { title: '无力的旁观者', text: '你总想调和一切，却在最该出手的关头犹豫，错过了施救的时机，最后只剩自己走出校门。' }
    }
  ];

  function charById(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return null;
  }

  // 开篇预设羁绊：情侣之间初始即有羁绊值
  var BOND_PRESETS = {
    lihaoyu: { liruidan: 3 },
    liruidan: { lihaoyu: 3 },
    sujiawei: { zhengmeixin: 3 },
    zhengmeixin: { sujiawei: 3 }
  };

  // ---------- 数据：通讯录 · 应急服务 ----------
  var SERVICES = {
    doctor: { id: 'doctor', name: '沈医生', title: '急诊科 · 创伤急救', portrait: portrait('doctor'),
      helpDesc: '通话后为你现场急救，恢复 40 点 HP；平时也能远程指导你避开受伤。', help: 'heal', val: 40 },
    officer: { id: 'officer', name: '陈警官', title: '派出所 · 治安巡防', portrait: portrait('officer'),
      helpDesc: '通话获取寻人协查情报（经验 +15）；平时为你防住小偷。', help: 'intel', val: 15 },
    fire: { id: 'fire', name: '赵消防', title: '消防站 · 火情处置', portrait: portrait('fire'),
      helpDesc: '通话进行防火检查（经验 +15）；平时为你扑灭突发的失火。', help: 'intel', val: 15 }
  };

  // ---------- 数据：物品 / 合成 / 地点 ----------
  var ITEMS = {
    zhitongyao: { name: '止痛药', type: 'heal', val: 30, img: 'assets/items/zhitongyao.jpg', desc: '恢复 30 HP' },
    bengdai: { name: '绷带', type: 'mat', img: 'assets/items/bengdai.jpg', desc: '合成材料' },
    liejiu: { name: '烈酒', type: 'mat', img: 'assets/items/liejiu.jpg', desc: '合成材料（仅一份，二选一）' },
    dahuoji: { name: '打火机', type: 'mat', img: 'assets/items/dahuoji.jpg', desc: '合成材料' },
    gushu: { name: '古书', type: 'key', img: 'assets/items/gushu.jpg', desc: '真相碎片，可影响好结局' },
    saige_frag: { name: '镜影残卷', type: 'key', img: 'assets/tools/tongjing.jpg', desc: '真相碎片（赛格）：商场是另一面鱼化湖' },
    bell_frag: { name: '谯楼古钱', type: 'key', img: 'assets/tools/tongqian.jpg', desc: '真相碎片（钟楼）：子夜鸣钟，是为招魂' },
    drum_frag: { name: '鼓心血书', type: 'key', img: 'assets/tools/zhusha.jpg', desc: '真相碎片（鼓楼）：心死，则鼓自鸣' },
    folk_frag: { name: '冥婚红笺', type: 'key', img: 'assets/tools/fuzhi.jpg', desc: '真相碎片（纸扎铺）：十七人被摆进喜堂当活供' },
    final_truth: { name: '最终真相', type: 'key', img: 'assets/items/gushu.jpg', desc: '四块碎片拼合而成的真相，试炼真正的答案' },
    zhiliao: { name: '治疗药剂', type: 'heal', val: 60, img: 'assets/items/zhiliao.jpg', desc: '恢复 60 HP' },
    ranshao: { name: '燃烧瓶', type: 'damage', val: 40, img: 'assets/items/ranshao.jpg', desc: '战斗中造成 40 点伤害' },
    jingxinfu: { name: '静心符', type: 'calm', val: 15, img: 'assets/items/jingxinfu.png', desc: '平复心神，黑化值 -15' },
    ningshenxiang: { name: '凝神香', type: 'calm', val: 30, img: 'assets/items/ningshenxiang.png', desc: '安神定魂，黑化值 -30' },
    huxinyu: { name: '护心玉', type: 'calm', val: 50, img: 'assets/items/huxinyu.png', desc: '温润镇邪，黑化值 -50' }
  };

  var RECIPES = [
    { out: 'zhiliao', need: ['bengdai', 'liejiu'] },
    { out: 'ranshao', need: ['dahuoji', 'liejiu'] }
  ];

  var SHOP_ITEMS = [
    { item: 'zhitongyao', price: 15 },
    { item: 'bengdai', price: 10 },
    { item: 'dahuoji', price: 10 },
    { item: 'zhiliao', price: 40 },
    { item: 'ranshao', price: 45 },
    { item: 'jingxinfu', price: 30 },
    { item: 'ningshenxiang', price: 60 },
    { item: 'huxinyu', price: 100 }
  ];

  // ---------- 数据：隐藏技能 / 装备 / 野怪 ----------
  var ACQUIRE_SKILLS = {
    saige: { name: '镜中煞', kind: 'flat', val: 32, img: 'assets/skills/mirror-bane.jpg', desc: '以镜面残像乱神，直接造成 32 点伤害（无视防御）' },
    belltower: { name: '子夜招魂', kind: 'stun', img: 'assets/skills/bell-soul.jpg', desc: '以子夜钟声震慑敌人，使其下一回合无法行动' },
    drumtower: { name: '催心鼓', kind: 'debuff', val: 5, img: 'assets/skills/drum-heart.jpg', desc: '敲响心鼓，使敌方攻击 -5（持续整场）' }
  };

  var EQUIPMENT = {
    w_dagger: { id: 'w_dagger', name: '淬毒匕首', slot: 'weapon', atk: 6, def: 0, img: 'assets/equip/dagger.jpg', desc: '攻击 +6' },
    w_crowbar: { id: 'w_crowbar', name: '消防撬棍', slot: 'weapon', atk: 5, def: 0, img: 'assets/equip/crowbar.jpg', desc: '攻击 +5' },
    w_bat: { id: 'w_bat', name: '棒球棍', slot: 'weapon', atk: 4, def: 0, img: 'assets/equip/bat.jpg', desc: '攻击 +4' },
    a_leather: { id: 'a_leather', name: '皮夹克', slot: 'armor', atk: 0, def: 4, img: 'assets/equip/leather.jpg', desc: '防御 +4' },
    a_jacket: { id: 'a_jacket', name: '防火服', slot: 'armor', atk: 0, def: 5, img: 'assets/equip/firejacket.jpg', desc: '防御 +5' },
    a_mirror: { id: 'a_mirror', name: '护心镜', slot: 'armor', atk: 0, def: 3, img: 'assets/equip/mirror.jpg', desc: '防御 +3' }
  };
  var EQUIP_WEAPONS = ['w_dagger', 'w_crowbar', 'w_bat'];
  var EQUIP_ARMORS = ['a_leather', 'a_jacket', 'a_mirror'];

  var ASSIST_THRESHOLD = 50;                 // 好感度达到该值，同伴可协助作战
  var GIFT_VALUES = { heal: 12, mat: 8, damage: 15, calm: 10, key: 0 };

  var WILD_MOBS = ['critter', 'imp'];
  var WILD_LOCS = { playground: 1, gym: 1, folk: 1, lake: 1, saige: 1, belltower: 1, drumtower: 1 };

  // ---------- 真相碎片：散落在赛格 / 钟楼 / 鼓楼 / 纸扎铺，集齐合成最终真相 ----------
  var TRUTH_FRAGMENTS = {
    saige: { item: 'saige_frag', name: '镜影残卷',
      text: '你忽然意识到，中庭捡到的那半张残卷，正是真相的一块碎片——商场是另一面鱼化湖，把人的执念映成走不出的镜像。你把它贴身收好。' },
    belltower: { item: 'bell_frag', name: '谯楼古钱',
      text: '你摩挲着那枚刻纹古钱，它与古书扉页同源，正是真相的一块碎片——子夜鸣钟，是为招魂。你把它贴身收好。' },
    drumtower: { item: 'drum_frag', name: '鼓心血书',
      text: '你读着那片暗红的血书——鼓者，心之鸣也；心死，则鼓自鸣。这，正是真相的一块碎片。你把它贴身收好。' },
    folk: { item: 'folk_frag', name: '冥婚红笺',
      text: '你攥着那张烧焦的红笺——「把十七个人摆进喜堂当活供」。这，正是真相的一块碎片。你把它贴身收好。' }
  };
  var TRUTH_FRAG_IDS = ['saige_frag', 'bell_frag', 'drum_frag', 'folk_frag'];
  function fragmentCount() {
    var n = 0;
    for (var i = 0; i < TRUTH_FRAG_IDS.length; i++) if (state.fragments && state.fragments[TRUTH_FRAG_IDS[i]]) n++;
    return n;
  }
  function truthFragmentSteps(locId) {
    var f = TRUTH_FRAGMENTS[locId];
    return [
      S('旁白', null, f.text),
      pickupItem(f.item, 1, '获得「' + f.name + '」×1（真相碎片）'),
      { type: 'truth', loc: locId, item: f.item }
    ];
  }

  function charByName(name) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].name === name) return CHARACTERS[i];
    return null;
  }

  function effectiveAtk() {
    var e = state.equip && state.equip.weapon ? EQUIPMENT[state.equip.weapon] : null;
    return state.atk + (e ? e.atk : 0);
  }
  function effectiveDef() {
    var e = state.equip && state.equip.armor ? EQUIPMENT[state.equip.armor] : null;
    return state.def + (e ? e.def : 0);
  }
  // 计算包含装备加成的六维属性（供雷达图实时反映装备变化）
  function effectiveStats() {
    var c = state.char;
    if (!c) return [0, 0, 0, 0, 0, 0];
    var stats = c.stats.slice();
    var w = state.equip && state.equip.weapon ? EQUIPMENT[state.equip.weapon] : null;
    var a = state.equip && state.equip.armor ? EQUIPMENT[state.equip.armor] : null;
    // 战斗面板加成换算为六维维度增量（约 1/3，至少 +1，让雷达图变化细腻且有区分度）
    if (w && w.atk) stats[0] += Math.max(1, Math.round(w.atk / 3));
    if (a && a.def) stats[1] += Math.max(1, Math.round(a.def / 3));
    for (var i = 0; i < stats.length; i++) stats[i] = Math.min(ATTR_MAX, Math.max(0, stats[i]));
    return stats;
  }
  function weaponBonus() {
    var e = state.equip && state.equip.weapon ? EQUIPMENT[state.equip.weapon] : null;
    return e ? e.atk : 0;
  }
  function armorBonus() {
    var e = state.equip && state.equip.armor ? EQUIPMENT[state.equip.armor] : null;
    return e ? e.def : 0;
  }

  function learnSkill(key) {
    var s = ACQUIRE_SKILLS[key];
    if (!s) return;
    var sk = { name: s.name, kind: s.kind, val: s.val, img: s.img, desc: s.desc };
    if (!state.skill2) {
      state.skill2 = sk;
      toast('习得新技能「' + s.name + '」！已装备到第二技能槽。');
    } else {
      state.skillPool.push(sk);
      toast('习得新技能「' + s.name + '」，已放入备用技能库（可在角色档案中替换）。');
    }
  }

  function addEquip(id) {
    var e = EQUIPMENT[id];
    if (!e || state.equipOwned[id]) return;
    state.equipOwned[id] = true;
    if (!state.equip[e.slot]) { state.equip[e.slot] = id; toast('获得并自动装备「' + e.name + '」！'); }
    else { toast('获得「' + e.name + '」，已收入装备库（可在角色档案中替换）。'); }
  }

  function randomEquipDrop() {
    if (Math.random() > 0.5) return;
    var pool = Math.random() < 0.5 ? EQUIP_WEAPONS : EQUIP_ARMORS;
    addEquip(pool[Math.floor(Math.random() * pool.length)]);
  }

  function forceEquipDrop() {
    var all = EQUIP_WEAPONS.concat(EQUIP_ARMORS);
    var pool = all.filter(function (id) { return !state.equipOwned[id]; });
    if (!pool.length) { toast('装备库里已经没有新装备可捡了。'); return; }
    addEquip(pool[Math.floor(Math.random() * pool.length)]);
  }

  var LOCS = [
    { id: 'gate', name: '校门', bg: 'assets/bg/gate.jpg', req: 0 },
    { id: 'playground', name: '操场', bg: 'assets/bg/playground.jpg', req: 1 },
    { id: 'cafeteria', name: '食堂', bg: 'assets/bg/cafeteria.jpg', req: 2 },
    { id: 'gym', name: '体育馆', bg: 'assets/bg/gym.jpg', req: 3 },
    { id: 'dorm', name: '宿舍', bg: 'assets/bg/dorm.jpg', req: 4 },
    { id: 'library', name: '图书馆', bg: 'assets/bg/library.jpg', req: 5 },
    { id: 'lake', name: '鱼化湖', bg: 'assets/bg/lake.jpg', req: 6 },
    { id: 'folk', name: '纸扎铺', bg: 'assets/bg/folk.jpg', req: 6, note: '隐藏支线' },
    { id: 'classroom', name: '教室', bg: 'assets/bg/classroom.jpg', req: 2, note: '晨课 · 集体记忆' },
    { id: 'supermarket', name: '超市', bg: 'assets/bg/supermarket.jpg', req: 2, note: '补给 · 可购物' },
    { id: 'outside', name: '校外', bg: 'assets/bg/outside.jpg', req: 0, hub: true, note: '仅周五/六/日可外出' },
    { id: 'finale', name: '终局', bg: 'assets/bg/night_campus.jpg', req: 6, note: '夜晚限定' }
  ];

  var OUTSIDE_LOCS = [
    { id: 'saige', name: '赛格商场', bg: 'assets/bg/saige_v2.jpg', note: '恐怖解密 · 市廛异闻', req: 5 },
    { id: 'belltower', name: '西安钟楼', bg: 'assets/bg/belltower_v2.jpg', note: '恐怖解密 · 钟楼记', req: 6 },
    { id: 'drumtower', name: '西安鼓楼', bg: 'assets/bg/drumtower_v2.jpg', note: '恐怖解密 · 鼓谱残卷', req: 6 },
    { id: 'hospital', name: '医院', bg: 'assets/bg/hospital_v2.jpg', note: '寻医问药', req: 4 },
    { id: 'police', name: '警察局', bg: 'assets/bg/police_v2.jpg', note: '报备寻人', req: 4 },
    { id: 'firestation', name: '消防局', bg: 'assets/bg/firestation_v2.jpg', note: '求援寻路', req: 4 }
  ];

  var WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  function weekdayLabel() { return WEEKDAYS[state.weekday] || WEEKDAYS[0]; }
  function isWeekend() { return state.weekday >= 4; } // 周五/六/日
  function isOutsideLoc(locId) {
    for (var i = 0; i < OUTSIDE_LOCS.length; i++) if (OUTSIDE_LOCS[i].id === locId) return true;
    return false;
  }

  var LEVEL_REQ = { gym: 3, folk: 4, library: 5, lake: 6, finale: 7, saige: 5, belltower: 6, drumtower: 6, hospital: 4, police: 4, firestation: 4, classroom: 2, supermarket: 2 };

  var PERIODS = ['清晨', '正午', '黄昏', '夜晚'];
  var TIME_EVENTS = {
    dorm: { period: 3, steps: [
      { type: 'say', name: '旁白', portrait: null, text: '夜色已深。宿舍楼道深处传来细碎响动——一只躲进垃圾箱觅食的猫，脚边散落着半盒药片。' },
      { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1（深夜限定）' }
    ]},
    cafeteria: { period: 1, steps: [
      { type: 'heal', val: 25, text: '正午的阳光照进食堂。你掀开保温柜，找到一盒还温着的盒饭，狼吞虎咽地吃下。' }
    ]}
  };

  var PUZZLES = {
    gate: [
      { id: 'pz_gate', kind: 'calc', difficulty: '简单', title: '校门 · 校灯谜题',
        question: '校门石柱两侧各挂着一排灯笼：左边 3 盏，右边比左边多 4 盏，而正上方横匾挂的灯数是两侧总数的 2 倍。请问横匾上一共挂了多少盏灯？',
        answer: '20', timeLimit: 30, hint: '（3 + 7）× 2 = ?', reward: { type: 'heal', val: 15 }, penalty: { type: 'hp', val: 5 } }
    ],
    playground: [
      { id: 'pz_playground', kind: 'calc', difficulty: '中等', title: '操场 · 跑道里程',
        question: '操场一圈 400 米。你先跑了 2 圈，又冲刺了 250 米，接着又慢跑了 1 圈。请问一共跑了多少米？',
        answer: '1450', timeLimit: 25, hint: '400×2 + 250 + 400 = ?', reward: { type: 'heal', val: 15 }, penalty: { type: 'hp', val: 6 } }
    ],
    cafeteria: [
      { id: 'pz_cafeteria', kind: 'calc', difficulty: '中等', title: '食堂 · 算式之谜',
        question: '打饭窗口原有 24 份盒饭，先被领走 9 份，又补上 6 份，最后被领走 13 份。请问还剩几份盒饭？',
        answer: '8', timeLimit: 20, hint: '24 − 9 + 6 − 13 = ?', reward: { type: 'item', item: 'zhitongyao', qty: 1 }, penalty: { type: 'hp', val: 6 } }
    ],
    gym: [
      { id: 'pz_gym', kind: 'findkey', difficulty: '中等', title: '体育馆 · 更衣室之谜',
        question: '更衣室储物柜被翻得乱七八糟，其中混入了一件本不该属于这里的「关键道具」。把它找出来。',
        target: 'dahuoji', options: ['bengdai', 'liejiu', 'dahuoji', 'zhitongyao', 'zhiliao'], reward: { type: 'item', item: 'bengdai', qty: 1 }, penalty: { type: 'hp', val: 6 } }
    ],
    dorm: [
      { id: 'pz_dorm', kind: 'findkey', difficulty: '困难', title: '宿舍 · 关键道具',
        question: '满桌散乱的杂物里，只有一件是揭开试炼真相的「关键道具」。在 6 件物品中把它找出来（只有 3 次机会）。',
        target: 'gushu', maxTries: 3, options: ['bengdai', 'liejiu', 'gushu', 'zhitongyao', 'dahuoji', 'zhiliao'], reward: { type: 'heal', val: 20 }, penalty: { type: 'hp', val: 8 } }
    ],
    library: [
      { id: 'pz_library', kind: 'finddiff', difficulty: '困难', title: '图书馆 · 找不同（上下对照）',
        question: '管理员把两张「阅览室速写」上下叠放：上图是原稿，下图被偷偷动过手脚。请在倒计时内，逐轮点出下图中所有与上图不同的格子。',
        timeLimit: 18,
        rounds: [
          { base: 'gushu', diffs: ['dahuoji'], size: 4, timeLimit: 20 },
          { base: 'liejiu', diffs: ['gushu', 'zhitongyao'], size: 9, timeLimit: 28 },
          { base: 'bengdai', diffs: ['dahuoji', 'gushu', 'zhiliao', 'zhitongyao'], size: 12, timeLimit: 35 }
        ], reward: { type: 'item', item: 'zhiliao', qty: 1 }, penalty: { type: 'hp', val: 12 } }
    ],
    lake: [
      { id: 'pz_lake', kind: 'ritual', difficulty: '困难', title: '鱼化湖 · 水中捞月',
        question: '湖面浓雾不散，水声汩汩。一块石碑半露水面，刻着镇水的古法。你说不清水底藏着什么，只觉得有只眼睛，正从水里望着你。',
        steps: [
          { clue: '「月沉于水，须以镜引月，方显水底真形。」',
            options: ['铜镜', '火折子', '木桶'], item: '铜镜',
            positions: ['水面', '石碑', '凉亭', '柳枝下'], target: '水面' },
          { clue: '镜引月出，一条石阶浮出水面，通向湖心。石阶湿滑，年久苔滑。「抛洒纸钱，以慰故人。」',
            options: ['纸钱', '香', '铜镜'], item: '纸钱',
            positions: ['台阶第一级', '湖心', '石碑顶', '桥洞'], target: '湖心' }
        ], reward: { type: 'heal', val: 30 }, penalty: { type: 'hp', val: 10 } }
    ],
    folk: [
      { id: 'pz_folk', kind: 'ritual', difficulty: '困难', title: '纸扎铺 · 冥婚镇纸',
        question: '低矮的纸扎铺里挂满纸人花圈。一顶朱红纸轿停在屋角，轿帘无风自动。柜台上压着一张黄纸，写着破解冥婚阵的规矩。',
        steps: [
          { clue: '「纸人眉心藏邪，须以至阳之物正之，方可近前。」',
            options: ['铜钱', '剪刀', '红烛'], item: '铜钱',
            positions: ['纸人眉心', '香炉灰', '轿门', '纸马腹下'], target: '纸人眉心' },
          { clue: '纸人垂首安静下来，那口香炉却自燃起一星碧火。「新娘子未过门，先上三炷香。」',
            options: ['香', '酒壶', '铜镜'], item: '香',
            positions: ['铜镜背面', '纸人掌心', '香炉', '轿帘'], target: '香炉' }
        ], reward: { type: 'heal', val: 30 }, penalty: { type: 'hp', val: 10 } }
    ],
    saige: [
      { id: 'pz_saige', kind: 'ritual', difficulty: '困难', title: '赛格商场 · 市廛异闻 · 镜中煞',
        question: '闭店后的赛格商场死寂无声，扶梯仍在自行运转，倒映着一串无人经过的脚步。立柱上贴着一张褪色的告示，字迹如血书。',
        steps: [
          { clue: '「镜能映人，亦能藏煞。煞自镜出，当以何物镇之，置于何处？」',
            options: ['红布', '铜镜', '盐'], item: '红布',
            positions: ['试衣镜', '扶梯尽头', '中庭水景', '地下车库入口'], target: '试衣镜' },
          { clue: '镜既蒙布，煞不得出。然中庭忽落雨，水波不兴，其间似有缢影倒悬。「悬梁之煞，须剪其影。」',
            options: ['剪刀', '香', '铜钱'], item: '剪刀',
            positions: ['吊灯', '水景石', '扶梯扶手', '消防栓'], target: '吊灯' }
        ], reward: { type: 'heal', val: 30 }, penalty: { type: 'hp', val: 10 } }
    ],
    belltower: [
      { id: 'pz_belltower', kind: 'ritual', difficulty: '困难', title: '西安钟楼 · 钟楼记 · 子夜撞钟',
        question: '钟楼四檐挑向夜空，檐下铜铃无风自鸣。楼中那口大明铜钟，忽地「咚」地一响——此刻分明不是报时。',
        steps: [
          { clue: '「晨钟暮鼓，各有其律；子夜鸣金，是为鬼馗。当以何物镇钟钮，置于何处止其声？」',
            options: ['朱砂', '木槌', '铜钱'], item: '朱砂',
            positions: ['钟钮', '钟腹', '钟裙', '盘龙柱'], target: '钟钮' },
          { clue: '钟磬既静，梁上坠下一卷《谯楼报时帖》：「谯有十二辰位，正对宫商。点烛寻位，灯明处即真。」',
            options: ['红烛', '木槌', '香'], item: '红烛',
            positions: ['午位', '子位', '卯位', '酉位'], target: '午位' }
        ], reward: { type: 'heal', val: 30 }, penalty: { type: 'hp', val: 10 } }
    ],
    drumtower: [
      { id: 'pz_drumtower', kind: 'ritual', difficulty: '困难', title: '西安鼓楼 · 鼓谱残卷 · 午夜鼓谱',
        question: '鼓楼的暮鼓本该酉时敲响，如今深更半夜，却一下一下地自己响了起来。鼓皮上渗出一圈圈暗红纹路。',
        steps: [
          { clue: '「鼓面有谱：三点为快，一长一短为慢。听声辨谱，须以何物蒙鼓止响，置于何处？」',
            options: ['黄绸', '木槌', '水'], item: '黄绸',
            positions: ['鼓心', '鼓沿', '鼓架', '门楣'], target: '鼓心' },
          { clue: '鼓声既止，鼓腹中滚出一卷《鼓谱残页》：「五色之鼓，各主一方；先击其震，再击其离。」',
            options: ['鼓签', '木槌', '响鞭'], item: '鼓签',
            positions: ['震位鼓', '离位鼓', '坎位鼓', '兑位鼓'], target: '震位鼓' }
        ], reward: { type: 'heal', val: 30 }, penalty: { type: 'hp', val: 10 } }
    ]
  };

  // ---------- 通用解密题库（每次解密随机抽取）----------
  // calc / findkey 两类为通用题，可跨地点随机；ritual / mirror / finddiff 因与地点剧情强绑定，仍用地点专属题。
  var PUZZLE_BANK = {
    calc: [
      { kind: 'calc', difficulty: '简单', title: '谜题 · 路灯', question: '校园主干道从校门到操场全长 400 米，每隔 8 米立一盏路灯，两端都要立。一共需要多少盏路灯？', answer: '51', timeLimit: 30, hint: '400 ÷ 8 + 1 = ?' },
      { kind: 'calc', difficulty: '简单', title: '谜题 · 分苹果', question: '食堂买进 120 个苹果，先给 15 位同学每人分了 3 个。还剩下多少个苹果？', answer: '75', timeLimit: 30, hint: '120 − 15 × 3 = ?' },
      { kind: 'calc', difficulty: '中等', title: '谜题 · 台阶', question: '教学楼每层楼梯有 18 级台阶，从一楼走到五楼，一共要爬多少级台阶？', answer: '72', timeLimit: 25, hint: '18 × 4 = ?' },
      { kind: 'calc', difficulty: '中等', title: '谜题 · 打折', question: '一件外套原价 80 元，打七五折出售。折后价是多少元？', answer: '60', timeLimit: 25, hint: '80 × 0.75 = ?' },
      { kind: 'calc', difficulty: '较难', title: '谜题 · 座位', question: '礼堂共 15 排，每排 20 个座位，已经坐了 217 人。还空着多少个座位？', answer: '83', timeLimit: 22, hint: '15 × 20 − 217 = ?' },
      { kind: 'calc', difficulty: '简单', title: '谜题 · 跑道', question: '长方形操场长 120 米、宽 80 米。绕操场跑一圈是多少米？', answer: '400', timeLimit: 25, hint: '(120 + 80) × 2 = ?' },
      { kind: 'calc', difficulty: '中等', title: '谜题 · 求数', question: '一个数除以 7，商是 13，余数是 4。这个数是多少？', answer: '95', timeLimit: 25, hint: '7 × 13 + 4 = ?' },
      { kind: 'calc', difficulty: '较难', title: '谜题 · 书架', question: '书架有 6 层，每层放 24 本书，借走 37 本后，架上还剩多少本？', answer: '107', timeLimit: 22, hint: '6 × 24 − 37 = ?' },
      { kind: 'calc', difficulty: '简单', title: '谜题 · 排队', question: '你在窗口排队，前面原本有 16 人，中途走了 8 人。现在你前面还有几人？', answer: '8', timeLimit: 25, hint: '16 − 8 = ?' },
      { kind: 'calc', difficulty: '中等', title: '谜题 · 门票', question: '门票成人 25 元、儿童 15 元。2 个大人带 3 个小孩，一共要花多少元？', answer: '95', timeLimit: 25, hint: '25 × 2 + 15 × 3 = ?' },
      { kind: 'calc', difficulty: '简单', title: '谜题 · 牛奶', question: '一箱牛奶 24 盒，每天喝 3 盒，6 天后还剩多少盒？', answer: '6', timeLimit: 25, hint: '24 − 3 × 6 = ?' },
      { kind: 'calc', difficulty: '简单', title: '谜题 · 均分', question: '你有 12 枚硬币，平均分给 4 个人。每人能得几枚？', answer: '3', timeLimit: 25, hint: '12 ÷ 4 = ?' }
    ],
    findkey: [
      { kind: 'findkey', difficulty: '中等', title: '谜题 · 搜寻', question: '你在杂乱的储物间里翻找，只有一件是此刻最需要的「关键道具」。把它找出来（有 3 次机会）。', target: 'dahuoji', maxTries: 3, options: ['bengdai', 'liejiu', 'dahuoji', 'zhitongyao', 'zhiliao'] },
      { kind: 'findkey', difficulty: '中等', title: '谜题 · 搜寻', question: '你在急救柜里翻找，只有一件是你急需的「关键道具」。把它找出来（有 3 次机会）。', target: 'bengdai', maxTries: 3, options: ['dahuoji', 'liejiu', 'zhitongyao', 'bengdai', 'zhiliao'] },
      { kind: 'findkey', difficulty: '中等', title: '谜题 · 搜寻', question: '你在药品堆里翻找，只有一件能缓解你的痛苦的「关键道具」。把它找出来（有 3 次机会）。', target: 'zhitongyao', maxTries: 3, options: ['bengdai', 'dahuoji', 'zhitongyao', 'liejiu', 'ranshao'] },
      { kind: 'findkey', difficulty: '较难', title: '谜题 · 搜寻', question: '你在一排瓶罐里翻找，只有一瓶是能快速恢复体力的「关键道具」。把它找出来（有 3 次机会）。', target: 'zhiliao', maxTries: 3, options: ['bengdai', 'liejiu', 'zhiliao', 'dahuoji', 'zhitongyao'] },
      { kind: 'findkey', difficulty: '中等', title: '谜题 · 搜寻', question: '你在吧台角落翻找，只有一件既能消毒又能当药引的「关键道具」。把它找出来（有 3 次机会）。', target: 'liejiu', maxTries: 3, options: ['zhitongyao', 'bengdai', 'liejiu', 'zhiliao', 'ranshao'] },
      { kind: 'findkey', difficulty: '困难', title: '谜题 · 搜寻', question: '你在库房里翻找，只有一件能在试炼中派上用场的「关键道具」。把它找出来（有 3 次机会）。', target: 'ranshao', maxTries: 3, options: ['zhiliao', 'liejiu', 'ranshao', 'bengdai', 'zhitongyao'] },
      { kind: 'findkey', difficulty: '困难', title: '谜题 · 搜寻', question: '你在旧物堆里翻找，只有一本写着「别让自己变成怪物」的「关键道具」。把它找出来（有 3 次机会）。', target: 'gushu', maxTries: 3, options: ['bengdai', 'dahuoji', 'gushu', 'zhitongyao', 'zhiliao'] },
      { kind: 'findkey', difficulty: '中等', title: '谜题 · 搜寻', question: '你在工具箱夹层里翻找，只有一件能点燃希望的「关键道具」。把它找出来（有 3 次机会）。', target: 'dahuoji', maxTries: 3, options: ['zhiliao', 'gushu', 'dahuoji', 'liejiu', 'bengdai'] }
    ]
  };

  // 从题库随机抽取一道同类题，沿用原槽位 id（用于 solved 追踪）与 reward/penalty（保持地点平衡）
  function randomizePuzzle(pz) {
    var bank = PUZZLE_BANK[pz.kind];
    if (!bank || !bank.length) return pz;
    var rnd = bank[Math.floor(Math.random() * bank.length)];
    var merged = {};
    for (var k in rnd) merged[k] = rnd[k];
    merged.id = pz.id;
    merged.reward = pz.reward;
    merged.penalty = pz.penalty;
    return merged;
  }

  var RETURN_SCENES = {
    gate: [
      { name: '邱国柱', pid: 'qiuguozhu', text: '又回来看出口？结界还没打开。别太靠近，它会「看」你。' },
      { name: '高雨禾', pid: 'gaoyuhe', text: '门……还是出不去吧。没关系，我在这儿陪你一会儿。' },
      { name: '罗婷', portrait: portrait('luoting'), text: '（立在门卫室旁，头也不抬）又想出去？纪律面前，没有例外。' }
    ],
    playground: [
      { name: '吴佳怡', pid: 'wujiayi', text: '还惦记操场呢？来，陪我跑两圈，身体动起来就不慌了。' },
      { name: '马爽', pid: 'mashuang', text: '你又回来啦……我、我其实一直在这附近，想等个人经过。' },
      { name: '李昌兴', pid: 'lichangxing', text: '操场还是这么空。以前的我们，可比现在热闹多了。' }
    ],
    cafeteria: [
      { name: '苏嘉伟', pid: 'sujiawei', text: '觅食？规矩我懂，先到先得。要我帮忙「不打烊」吗——当然，收费。' },
      { name: '高雨禾', pid: 'gaoyuhe', text: '食堂也冷清下来了……这瓶酒我还藏着，你要不要来一口？' }
    ],
    classroom: [
      { name: '李瑞丹', pid: 'liruidan', text: '讲台上的粉笔灰还没散尽。这间教室，还留着谁没说完的话。' },
      { name: '刘瀚艇', pid: 'liuhanting', text: '黑板上的字，擦得再干净，也会留下水渍的影子。' }
    ],
    supermarket: [
      { name: '李昌兴', pid: 'lichangxing', text: '又缺物资了？货架上的东西倒是还多，就是不知还能撑几天。' },
      { name: '苏嘉伟', pid: 'sujiawei', text: '购物记得货比三家。不过在这鬼地方，你也没得挑。' }
    ],
    gym: [
      { name: '鲍施序', pid: 'baoshixu', text: '又来？这次不打架。我就在这儿坐会儿——赢了之后，反而不知道该干嘛。' },
      { name: '闫百慧', pid: 'yanbaihui', text: '（从阴影里出声）别怕。我想……学着不隐身地，出来走走。' }
    ],
    dorm: [
      { name: '刘瀚艇', pid: 'liuhanting', text: '回来了。灯还亮着，人不一定在。门没锁，自己进来。' },
      { name: '蒋驭东', pid: 'jiangyudong', text: '这间宿舍，总让人想起「活着」这件事。你也是吧？' },
      { name: '邱国柱', pid: 'qiuguozhu', text: '我回来整理物资。记着，账本不能乱，人心更不能乱。' }
    ],
    library: [
      { name: '赵曼诗', pid: 'zhaomanshi', text: '你还回来？这里每一本书，都可能藏着某个人的命运。' },
      { name: '刘伊静', pid: 'liuyijing', text: '真真假假的书堆里，难得有个肯回来重读的人。' },
      { name: '罗婷', portrait: portrait('luoting'), text: '（在借阅台前翻阅一份名册，合上时轻叹）再有天分的人，也得先学会「服从」二字。' }
    ],
    lake: [
      { name: '刘伊静', pid: 'liuyijing', text: '湖里的倒影，是我做过最逼真的幻象……可它偏偏，才是真的。' },
      { name: '蒋驭东', pid: 'jiangyudong', text: '我死过一次又回来了。湖底那些人，可就没这个运气了。' },
      { name: '高雨禾', pid: 'gaoyuhe', text: '别盯着水面看太久……你会看见自己最怕的那个样子。' }
    ],
    folk: [
      { name: '赵曼诗', pid: 'zhaomanshi', text: '别回那间铺子……我看见你，在纸轿前回了头。' },
      { name: '闫百慧', pid: 'yanbaihui', text: '（半个身子隐在阴影里）纸人不会眨眼。会眨眼的，是看着你的那个。' }
    ],
    saige: [
      { name: '刘伊静', pid: 'liuyijing', text: '商场的镜子，比我做的幻象还多。你在镜子里看到的，未必是你。' },
      { name: '闫百慧', pid: 'yanbaihui', text: '（声音从货架间传来）扶梯还在走，说明还有「人」在赶路。快走吧。' }
    ],
    belltower: [
      { name: '刘瀚艇', pid: 'liuhanting', text: '子夜的钟不能乱撞。撞错了，唤醒的可不止一口钟。' },
      { name: '蒋驭东', pid: 'jiangyudong', text: '钟声能把死人叫醒。我死过一次，还记得那声音。' }
    ],
    drumtower: [
      { name: '李浩宇', pid: 'lihaoyu', text: '鼓点是有脾气的。拍子乱了，它就跟上你的心跳，越敲越响。' },
      { name: '马爽', pid: 'mashuang', text: '你听……那面鼓，还在替谁敲着「救命」。' }
    ],
    hospital: [
      { name: '高雨禾', pid: 'gaoyuhe', text: '医院最能提醒人活着是多浅的一件事。药能止疼，止不住执念。' },
      { name: '李昌兴', pid: 'lichangxing', text: '急诊灯还亮着，好像在等一个「再也等不到」的人。' }
    ],
    police: [
      { name: '邱国柱', pid: 'qiuguozhu', text: '报了案也没用。这里没有「外界」，只有我们自己。' },
      { name: '罗婷', portrait: portrait('luoting'), text: '（立在警徽下，语气平静）想报警？在试炼结束前，没有人会来找你们。' }
    ],
    firestation: [
      { name: '鲍施序', pid: 'baoshixu', text: '水能灭火，却浇不灭心里的那团黑。我试过。' },
      { name: '吴佳怡', pid: 'wujiayi', text: '消防局的人都去哪儿了？门开着，灯亮着，就是没有人。' }
    ]
  };

  var ENEMIES = {
    darkened: { name: '黑化学生', pid: 'lichangxing', hp: 100, atk: 22, def: 7, skill: '狂暴冲撞' },
    shadow: { name: '影傀儡', pid: 'yanbaihui', hp: 115, atk: 26, def: 6, skill: '暗影突袭' },
    feral: { name: '失控者', pid: 'zhouzijian', hp: 125, atk: 28, def: 8, skill: '无序重击' },
    echo: { name: '镜中人', pid: 'liuyijing', hp: 140, atk: 30, def: 9, skill: '幻象重击' },
    wraith: { name: '夜怨', pid: 'mashuang', hp: 155, atk: 32, def: 10, skill: '执念绞杀' },
    sovereign: { name: '团委书记 · 罗婷', pid: 'luoting', hp: 480, atk: 55, def: 20, skill: '绝对服从' },
    sovereign2: { name: '罗婷 · 黑化真身', pid: 'luoting', hp: 720, atk: 74, def: 24, skill: '冥婚血祭' },
    critter: { name: '游荡的野怪', pid: 'zhouzijian', img: 'assets/monsters/monster_critter.jpg', hp: 70, atk: 18, def: 5, skill: '乱抓' },
    imp: { name: '阴影小兽', pid: 'yanbaihui', img: 'assets/monsters/monster_imp.jpg', hp: 85, atk: 20, def: 6, skill: '暗袭' },
    wave: { name: '暴走的觉醒者们', pid: 'luoting', hp: 220, atk: 40, def: 14, skill: '群起围攻' }
  };

  // ---------- 突脸 / 解密道具 / 符纹 ----------
  var SCARE_STEPS = {
    folk: { img: 'assets/bg/folk_scare.jpg', text: '一个惨白的纸人，猛地从暗处扑到你眼前！', dark: 4 },
    saige: { img: 'assets/bg/saige_scare.jpg', text: '试衣镜里，一具无脸的人形突然贴到玻璃上，死死盯住你！', dark: 4 },
    belltower: { img: 'assets/bg/belltower_scare.jpg', text: '青铜钟后，一张青灰的脸缓缓探出，几乎贴上你的鼻尖！', dark: 4 },
    drumtower: { img: 'assets/bg/drumtower_scare.jpg', text: '鼓面上，一只湿淋淋的手啪地拍下，浮出一张血写的脸！', dark: 4 }
  };

  var TOOL_IMAGES = {
    '铜镜': 'assets/tools/tongjing.jpg',
    '火折子': 'assets/tools/huozhezi.jpg',
    '火折': 'assets/tools/huozhezi.jpg',
    '木桶': 'assets/tools/mutong.jpg',
    '纸钱': 'assets/tools/zhiqian.jpg',
    '香': 'assets/tools/xiang.jpg',
    '铜钱': 'assets/tools/tongqian.jpg',
    '剪刀': 'assets/tools/jiandao.jpg',
    '红烛': 'assets/tools/hongzhu.jpg',
    '酒壶': 'assets/tools/jiuhu.jpg',
    '红布': 'assets/tools/hongbu.jpg',
    '盐': 'assets/tools/yan.jpg',
    '朱砂': 'assets/tools/zhusha.jpg',
    '木槌': 'assets/tools/muchui.jpg',
    '符纸': 'assets/tools/fuzhi.jpg',
    '红绸': 'assets/tools/hongchou.jpg',
    '黄绸': 'assets/tools/huangchou.jpg',
    '清水': 'assets/tools/qingshui.jpg',
    '水': 'assets/tools/qingshui.jpg',
    '鼓签': 'assets/tools/guqian.jpg',
    '响鞭': 'assets/tools/xiangbian.jpg',
    '素帛': 'assets/tools/subo.jpg',
    '香灰': 'assets/tools/xianghui.jpg',
    '香烛': 'assets/tools/xiangzhu.jpg',
    '纸马': 'assets/tools/zhima.jpg',
    '供果': 'assets/tools/gongguo.jpg',
    '烈酒': 'assets/items/liejiu.jpg'
  };

  var MIRROR_RUNES = {
    '月': 'assets/tools/runes/rune_yue.jpg',
    '镜': 'assets/tools/runes/rune_jing.jpg',
    '钱': 'assets/tools/runes/rune_qian.jpg',
    '柳': 'assets/tools/runes/rune_liu.jpg',
    '碑': 'assets/tools/runes/rune_bei.jpg'
  };

  // ---------- 存档 / 图鉴 ----------
  var SAVE_KEY = 'waishi_v2';
  var save = loadSave();
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { endings: {}, cycles: 1 };
  }
  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  // ---------- 进度存档（自动存档） ----------
  var PROGRESS_KEY = 'waishi_progress_v1';
  // 这些步骤类型在「渲染时」就会改动数值（获得道具/经验等）。
  // 若存档时当前步骤已被渲染过（rendered = true），读档时要跳过它，避免重复生效。
  var EFFECT_STEPS = { pickup: 1, heal: 1, exp: 1, dark: 1, calm: 1, bond: 1, contact: 1, hurt: 1, theft: 1, equipDrop: 1, scare: 1, truth: 1 };

  function hasProgress() {
    try { return !!localStorage.getItem(PROGRESS_KEY); } catch (e) { return false; }
  }
  function loadProgress() {
    try {
      var raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return null;
      var p = JSON.parse(raw);
      if (!p || p.v !== 1 || !p.charId || !p.s || !p.s.queue) return null;
      return p;
    } catch (e) { return null; }
  }
  function clearProgress() {
    try { localStorage.removeItem(PROGRESS_KEY); } catch (e) {}
  }

  // rendered：存档时「当前步骤」是否已经渲染过（其数值效果是否已生效）
  function saveProgress(rendered) {
    if (!state.char) return;
    if (state.battle && !state.battle.over) return; // 战斗进行中不存档，战后自动补存
    try {
      var s = JSON.parse(JSON.stringify(state, function (k, v) {
        if (k === 'char' || k === 'itemSelected' || k === 'battle' || k === 'giftTarget') return undefined;
        return v;
      }));
      var p = {
        v: 1, t: Date.now(), rendered: !!rendered, charId: state.char.id,
        bg: $('game-bg').getAttribute('src') || '',
        locName: $('loc-label').textContent || '',
        s: s
      };
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    } catch (e) {}
    syncContinueButton();
  }

  function progressDesc(p) {
    if (!p) return '';
    var c = charById(p.charId);
    var s = p.s;
    return (c ? c.name : '未知角色') + ' · 第 ' + (s.day || 1) + ' 天 ' + (PERIODS[s.period || 0] || '') + ' · Lv.' + (s.level || 1);
  }

  function syncContinueButton() {
    var btn = $('btn-continue');
    if (!btn) return;
    var p = loadProgress();
    var start = $('btn-start');
    if (p) {
      btn.style.display = '';
      btn.textContent = '继续游戏 · ' + progressDesc(p);
      if (start) start.className = 'btn ghost';
    } else {
      btn.style.display = 'none';
      if (start) start.className = 'btn primary';
    }
  }

  function hideAllOverlays() {
    ['overlay-bag', 'overlay-shop', 'overlay-status', 'overlay-outside', 'overlay-ending', 'overlay-gallery', 'overlay-scare', 'overlay-confirm'].forEach(function (id) {
      var el = $(id);
      if (el) el.classList.remove('show');
    });
  }

  // 通用确认弹窗（替代 window.confirm，避免在 iframe/移动端 WebView 中被沙箱禁用）
  var confirmCb = null;
  function confirmDialog(msg, onOk) {
    confirmCb = onOk;
    $('confirm-msg').textContent = msg;
    $('overlay-confirm').classList.add('show');
  }
  function closeConfirm(result) {
    $('overlay-confirm').classList.remove('show');
    var cb = confirmCb; confirmCb = null;
    if (result && cb) cb();
  }

  function goTitle() {
    hideAllOverlays();
    clearPuzzleTimer();
    showScreen('screen-title');
    playBgm('title');
    syncContinueButton();
  }

  function resumeGame() {
    var p = loadProgress();
    if (!p) { toast('暂无可用存档'); syncContinueButton(); return; }
    var c = charById(p.charId);
    if (!c) { clearProgress(); toast('存档已失效'); syncContinueButton(); return; }
    playSound('start');
    var s = p.s;
    for (var k in s) state[k] = s[k];
    state.char = c;
    state.itemSelected = null;
    state.battle = null;
    state.giftTarget = null;
    puzzleTries = 0; puzzleRound = 0; puzzleTimeLeft = 0;
    clearPuzzleTimer();
    hideAllOverlays();
    showScreen('screen-game');
    playBgm('explore');
    $('game-bg').src = p.bg || 'assets/bg/night_campus.jpg';
    $('loc-label').textContent = p.locName || '校园';
    syncTopbar();
    syncTime();
    // 存档时当前步骤已渲染过：跳过数值类步骤，防止重复获得道具/经验
    if (p.rendered) {
      var cur = state.queue && state.queue[state.stepIdx];
      if (cur && EFFECT_STEPS[cur.type]) state.stepIdx++;
    }
    if (!state.queue || state.stepIdx >= state.queue.length) {
      if (p.rendered) {
        // 该地点流程已在存档前走完，直接回到地图
        $('dialog').style.display = 'none';
        openMap(false);
      } else {
        renderStep(); // 交给正常流程收尾（会推进地点完成）
      }
    } else {
      $('dialog').style.display = 'flex';
      renderStep();
    }
    toast('已读取自动存档：' + c.name + ' · ' + timeLabel());
  }

  // ---------- 状态 ----------
  var state = {
    char: null, hp: 100, maxHp: 100, atk: 16, def: 8, spd: 8, skill: null,
    dark: 0, inv: {}, flags: {}, hasBook: false, fragments: {}, hasTruth: false, bonds: {},
    contacts: {}, callLog: {},
    level: 1, exp: 0, cycle: 1,
    day: 1, period: 0, weekday: 0, cleared: {}, curLoc: null,
    queue: [], stepIdx: 0, itemSelected: null, solved: {}
  };

  var puzzleTries = 0;
  var puzzleTimer = null;
  var puzzleRound = 0;
  var puzzleTimeLeft = 0;
  var ritualStep = 0;
  var ritualPhase = 'item';

  function syncTopbar() {
    $('hp').textContent = state.hp;
    $('hpmax').textContent = state.maxHp;
    $('dark').textContent = state.dark;
    $('coins').textContent = state.coins;
    $('lvl').textContent = state.level;
    var need = expNext(state.level);
    $('exp').textContent = state.exp + ' / ' + need;
    $('expmeter').style.width = Math.min(100, Math.round(state.exp / need * 100)) + '%';
  }

  function expNext(lv) { return Math.round(80 * Math.pow(1.3, lv - 1)); }

  function gainExp(n) {
    if (!n || n <= 0) return;
    state.exp += n;
    var leveled = false;
    while (state.exp >= expNext(state.level)) {
      state.exp -= expNext(state.level);
      state.level++;
      state.maxHp += 12; state.hp = state.maxHp;
      state.atk += 2; state.def += 1; state.spd += 1;
      leveled = true;
    }
    if (leveled) toast('升级！Lv.' + state.level + '（HP上限+12 攻+2 防+1 速+1，技能增强）');
    if (leveled) playSound('levelUp');
    syncTopbar();
  }

  function updateBond(charId, delta) {
    var cur = state.bonds[charId] || 0;
    state.bonds[charId] = Math.max(0, Math.min(5, cur + delta));
  }

  function timeLabel() { return '第 ' + state.day + ' 天 · ' + PERIODS[state.period] + ' · ' + weekdayLabel(); }
  function advanceTime(n) {
    state.period += (n || 1);
    while (state.period >= PERIODS.length) { state.period -= PERIODS.length; state.day++; state.weekday = (state.weekday + 1) % 7; }
  }
  function syncTime() { $('time').textContent = timeLabel(); }

  // ---------- 选角 ----------
  function renderSelect() {
    var grid = $('char-grid');
    grid.innerHTML = '';
    for (var i = 0; i < CHARACTERS.length; i++) {
      (function (c) {
        var card = document.createElement('div');
        card.className = 'char-card';
        card.innerHTML = '<img src="' + c.portrait + '" alt="' + c.name + '"><div class="nm">' + c.name + '</div>';
        card.addEventListener('click', function () { selectChar(c); });
        grid.appendChild(card);
      })(CHARACTERS[i]);
    }
  }

  function selectChar(c) {
    playSound('select');
    state.itemSelected = c;
    var cards = document.querySelectorAll('.char-card');
    for (var i = 0; i < cards.length; i++) cards[i].classList.remove('sel');
    var idx = CHARACTERS.indexOf(c);
    if (idx >= 0 && cards[idx]) cards[idx].classList.add('sel');

    var d = $('char-detail');
    var attrHtml = renderRadar(c.stats);

    d.className = 'char-detail show';
    d.innerHTML =
      '<div class="port"><img src="' + c.portrait + '" alt=""></div>' +
      '<div class="info">' +
        '<h3>' + c.name + '</h3>' +
        '<div class="tag">' + c.tag + '</div>' +
        '<div class="attrs">' + attrHtml + '</div>' +
        '<div class="skill-line">技能：<b>' + c.skill.name + '</b></div>' +
        '<div class="open-line">「' + c.opening[0] + '」</div>' +
        '<div class="start-row"><button class="btn primary" id="btn-go">以 ' + c.name + ' 开始</button></div>' +
      '</div>';
    $('btn-go').addEventListener('click', function () { startGame(c); });
  }

  function startGame(c) {
    if (hasProgress()) {
      var old = loadProgress();
      confirmDialog('检测到未完成的存档（' + progressDesc(old) + '）。\n开始新游戏会覆盖该存档，确定吗？', function () { doStartGame(c); });
      return;
    }
    doStartGame(c);
  }

  function doStartGame(c) {
    playSound('start');
    state.char = c;
    state.maxHp = 90 + c.stats[1] * 8;
    state.hp = state.maxHp;
    state.atk = 14 + c.stats[0] * 2;
    state.def = c.stats[1];
    state.spd = c.stats[2];
    state.skill = c.skill;
    state.skill2 = null;
    state.skillPool = [];
    state.equip = { weapon: null, armor: null };
    state.equipOwned = {};
    state.affinity = {};
    state.darkBurst = false;
    state.giftTarget = null;
    state.slept = false;
    state.met = {};
    state.learned = {};
    state.outsideIntroShown = false;
    state.dark = 0;
    state.coins = 60;
    state.inv = {};
    state.flags = {};
    state.hasBook = false;
    state.fragments = {};
    state.hasTruth = false;
    state.level = 1;
    state.exp = 0;
    state.cycle = save.cycles;
    state.day = 1;
    state.period = 0;
    state.weekday = 0;
    state.cleared = {};
    state.solved = {};
    state.bonds = {};
    state.contacts = {};
    state.callLog = {};
    state.jobDay = -1;
    state.jobPending = null;
    var preset = BOND_PRESETS[c.id] || {};
    for (var k in preset) {
      state.bonds[k] = preset[k];
      state.met[k] = true;
      state.affinity[k] = (state.affinity[k] || 0) + preset[k] * 15;
    }
    state.queue = [];
    state.stepIdx = 0;
    puzzleTries = 0;
    syncTopbar();
    syncTime();
    toast('回车推进对话 · B 打开背包 · M 打开地图');
    showScreen('screen-game');
    playBgm('explore');
    $('game-bg').src = 'assets/bg/night_campus.jpg';
    $('loc-label').textContent = '序章';
    state.curLoc = 'prologue';
    state.queue = buildPrologue();
    state.stepIdx = 0;
    $('dialog').style.display = 'flex';
    saveProgress(false);
    renderStep();
  }

  // ---------- 剧本步骤构造 ----------
  function S(name, portraitFile, text) { return { type: 'say', name: name, portrait: portraitFile, text: text }; }
  function pickupItem(itemId, qty, msg) { return { type: 'pickup', item: itemId, qty: qty, msg: msg }; }
  function choiceStep(question, options) { return { type: 'choice', question: question, options: options }; }
  function ifSay(flag, name, portraitFile, text) { return { type: 'ifsay', flag: flag, name: name, portrait: portraitFile, text: text }; }
  function craftGateStep(text) { return { type: 'craftGate', text: text }; }
  function endingStep() { return { type: 'ending' }; }

  function P(id) { return charById(id) ? charById(id).portrait : null; }

  function buildPrologue() {
    var c = state.char;
    return [
      S('旁白', null, '故事开始之前，先听我讲一件旧事。'),
      S('旁白', null, '十年前，西安外事学院的鱼化湖里，溺死过一个学生。没人知道那晚的湖底，究竟发生了什么。'),
      S('旁白', null, '自那以后，每隔几年，就有十七名学生在一夜之间「集体失联」，又同样地被「找回」——只是再没人能说出，失联的那一夜，自己究竟去了哪里。'),
      S('旁白', null, '他们被称作「觉醒者」。所谓的试炼，其实是一场被反复重启的冥婚：有人把活人当作祭品，摆进黑气弥漫的喜堂，以生祭死，以阳养阴。'),
      S('旁白', null, '鱼化湖的黑水，是这一切的源头；校门，是困住所有人的结界入口；而散落在校园与城外各处的线索——钟楼、鼓楼、商场、医院、派出所、消防局——都在指向同一个答案。'),
      S('旁白', null, '今年，轮到你了。'),
      S(c.name, c.portrait, c.opening[0]),
      S('旁白', null, '——试炼，即将开始。')
    ];
  }

  function buildOutsideLinkSteps() {
    return [
      S('旁白', null, '踏出校门，整座西安城都浸在同一种黏稠的夜色里。你终于明白——校园的结界之外，从未有过真正的「安全区」。'),
      S('旁白', null, '赛格商场的镜、钟楼的钟、鼓楼的鼓，藏着同一桩旧案的三个碎片；医院、派出所、消防局留下的记录，则指向同一群「失联的人」。'),
      S('旁白', null, '而它们最终，都连回鱼化湖底那汪黑水，连回你此刻站着的地方。')
    ];
  }

  // 各地点前置剧情：进入地点后先播放，看完这段才能进入解密环节
  function buildPrelude(locId) {
    var c = state.char;
    var map = {
      gate: [
        S('旁白', null, '你走向校门。铁栅栏在夜色里泛着冷光，像一道困住所有人的獠牙。'),
        S(c.name, c.portrait, '这里就是结界的入口……想出去，先得弄清这门上到底藏着什么。')
      ],
      playground: [
        S('旁白', null, '操场空旷得吓人。白天的呐喊声仿佛还悬在半空，此刻却只剩风声。'),
        S(c.name, c.portrait, '先搜一圈。也许能找到同伴，或者……什么不该有的东西。')
      ],
      cafeteria: [
        S('旁白', null, '食堂的门半掩着，餐台的灯还亮着，却没有一个人影。'),
        S(c.name, c.portrait, '饭还温着。人，却像被什么一下子抹掉了。')
      ],
      gym: [
        S('旁白', null, '体育馆的大门「吱呀」一声，为你让开一条缝。看台上，似乎有双眼睛。'),
        S(c.name, c.portrait, '来者不善。但规则摆在那儿——总得有个了断。')
      ],
      dorm: [
        S('旁白', null, '宿舍楼道安静得过分。231 的门虚掩着，透出一线昏黄的光。'),
        S(c.name, c.portrait, '旧笔记本、旧照片……这里或许藏着试炼的真相。')
      ],
      library: [
        S('旁白', null, '图书馆的灯一盏接一盏亮起，像在为你引路，又像在引你入瓮。'),
        S(c.name, c.portrait, '有人在等我。这声音，让我既熟悉，又心头发冷。')
      ],
      lake: [
        S('旁白', null, '鱼化湖的水面黑得像一面镜子，倒映着另一个你，和另一片天。'),
        S(c.name, c.portrait, '十年前的溺亡者……那汪黑水，怕不是从那时候就盯上人了。')
      ],
      folk: [
        S('旁白', null, '纸扎铺隐在巷尾，朱红的纸轿和惨白的纸人，全都在门后静静地等着。'),
        S(c.name, c.portrait, '喜堂、冥婚……这里的东西，件件都透着不祥。')
      ],
      saige: [
        S('旁白', null, '闭店后的赛格商场死寂无声，只有扶梯还在自顾自地转。'),
        S(c.name, c.portrait, '镜子里……是不是有东西，跟着我一起动了？')
      ],
      belltower: [
        S('旁白', null, '钟楼四檐挑向夜空，檐下的铜铃无风自动，叮叮地响。'),
        S(c.name, c.portrait, '这钟声，不该在这个时辰响起。')
      ],
      drumtower: [
        S('旁白', null, '鼓楼深处，一面面蒙尘战鼓沉默地立着，鼓皮上似有暗红的纹路。'),
        S(c.name, c.portrait, '有人在敲鼓。一下，一下，敲得人心口发紧。')
      ]
    };
    return map[locId] || [];
  }

  function buildSteps(locId) {
    var c = state.char;
    if (window.STORIES && window.STORIES[c.id] && window.STORIES[c.id][locId]) {
      return window.STORIES[c.id][locId];
    }
    var steps;

    if (locId === 'gate') {
      steps = [
        S('系统', null, '欢迎来到西安外事学院。十七名觉醒者，已被卷入「幸存者试炼」。'),
        S('系统', null, '规则只有一条——让其余所有人出局，你才能活着离开。拒绝者，将被「黑化」侵蚀。'),
        S('系统', null, '出去的路，只有成为最后的幸存者。祝你好运。'),
        S('邱国柱', P('qiuguozhu'), '……你也被卷进来了。我是学生会副主席邱国柱。这里没有官方救援，只能靠我们自己。'),
        S('邱国柱', P('qiuguozhu'), '先别慌。我提议我们先结盟，至少能互相照应。你愿意相信我吗？'),
        choiceStep('你的第一反应是？', [
          { label: '相信国柱，先搞清楚状况', dark: 0 },
          { label: '这是不是你在搞鬼，副主席？', dark: 10 }
        ]),
        S(c.name, c.portrait, c.opening[0]),
        S(c.name, c.portrait, c.opening[1]),
        S(c.name, c.portrait, c.opening[2]),
        S('旁白', null, '（你决定先熟悉校园，寻找幸存者与线索。前往【操场】。）')
      ];
    } else if (locId === 'playground') {
      steps = [
        S('高雨禾', P('gaoyuhe'), '你也没事，太好了……我、我只找到这个。'),
        S('高雨禾', P('gaoyuhe'), '一点白酒。我酒量最差却最爱喝……你拿着吧，能提神，也能当药引子。'),
        pickupItem('liejiu', 1, '获得「烈酒」×1'),
        S('旁白', null, '你在操场角落的医药箱里翻出了一板药片。'),
        pickupItem('zhitongyao', 1, '获得「止痛药」×1'),
        S('旁白', null, '（操场探索完毕。前往【食堂】继续搜寻物资。）')
      ];
    } else if (locId === 'cafeteria') {
      steps = [
        S('旁白', null, '食堂空无一人，餐台还留着半温的饭菜。你搜寻着能用的物资。'),
        pickupItem('bengdai', 1, '获得「绷带」×1'),
        pickupItem('dahuoji', 1, '获得「打火机」×1'),
        S('旁白', null, '背包里可以「合成」道具：绷带 + 烈酒 → 治疗药剂；打火机 + 烈酒 → 燃烧瓶。烈酒只有一份，要慎重。'),
        craftGateStep('打开背包，合成一件道具后再继续（合成会立即推进剧情）。')
      ];
    } else if (locId === 'gym') {
      steps = [
        S('鲍施序', P('baoshixu'), '……到我了。不好意思，试炼的规则：要么你出局，要么我出局。'),
        S('鲍施序', P('baoshixu'), '我玩 FPS，从来一枪一个。但这里没有重来键……来吧。'),
        { type: 'battle' },
        S('鲍施序', P('baoshixu'), '……是我输了。'),
        choiceStep('他已成待宰之躯。你的选择？', [
          { label: '处决他，永绝后患', dark: 25 },
          { label: '放过他，留一条命', dark: 0, flag: 'spare' }
        ]),
        ifSay('spare', '鲍施序', P('baoshixu'), '……谢了。作为答谢，提醒你一句：图书馆里有人在等你。小心，她的话，能「操控」你。'),
        S('旁白', null, '（体育馆一战告一段落。【图书馆】已可进入，也可顺路去【宿舍】翻找旧物。）')
      ];
    } else if (locId === 'library') {
      steps = [
        S('李瑞丹', P('liruidan'), '……你来了。我就知道，你一定会来。'),
        S('李瑞丹', P('liruidan'), '别那么看着我。我不会伤害你——除非，你非要挣扎。'),
        S('李瑞丹', P('liruidan'), '那么现在，告诉我你的选择吧。'),
        choiceStep(c.dilemma.Q, [
          { label: c.dilemma.A.label, dark: c.dilemma.A.dark },
          { label: c.dilemma.B.label, dark: c.dilemma.B.dark, flag: c.dilemma.B.resist ? 'resist' : null }
        ]),
        S('旁白', null, '（试炼的终点已在眼前。前往【终局】，迎接属于你的答案。）')
      ];
    } else if (locId === 'dorm') {
      steps = [
        S('旁白', null, '433 与 231 的宿舍铁门半掩。你在旧书堆里翻到一本没有署名的笔记本。'),
        pickupItem('gushu', 1, '获得「古书」×1'),
        S('旁白', null, '扉页写着：试炼的出口，从来不是杀戮，而是「别让自己变成怪物」。你隐约觉得这是关键。'),
        S('旁白', null, '（你合上笔记本，离开了宿舍。）')
      ];
    } else if (locId === 'folk') {
      steps = [
        S('旁白', null, '最后一枚铜钱扣进锁眼，那口黑漆盒「咔」地弹开——里面没有财宝，只有半张烧焦的红纸，和一行蝇头小楷。'),
        S('旁白', null, '「冥婚者，以生祭死，以阳养阴。所谓试炼，不过是有人把你们十七个人，摆进了喜堂当活供。」'),
        S('旁白', null, '落款处，画着一枚你隐约认得的徽记。你忽然觉得，那位总是神色平静的团委书记，比满屋的纸人更让人发冷。'),
        S('旁白', null, '你攥着那半张红纸退出纸扎铺。它或许，能改变终局里你对自己的判断。'),
        { type: 'exp', val: 40, text: '你从纸扎铺的只言片语里，窥见了试炼更深一层的真相。' }
      ];
    } else if (locId === 'lake') {
      steps = [
        S('旁白', null, '你穿过垂柳，来到鱼化湖边。水面平得像一面黑镜，倒映着另一座鱼化湖——和另一个「你」。'),
        S('旁白', null, '岸边竖着一块被水泡得发青的石碑，字迹时隐时现：十年前，有个学生在这里溺亡，绝望从他身上漫出来，把整座湖都染成了黑色。'),
        S('旁白', null, '湖面漾开一圈涟漪。水底传来一个不属于任何人的声音：「你们的力量，都从这水里来。水最诚实——它能把你心里的一滴执念，涨成一片淹没你的湖。」'),
        S(c.name, c.portrait, '黑化的源头……原来在这里。'),
        S('旁白', null, '你望着湖中自己的倒影，它似乎不再那么陌生。守住这潭水，别让它漫出来——这，才是终结试炼的资格。'),
        { type: 'exp', val: 40, text: '你从鱼化湖的水光里，读懂了「黑化」的由来。' }
      ];
    } else if (locId === 'saige') {
      steps = [
        S('旁白', null, '你从停运的 B1 层钻出，踏进午夜后的赛格商场。白日里人声鼎沸的中庭，此刻只剩半壁残亮的霓虹。'),
        S('旁白', null, '扶梯无声运转，货架上风干的彩带一飘一飘。某个背对你的服装模特，好像换了个姿势。'),
        S('旁白', null, '你在一根立柱上看到血书般的告示：「市廛异闻：闭市之后，勿照镜，勿回望，勿应无人之呼。」'),
        S(c.name, c.portrait, '这不是普通的商场……这里也被人「摆」了什么阵。'),
        S('旁白', null, '你在中庭捡到半张烧焦的票根，背面写着：商场是另一面鱼化湖——把人的执念，映成走不出的镜像。'),
        { type: 'exp', val: 45, text: '你从赛格商场的镜像里，又拼出一块「黑化之源」的残图。' }
      ];
    } else if (locId === 'belltower') {
      steps = [
        S('旁白', null, '你穿过无人的钟鼓楼广场，仰头望向西安钟楼。四层檐角挂满的铜铃，明明无风，却响了一夜。'),
        S('旁白', null, '楼门虚掩。楼梯盘旋向上，每一级都像踩在某种旧日的心跳上。'),
        S('旁白', null, '墙上一方残碑，字迹斑驳：「谯楼立六百载，报时则有，误时则灾。子夜勿鸣，鸣则招魂。」'),
        S(c.name, c.portrait, '招魂……那些被钟声叫醒的，会是当年的「出局者」吗。'),
        S('旁白', null, '你从钟楼旧物里翻到一枚古钱，背面刻着与你那本古书扉页相似的纹路。'),
        { type: 'exp', val: 45, text: '钟楼残碑与古书互证，你对试炼里「时间」的秘密又近了一步。' }
      ];
    } else if (locId === 'drumtower') {
      steps = [
        S('旁白', null, '与钟楼遥相对望的西安鼓楼，在夜色里像一头蹲伏的巨兽。楼上的鼓，一声不响，却仿佛都在等你。'),
        S('旁白', null, '鼓面落满灰尘，唯有几面鼓上留着新的指痕，一圈一圈，像谁刚刚绝望地挠过。'),
        S('旁白', null, '鼓谱残页被你一点点拼回原样，页末浮出一行血书：「鼓者，心之鸣也。心死，则鼓自鸣。」'),
        S(c.name, c.portrait, '所以这楼里自己响的鼓，其实是那些死掉的「心」在叫。'),
        S('旁白', null, '你临走前，把最后一面鼓的鼓面轻轻按稳。鼓声停了，你的心，却更沉了。'),
        { type: 'exp', val: 45, text: '鼓楼的血书，让你读懂了「黑化」最后一段伏笔。' }
      ];
    } else if (locId === 'hospital') {
      steps = [
        S('旁白', null, '你找到校门外最近的医院。急诊大厅空荡荡的，挂号机还亮着，一长串无人认领的号码在滚动。'),
        S('旁白', null, '你在药房寻到几盒还能用的药品，又在值班室翻到一份被撕去的病例。'),
        pickupItem('zhitongyao', 2, '获得「止痛药」×2'),
        S('旁白', null, '病例末页写着：试炼当晚，有十七个名字同时出现在「无明显外伤，意识障碍」的登记栏上。'),
        S(c.name, c.portrait, '果然……我们不是第一批被「困住」的人。'),
        S('沈医生', portrait('doctor'), '那些孩子，是同时被送进来的，又同时「康复出院」。可登记本上，没有一个人真正走出过大门。'),
        S('沈医生', portrait('doctor'), '你的气色很差。留个号码，撑不住就找我——人活着，才谈得上「真相」。'),
        S('沈医生', portrait('doctor'), '（她放轻声音）黑化是从人心里最暗的地方长出来的。别总绷着。这医院，是校门外唯一能让人喘口气的地方。'),
        { type: 'calm', val: 20, text: '在沈医生的疏导下，连日纠缠你的那股戾气，终于散去了几分。' },
        { type: 'contact', id: 'doctor', text: '（沈医生的号码已存入通讯录）' },
        { type: 'exp', val: 25, text: '医院的病例，佐证了这场试炼远不止一次轮回。' }
      ];
    } else if (locId === 'police') {
      steps = [
        S('旁白', null, '你走进学校辖区的派出所。接警台的电话线被齐齐剪断，屏幕上还停着一份未提交的出警记录。'),
        S('旁白', null, '你查遍值班日志，找到一张试炼前的监控截图：那夜，十几名学生几乎同时走向校门，此后再无一人出来。'),
        pickupItem('bengdai', 1, '获得「绷带」×1'),
        S('旁白', null, '记录的最后一行写着：多次上报同一地点「集体失联」，均被一名自称「校方人员」的人驳回。'),
        S(c.name, c.portrait, '有人，把这里彻底「处理」干净了。'),
        S('陈警官', portrait('officer'), '那份被驳回的报案，就是我写的。有人把「集体失联」压了下去，还反咬我们多事。'),
        S('陈警官', portrait('officer'), '可我总得做点什么。留个号，遇到偷窃、抢劫，或者只是想报警，打给我。'),
        { type: 'contact', id: 'officer', text: '（陈警官的号码已存入通讯录）' },
        { type: 'exp', val: 25, text: '派出所的记录，揭开了罗婷在试炼之外的另一重身份。' }
      ];
    } else if (locId === 'firestation') {
      steps = [
        S('旁白', null, '你找到那家消防局。红色消防车整整齐齐停在库里，车灯蒙尘，出勤记录停在多年以前。'),
        S('旁白', null, '你翻看值班簿，最后一次出动，方向直指学校——「鱼化湖溺水救援」，结果一栏只写了个「无」。'),
        S(c.name, c.portrait, '十年前……湖里那个溺亡的学生，最后也没被救回来。'),
        S('旁白', null, '你在器械柜里寻到还能用的急救物资，顺手带上。'),
        pickupItem('zhitongyao', 1, '获得「止痛药」×1'),
        S('赵消防', portrait('fire'), '十年前那趟，我就在车上。湖水冷得刺骨，我们捞到天快亮，只捞上一把湿透的纸钱。'),
        S('赵消防', portrait('fire'), '火来喊我，人出事了也喊我。别再让「捞不着」这种事，又重演一遍。'),
        { type: 'contact', id: 'fire', text: '（赵消防的号码已存入通讯录）' },
        { type: 'exp', val: 25, text: '消防局的旧记录，把鱼化湖那桩溺亡旧事钉在了时间线上。' }
      ];
    } else if (locId === 'finale') {
      steps = [
        S('旁白', null, '你站在空荡的校门口。结界的微光在你身后明灭。一切，都要在此了结。'),
        S('旁白', null, '十七名觉醒者，如今只剩你一个。你轻轻闭上眼睛，等待命运的宣判。'),
        endingStep()
      ];
    }
    return steps;
  }

  function buildFolkLakeLinkSteps() {
    var c = state.char;
    return [
      S('旁白', null, '你正要离开，忽地想起纸扎铺里那半张烧焦的红纸——「冥婚者，以生祭死，以阳养阴。」'),
      S('旁白', null, '原来，十年前溺亡在这湖里的学生，正是被摆进喜堂的第一桩冥婚：生人被当作祭品，按进了湖心；咽不下的那口绝望，从此把整座湖都染成了黑。'),
      S('旁白', null, '所谓「试炼」，不过是同一场冥婚的轮回。团委书记罗婷把你们十七个人重新摆上喜堂，等你们像当年的祭品一样，一个接一个「黑化」、出局。'),
      S(c.name, c.portrait, '当年的活供，就是这潭水的源头……而现在，轮到我们了。'),
      S('旁白', null, '两条线索终于在你脑中连成一线：纸扎铺的喜堂是开端，鱼化湖的黑水是代价，而终局，是要你去偿还这笔旧账。'),
      { type: 'exp', val: 25, text: '你把纸扎铺的真相与湖底的旧事串了起来，对试炼的把控又深了一层。' }
    ];
  }

  function buildDormFolkLinkSteps() {
    var c = state.char;
    return [
      S('旁白', null, '红纸上的「活供」二字，让你想起宿舍那本无名笔记本扉页的话——「试炼的出口，从来不是杀戮，而是别让自己变成怪物。」'),
      S('旁白', null, '原来两条线索指向同一件事：喜堂是把你摆成祭品的圈套，而古书写下的，是唯一能让自己脱身的答案。'),
      S('旁白', null, '怪物，是被执念养出来的。喜堂要的，正是十七个「黑化」的怪物；而那本古书，一直在提醒你别变成它。'),
      S(c.name, c.portrait, '喜堂想要我变成怪物……那本古书，才是逃出生天的钥匙。'),
      S('旁白', null, '你把红纸与古书叠在一起收好。真相，还差最后一块。'),
      { type: 'exp', val: 25, text: '古书与红纸在脑中互证，你对试炼的理解又深了一层。' }
    ];
  }

  var RANDOM_EVENTS = {
    gate: [
      [ S('旁白', null, '结界边缘的低语更清晰了。这一次你听清了几个字——「别……回头……」。'), { type: 'dark', val: 3, text: '一股寒意从脚底升起，直抵心口。' } ],
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在门卫室抽屉里翻出一盒还没拆封的药片。' } ],
      [ { type: 'exp', val: 25, text: '你蹲在墙边的校区平面图前研究了许久，把几条捷径记进心里。' } ],
      [ S('旁白', null, '铁门外的世界一片漆黑。你忽然想：也许有人，正透过那道门，静静地望着你。') ]
    ],
    playground: [
      [ { type: 'pickup', item: 'bengdai', qty: 1, msg: '获得「绷带」×1', text: '你在看台座椅的缝隙下，摸到一卷被遗忘的绷带。' } ],
      [ { type: 'heal', val: 20, text: '你仰面躺在草地中央，夜风把一天的疲惫一点点吹散。' } ],
      [ { type: 'exp', val: 20, text: '你沿着跑道做了一套热身，身体又找回了熟悉的节奏。' } ],
      [ S('旁白', null, '球门后似乎站着一个人影。你追过去，那里只剩一只轻轻滚动的空水瓶。'), { type: 'dark', val: 2, text: '疑神疑鬼的念头，让你有些不安。' } ]
    ],
    cafeteria: [
      [ { type: 'pickup', item: 'dahuoji', qty: 1, msg: '获得「打火机」×1', text: '你在后厨灶台边，捡起一只被遗忘的打火机。' } ],
      [ { type: 'heal', val: 25, text: '你在保温柜最底层找到一盒半温的盒饭，狼吞虎咽地吃下。' } ],
      [ { type: 'exp', val: 20, text: '你翻看后厨油腻的记账本，算清了这几天物资的去向。' } ],
      [ S('旁白', null, '打饭窗口的玻璃上映出你自己的脸，似乎比昨天更苍白了一点。') ]
    ],
    gym: [
      [ { type: 'battle', enemy: 'darkened' } ],
      [ { type: 'pickup', item: 'liejiu', qty: 1, msg: '获得「烈酒」×1', text: '你在更衣室某件外套的口袋里，摸到半瓶酒。' } ],
      [ { type: 'exp', val: 30, text: '你在器械区练了几组力量，肌肉记得每一次举起的重量。' } ],
      [ S('旁白', null, '记分牌还亮着，数字停在 15:0。没有人知道，那场「比赛」到底是怎么结束的。'), { type: 'dark', val: 4, text: '你盯着那块记分牌，胸口莫名发闷。' } ]
    ],
    dorm: [
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在某张床的枕头下，摸到半盒止痛药——像是上一个人仓促留下的。' } ],
      [ { type: 'exp', val: 25, text: '你一点点整理着杂乱的床头，思绪也随之清晰起来。' } ],
      [ S('旁白', null, '空床位上还留着浅浅的凹痕。你忽然想起那个「不在的人」，指尖有些发凉。'), { type: 'dark', val: 3, text: '你想甩开这个念头，它却纠缠不休。' } ],
      [ S('旁白', null, '窗外的路灯忽明忽暗。你数了数，这一层还亮着的窗，比昨天又少了一扇。') ]
    ],
    library: [
      [ { type: 'exp', val: 35, text: '你沿着书架一排排读过去，试炼的真相在字里行间若隐若现。' } ],
      [ { type: 'pickup', item: 'zhiliao', qty: 1, msg: '获得「治疗药剂」×1', text: '你在借阅台的急救箱里，找到一支还没过期的治疗药剂。' } ],
      [ { type: 'heal', val: 20, text: '你在靠窗的位置坐下，午后的光影让紧绷的神经松弛下来。' } ],
      [ S('旁白', null, '一本旧书里夹着一张合影，照片上的人们笑得无忧无虑。你不敢多看，仿佛多看一眼就会失去什么。'), { type: 'dark', val: 2, text: '那些笑脸，像针一样扎在心上。' } ]
    ],
    lake: [
      [ { type: 'heal', val: 25, text: '你在湖边凉亭坐下，水声像一只温柔的手，把紧绷的神经一点点抚平。' } ],
      [ { type: 'exp', val: 30, text: '你借着天光研究石碑上被水冲刷的字迹，又拼出了几个关于「黑化」的关键词。' } ],
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在褪色的救生圈下，摸到一板被人遗落的止痛药。' } ],
      [ S('旁白', null, '湖面倒影忽然朝你咧了咧嘴——可你的嘴唇，分明一动没动。'), { type: 'dark', val: 4, text: '你猛地后退一步，浑身发冷。' } ]
    ],
    folk: [
      [ S('旁白', null, '纸扎铺的门在夜里自己开了条缝。一只纸人的头，正一点一点转向你。'), { type: 'dark', val: 4, text: '你浑身的汗毛都竖了起来。' } ],
      [ { type: 'heal', val: 25, text: '你在一堆纸钱下翻到半块硬糖，含在嘴里，竟压住了些心慌。' } ],
      [ { type: 'exp', val: 30, text: '你借着烛光研究铺子里的符纸，又看懂了几处「冥婚阵」的关窍。' } ],
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在纸轿的坐垫下，摸到一板被人遗落的止痛药。' } ]
    ],
    saige: [
      [ { type: 'dark', val: 3, text: '扶梯旁的穿衣镜里，你手腕上的红绳似乎比方才又紧了一圈。' }, S('旁白', null, '镜中的你，站在与你相反的位置，迟迟不肯离开。') ],
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在商场的便民药箱里，翻出一板还没过期的止痛药。' } ],
      [ { type: 'exp', val: 25, text: '你在无人的中庭坐下，对照着传单上的商场平面图，把各层出口记进心里。' } ],
      [ { type: 'heal', val: 20, text: '美食区的空气里还残留着一点烟火气，你提起精神，紧绷的神经松弛了些。' } ]
    ],
    belltower: [
      [ { type: 'dark', val: 3, text: '午夜钟声本该停了，可你的耳朵里，似乎还响着它最后的那一下。' }, S('旁白', null, '你抬头，看见钟楼的一扇窗，轻轻合上了。') ],
      [ { type: 'exp', val: 30, text: '你沿钟楼楼梯一圈圈向上，数清了大明钟上的铭文，又读懂了几个「报时」的关窍。' } ],
      [ { type: 'pickup', item: 'bengdai', qty: 1, msg: '获得「绷带」×1', text: '你在钟楼的杂物间角落，捡到一卷被人遗落的绷带。' } ],
      [ { type: 'heal', val: 25, text: '你扶着朱红栏杆眺望整座城，夜风把心口的闷气一点点吹散。' } ]
    ],
    drumtower: [
      [ { type: 'dark', val: 3, text: '鼓面在你转身时，又自顾自地轻响了一下，像一颗心在里头不甘地跳动。' }, S('旁白', null, '你数了数这一层的鼓——比方才，多了一面。') ],
      [ { type: 'exp', val: 30, text: '你研读那张残破的鼓谱，把「五色之鼓、各主一方」的排布牢牢记在心里。' } ],
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在鼓架后的木箱里，摸到一板被人遗落的止痛药。' } ],
      [ { type: 'heal', val: 25, text: '你坐在门槛上歇了歇，远处若有若无的鼓点，像在为谁送行。' } ]
    ],
    hospital: [
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在急诊室的药柜里，找到一盒还能用的止痛药。' } ],
      [ { type: 'heal', val: 35, text: '值班室没有人，你躺上诊疗床歇了一会儿，体力恢复了不少。' } ],
      [ { type: 'exp', val: 20, text: '你翻检着走廊里的病例，把几页「试炼前」的就诊记录拼在了一起。' } ],
      [ { type: 'dark', val: 3, text: '手术室的灯忽然亮了一下，又灭了。你分明听见，无影灯下像有个声音在叫你。' }, S('旁白', null, '你快步离开，不敢回头看。') ]
    ],
    police: [
      [ { type: 'exp', val: 25, text: '你查到一份监控截图：试炼当晚，十七个学生几乎同时走进学校，此后再没人出来。' } ],
      [ { type: 'pickup', item: 'bengdai', qty: 1, msg: '获得「绷带」×1', text: '你在值班台的急救包旁，拿走一卷还没拆封的绷带。' } ],
      [ { type: 'heal', val: 25, text: '你坐在调解室的冷板凳上，把整件事从头理了一遍，心绪稍稍安定。' } ],
      [ { type: 'dark', val: 3, text: '值班室墙上的对讲机，忽然「沙沙」地响了起来，里头是你自己的声音，在哭。' }, S('旁白', null, '你关掉对讲机，指尖有些发抖。') ]
    ],
    firestation: [
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在消防员休息室的抽屉里，翻到一盒还没拆封的止痛药。' } ],
      [ { type: 'heal', val: 30, text: '你打开消防栓洗了把脸，冰凉的水让混沌的脑袋清醒了不少。' } ],
      [ { type: 'exp', val: 20, text: '你研究了一辆消防车的出勤记录，发现它最后驶向的方向，恰恰是学校。' } ],
      [ { type: 'dark', val: 3, text: '车库里的红色消防车，车头灯自己亮了起来，直直照向你。' }, S('旁白', null, '你僵在原地，直到灯光缓缓熄灭。') ]
    ]
  };

  function buildReturnSteps(locId) {
    var steps = [];
    var pool = RETURN_SCENES[locId] || [];
    if (pool.length) {
      var npc = pool[Math.floor(Math.random() * pool.length)];
      steps.push(S(npc.name, npc.portrait || P(npc.pid), npc.text));
    }
    // 超市重访：可随时购物（无次数限制）
    if (locId === 'supermarket') {
      steps.push(S('旁白', null, '货架上的物资还充裕。你掏出刚攒下的金币，盘算着该补点什么。'));
      steps.push({ type: 'shop' });
    }
    var evts = RANDOM_EVENTS[locId] || [];
    if (evts.length && Math.random() < 0.8) {
      var ev = evts[Math.floor(Math.random() * evts.length)];
      for (var i = 0; i < ev.length; i++) steps.push(ev[i]);
      if (evts.length > 1 && Math.random() < 0.35) {
        var ev2 = evts[Math.floor(Math.random() * evts.length)];
        for (var j = 0; j < ev2.length; j++) steps.push(ev2[j]);
      }
    }
    steps = steps.concat(incidentSteps());
    if (WILD_LOCS[locId] && Math.random() < 0.5) {
      steps.push(S('旁白', null, '阴影里传来窸窣的响动——一只游荡的怪物，猛地挡住了你的去路！'));
      steps.push({ type: 'battle', enemy: Math.random() < 0.5 ? 'critter' : 'imp' });
    }
    if (Math.random() < 0.12) {
      steps.push(S('旁白', null, '你在角落的杂物堆里翻找，眼角瞥见一件还能用的装备。'));
      steps.push({ type: 'equipDrop' });
    }
    steps.push({ type: 'exp', val: 18, text: '你在熟悉的地点来回搜寻，对这里的一切越发得心应手。' });
    steps.push(S('旁白', null, '这里的人各自怀着心事，而你，也在一点点变强。'));
    return steps;
  }

  // 突发事件：失火 / 盗窃 / 受伤。应急联系人到位即可化解，否则付出代价。
  function incidentSteps() {
    if (Math.random() > 0.14) return [];
    var r = Math.random();
    if (r < 0.34) {
      if (state.contacts.fire) {
        return [
          S('旁白', null, '墙角忽地窜起一簇诡火，火星子直往你身上扑。你刚要跑，手机震了一下。'),
          S('赵消防', portrait('fire'), '别乱动！灭火器已经就位。'),
          S('旁白', null, '赵消防带人冲进来，三下五除二把火压了下去，还顺手给你递了瓶水。'),
          { type: 'exp', val: 10, text: '消防队及时赶到，化解了一场失火。' }
        ];
      }
      return [
        S('旁白', null, '墙角忽地窜起一簇无名的火苗，转眼舔上了你的衣摆。'),
        { type: 'hurt', val: 15, text: '你被火燎了几道，又惊又痛。' },
        { type: 'dark', val: 3, text: '那火像有生命似的，你越拍，它烧得越欢。' }
      ];
    } else if (r < 0.67) {
      if (state.contacts.officer) {
        return [
          S('旁白', null, '一只手悄悄探向你的背包。没等你回头，身后已响起一声喝止。'),
          S('陈警官', portrait('officer'), '干什么的？把手举起来！'),
          S('旁白', null, '陈警官把那人扭到了墙边，回头冲你点头：这种地方，多个心眼。'),
          { type: 'exp', val: 10, text: '多亏陈警官巡防，你躲过了一次盗窃。' }
        ];
      }
      return [
        S('旁白', null, '一阵冷风掠过，你肩头一轻——背包的扣子，不知什么时候被人解开了。'),
        { type: 'theft', text: '你心头一沉，有东西不见了。' }
      ];
    } else {
      if (state.contacts.doctor) {
        return [
          S('旁白', null, '脚下一滑，你整个人朝台阶栽去。慌乱中，你按下了那个号码。'),
          S('沈医生', portrait('doctor'), '别慌。手按住出血点，深呼吸，照我说的慢慢来。'),
          S('旁白', null, '在沈医生的远程指导下，你有惊无险地处理好了伤口。'),
          { type: 'exp', val: 10, text: '沈医生的叮嘱，让你躲过了一次受伤。' }
        ];
      }
      return [
        S('旁白', null, '你一个踉跄，被什么绊倒在地，膝盖磕上了台阶棱角。'),
        { type: 'hurt', val: 12, text: '伤口火辣辣地疼。' }
      ];
    }
  }

  // ---------- 游戏流程 ----------
  function enterLocation(locId) {
    if (!state.cleared[locId]) {
      var gateReq = LEVEL_REQ[locId];
      if (gateReq && state.level < gateReq) {
        toast('前往该地点需要 Lv.' + gateReq + '。先去探索、解密、战斗来提升等级吧。');
        if (isOutsideLoc(locId)) { openOutsideMenu(true); } else { openMap(false); }
        return;
      }
    }
    if (locId === 'finale') {
      if (state.period !== 3) { toast('终局只会在「夜晚」开启。可通过探索或等待推进时间。'); openMap(false); return; }
      if (!(state.cleared['gym'] && state.cleared['library'] && state.cleared['lake'])) { toast('还需完成体育馆、图书馆与鱼化湖，才能迎来终局。'); openMap(false); return; }
    }
    var revisit = !!state.cleared[locId];
    state.curLoc = locId;
    state.stepIdx = 0;
    var loc = null;
    for (var i = 0; i < LOCS.length; i++) if (LOCS[i].id === locId) loc = LOCS[i];
    if (!loc) { for (var j = 0; j < OUTSIDE_LOCS.length; j++) if (OUTSIDE_LOCS[j].id === locId) loc = OUTSIDE_LOCS[j]; }
    if (loc) {
      $('game-bg').src = loc.bg;
      $('loc-label').textContent = loc.name;
    }
    var queue = [];
    if (revisit) {
      queue = buildReturnSteps(locId);
    } else {
      if (locId === 'finale') {
        queue.push(S('旁白', null, '夜色浓得像化不开的墨。你穿过空无一人的主干道，一步一步走向那扇紧闭的校门——那是整场试炼里，唯一被称作「出口」的地方。'));
        queue.push(S('罗婷', portrait('luoting'), '——终于，有人走到最后一步了。'));
        queue.push(S('旁白', null, '校门后那团浓稠的黑暗里，走出一道笔直的身影。她抬手正了正领口，胸前那枚再熟悉不过的徽章，在昏暗中泛着一点冷光。'));
        queue.push(S('罗婷', portrait('luoting'), '我是校团委书记，罗婷。这场「试炼」，是我为你们十七个人准备的一次思想教育。'));
        queue.push(S('罗婷', portrait('luoting'), '你以为规则是「让别人出局」？不。真正的课题，从来只有一个——在绝境里，你到底会变成人，还是怪物。'));
        queue.push(S('罗婷', portrait('luoting'), '想出去？很简单。向我证明，你从头到尾，都还配得上「人」这个字。'));
        if (state.hasTruth) {
          queue.push(S('罗婷', portrait('luoting'), '……等等。你身上，怎么会有那股气息？'));
          queue.push(S('旁白', null, '你缓缓取出那份合成后的「最终真相」。那一瞬间，罗婷脸上的平静第一次裂开了一道缝。'));
          queue.push(S('罗婷', portrait('luoting'), '原来……你已经拼出了全部的真相。那么，我连最后一块遮羞布，也不必留了。'));
          queue.push(S('旁白', null, '她的影子在脚底扭曲、膨胀，像有什么东西，正要从那具躯壳里挣出来。'));
        } else {
          queue.push(S('罗婷', portrait('luoting'), '（轻笑）可惜，你连真相都还没拼全。散在赛格、钟楼、鼓楼、纸扎铺的那四块碎片，你，找齐了吗？'));
        }
        queue.push({ type: 'battle', enemy: 'sovereign' });
      }
      // 前置剧情：先看完剧情，才能进入解密
      var prelude = buildPrelude(locId);
      for (var pl = 0; pl < prelude.length; pl++) queue.push(prelude[pl]);
      var pzs = PUZZLES[locId] || [];
      for (var pi = 0; pi < pzs.length; pi++) {
        var pz = pzs[pi];
        if (!state.solved[pz.id]) { queue.push({ type: 'puzzle', p: randomizePuzzle(pz) }); }
      }
      if (SCARE_STEPS[locId] && pzs.length) {
        var sc = SCARE_STEPS[locId];
        queue.push({ type: 'scare', img: sc.img, text: sc.text, dark: sc.dark });
      }
      var ev = TIME_EVENTS[locId];
      if (ev && ev.period === state.period) { queue = queue.concat(ev.steps); }
      queue = queue.concat(buildSteps(locId));
      if (locId === 'lake' && state.cleared['folk']) {
        queue = queue.concat(buildFolkLakeLinkSteps());
      }
      if (locId === 'folk' && state.cleared['dorm']) {
        queue = queue.concat(buildDormFolkLinkSteps());
      }
      if (TRUTH_FRAGMENTS[locId] && !state.fragments[locId]) {
        queue = queue.concat(truthFragmentSteps(locId));
      }
      if (isOutsideLoc(locId) && !state.outsideIntroShown) {
        state.outsideIntroShown = true;
        queue = buildOutsideLinkSteps().concat(queue);
      }
    }
    if (locId === 'dorm') {
      queue.push({ type: 'sleep', text: '你回到宿舍。窗外夜已深，床铺似乎在低声召唤你。' });
    }
    state.queue = queue;
    $('overlay-status').classList.remove('show');
    $('dialog').style.display = 'flex';
    saveProgress(false);
    renderStep();
  }

  function renderStep() {
    if (state.stepIdx >= state.queue.length) { onLocationComplete(state.curLoc); return; }
    var s = state.queue[state.stepIdx];
    var dialog = $('dialog');
    dialog.style.display = 'flex';

    if (s.type === 'say') { renderSay(s); }
    else if (s.type === 'ifsay') {
      if (state.flags[s.flag]) { renderSay(s); } else { advanceStep(); }
    }
    else if (s.type === 'pickup') { renderPickup(s); }
    else if (s.type === 'heal') { renderHeal(s); }
    else if (s.type === 'exp') { renderExpGain(s); }
    else if (s.type === 'dark') { renderDark(s); }
    else if (s.type === 'calm') { renderCalm(s); }
    else if (s.type === 'puzzle') { renderPuzzle(s); }
    else if (s.type === 'choice') { renderChoice(s); }
    else if (s.type === 'craftGate') { renderCraftGate(s); }
    else if (s.type === 'shop') { renderShop(s); }
    else if (s.type === 'battle') {
      dialog.style.display = 'none';
      startBattle(s.enemy);
    }
    else if (s.type === 'bond') { renderBond(s); }
    else if (s.type === 'scare') { renderScare(s); }
    else if (s.type === 'contact') { renderContact(s); }
    else if (s.type === 'hurt') { renderHurt(s); }
    else if (s.type === 'theft') { renderTheft(s); }
    else if (s.type === 'ending') { renderEnding(); }
    else if (s.type === 'sleep') { renderSleep(s); }
    else if (s.type === 'equipDrop') { renderEquipDrop(s); }
    else if (s.type === 'truth') { renderTruth(s); }
  }

  function setPortrait(file) {
    var img = $('portrait');
    if (file) { img.src = file; img.classList.add('show'); } else { img.classList.remove('show'); }
  }

  function setSpeakerText(name, text, isNarrator) {
    var sp = $('speaker');
    var tx = $('dialog-text');
    sp.textContent = name || '';
    sp.style.color = (name === '系统' || name === '旁白') ? 'var(--muted)' : 'var(--accent)';
    tx.textContent = text;
  }

  function renderSay(s) {
    setPortrait(s.portrait);
    setSpeakerText(s.name, s.text);
    var ch = charByName(s.name);
    if (ch && ch.id !== state.char.id) { state.met[ch.id] = true; }
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">继续</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
  }

  function renderPickup(s) {
    playSound('pickup');
    addItem(s.item, s.qty);
    toast(s.msg);
    setPortrait(null);
    setSpeakerText('旁白', s.text || ('你获得了「' + ITEMS[s.item].name + '」。'));
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">继续</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
  }

  function renderHeal(s) {
    playSound('heal');
    state.hp = Math.min(state.maxHp, state.hp + s.val);
    syncTopbar();
    setPortrait(null);
    setSpeakerText('旁白', s.text + '（体力恢复 ' + s.val + ' 点）');
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">继续</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
  }

  function renderExpGain(s) {
    playSound('exp');
    setPortrait(null);
    setSpeakerText('旁白', s.text + '（经验 +' + s.val + '）');
    gainExp(s.val);
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">继续</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
  }

  function renderDark(s) {
    playSound('dark');
    setPortrait(null);
    setSpeakerText('旁白', s.text + '（黑化值 +' + s.val + '）');
    state.dark = Math.min(100, state.dark + s.val);
    syncTopbar();
    if (!checkDarkBurst()) continueBtn();
  }

  function renderCalm(s) {
    playSound('heal');
    setPortrait(null);
    setSpeakerText('旁白', s.text + '（黑化值 -' + s.val + '）');
    state.dark = Math.max(0, state.dark - s.val);
    syncTopbar();
    continueBtn();
  }

  function renderBond(s) {
    playSound('bond');
    updateBond(s.id, s.val);
    state.met[s.id] = true;
    state.affinity[s.id] = Math.min(100, (state.affinity[s.id] || 0) + 8);
    var ch = charById(s.id);
    toast('与 ' + (ch ? ch.name : '同伴') + ' 的羁绊提升（好感 +8）');
    advanceStep();
  }

  function renderScare(s) {
    playSound('scare');
    if (s.dark) { state.dark = Math.min(100, state.dark + s.dark); syncTopbar(); }
    if (checkDarkBurst()) return;
    $('dialog').style.display = 'none';
    var img = $('scare-img');
    img.src = s.img || 'assets/bg/folk_scare.jpg';
    $('scare-tip').textContent = (s.text || '一个惨白的纸人，猛地扑到你眼前！') + '（点击继续）';
    var ov = $('overlay-scare');
    ov.classList.remove('show');
    void ov.offsetWidth;
    ov.classList.add('show');
  }

  function continueBtn(label) {
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">' + (label || '继续') + '</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
  }

  function renderContact(s) {
    playSound('phone');
    var svc = SERVICES[s.id];
    state.contacts[s.id] = true;
    setPortrait(svc.portrait);
    setSpeakerText(svc.name, s.text || '（你把号码存进了通讯录）');
    toast('「' + svc.name + '」已加入通讯录');
    continueBtn('存好了');
  }

  function renderHurt(s) {
    playSound('hurt');
    state.hp = Math.max(1, state.hp - s.val);
    syncTopbar();
    setPortrait(null);
    setSpeakerText('旁白', s.text + '（体力 -' + s.val + '）');
    continueBtn();
  }

  function stealRandomItem() {
    var ids = Object.keys(state.inv);
    if (!ids.length) return null;
    var id = ids[Math.floor(Math.random() * ids.length)];
    consumeItem(id, 1);
    return ITEMS[id].name;
  }

  function renderTheft(s) {
    playSound('theft');
    var name = stealRandomItem();
    setPortrait(null);
    setSpeakerText('旁白', name ? (s.text + '（「' + name + '」被偷走了！）') : (s.text + '（你翻遍衣兜，什么都没丢，只是虚惊一场。）'));
    continueBtn();
  }

  function renderEquipDrop(s) {
    playSound('equip');
    forceEquipDrop();
    setPortrait(null);
    setSpeakerText('旁白', s.text || '你在杂物堆里翻到一件还能用的装备。');
    continueBtn();
  }

  function renderTruth(s) {
    playSound('unlock');
    state.fragments[s.item] = true;
    state.fragments[s.loc] = true;
    syncTopbar();
    var n = fragmentCount();
    setPortrait(null);
    if (n >= 4 && !state.hasTruth) {
      state.hasTruth = true;
      for (var i = 0; i < TRUTH_FRAG_IDS.length; i++) { if (state.inv[TRUTH_FRAG_IDS[i]]) delete state.inv[TRUTH_FRAG_IDS[i]]; }
      addItem('final_truth', 1);
      setSpeakerText('旁白', '四块碎片在掌心同时亮起，彼此吸引、缓缓拼合——赛格的镜像、钟楼的招魂、鼓楼的自鸣、纸扎铺的活供，原来都指向同一件事。完整而冰冷的真相，正在你脑海中成形。');
      toast('真相碎片集齐！「最终真相」已合成。');
      continueBtn('合上真相');
    } else {
      setSpeakerText('旁白', '你把真相碎片小心收好。已经找到 ' + n + '/4 块，还差 ' + (4 - n) + ' 块。');
      continueBtn();
    }
  }

  function renderSleep(s) {
    setPortrait(null);
    setSpeakerText('宿舍', s.text || '你回到宿舍。窗外夜已深，床铺似乎在低声召唤你。');
    var acts = $('actions');
    acts.innerHTML = '';
    var b1 = document.createElement('button');
    b1.className = 'btn primary';
    b1.textContent = '睡一觉（恢复体力 · 时间跳到次日清晨）';
    b1.addEventListener('click', doSleep);
    var b2 = document.createElement('button');
    b2.className = 'btn ghost';
    b2.textContent = '不睡了，再待一会儿';
    b2.addEventListener('click', advanceStep);
    acts.appendChild(b1);
    acts.appendChild(b2);
  }

  function doSleep() {
    playSound('sleep');
    var skip = (PERIODS.length - state.period) || PERIODS.length;
    advanceTime(skip);
    state.slept = true;
    state.hp = state.maxHp;
    syncTopbar();
    syncTime();
    toast('你睡了一个安稳觉，体力恢复，醒时已是 ' + weekdayLabel() + ' 的清晨。');
    advanceStep();
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function clearPuzzleTimer() {
    if (puzzleTimer) { clearInterval(puzzleTimer); puzzleTimer = null; }
  }

  function renderPuzzle(s) {
    clearPuzzleTimer();
    puzzleTries = 0;
    puzzleRound = 0;
    puzzleTimeLeft = 0;
    var p = s.p;
    setPortrait(null);
    setSpeakerText(p.title, p.question);
    var acts = $('actions');
    acts.innerHTML = '';
    if (p.difficulty) {
      var diff = document.createElement('div');
      diff.className = 'puzzle-diff';
      diff.textContent = '难度：' + p.difficulty;
      acts.appendChild(diff);
    }
    var body = document.createElement('div');
    body.className = 'puzzle-body';
    acts.appendChild(body);
    if (p.kind === 'calc') { renderCalcPuzzle(p, body); }
    else if (p.kind === 'findkey') { renderFindKeyPuzzle(p, body); }
    else if (p.kind === 'finddiff') { renderFindDiffPuzzle(p, body); }
    else if (p.kind === 'ritual') { renderRitualPuzzle(p, body); }
    else if (p.kind === 'mirror') { renderMirrorPuzzle(p, body); }
    if (p.hint && p.kind !== 'calc') {
      var hint = document.createElement('div');
      hint.className = 'puzzle-hint';
      hint.textContent = '提示：' + p.hint;
      acts.appendChild(hint);
    }
  }

  function puzzleSolved(p) {
    playSound('unlock');
    clearPuzzleTimer();
    state.solved[p.id] = true;
    var rewardMsg = applyPuzzleReward(p);
    gainExp(30);
    toast(rewardMsg ? '解密成功！' + rewardMsg + '（经验 +30）' : '解密成功！（经验 +30）');
    advanceStep();
  }

  function applyPuzzleReward(p) {
    if (!p.reward) return '';
    var r = p.reward;
    var msg = '';
    if (r.type === 'heal') {
      if (state.hp >= state.maxHp) {
        state.maxHp += 3;
        state.hp = state.maxHp;
        msg = '奖励：体力已满，上限 +3';
      } else {
        state.hp = Math.min(state.maxHp, state.hp + r.val);
        msg = '奖励：恢复 ' + r.val + ' 点体力';
      }
    } else if (r.type === 'item') {
      addItem(r.item, r.qty || 1);
      msg = '奖励：获得「' + ITEMS[r.item].name + '」×' + (r.qty || 1);
    }
    syncTopbar();
    return msg;
  }

  function applyPuzzlePenalty(p) {
    playSound('fail');
    if (!p.penalty) return;
    var n = p.penalty;
    if (n.type === 'hp') {
      var before = state.hp;
      state.hp = Math.max(1, state.hp - n.val);
      var lost = before - state.hp;
      toast(lost > 0 ? '答错惩罚：体力 -' + lost : '答错惩罚：体力已见底');
      syncTopbar();
    }
    state.dark = Math.min(100, state.dark + 15);
    syncTopbar();
    toast('答错惩罚：黑化值 +15（当前 ' + state.dark + ' / 100）');
    checkDarkBurst();
  }

  // 黑化值达到 100：全体觉醒者群起而攻之（每局仅触发一次）
  function checkDarkBurst() {
    if (state.dark < 100 || state.darkBurst) return false;
    if (state.curLoc === 'prologue' || state.curLoc === 'finale') return false;
    if (state.battle && !state.battle.over) return false;
    state.darkBurst = true;
    clearPuzzleTimer();
    playSound('scare');
    $('dialog').style.display = 'none';
    toast('黑化值达到 100！全体觉醒者向你发起了围攻！');
    startBattle('wave', true);
    return true;
  }

  function renderCalcPuzzle(p, body) {
    body.innerHTML = '';
    var bar = document.createElement('div');
    bar.className = 'puzzle-timer';
    body.appendChild(bar);
    var wrap = document.createElement('div');
    wrap.className = 'puzzle-form';
    var inp = document.createElement('input');
    inp.type = 'text'; inp.inputMode = 'numeric'; inp.placeholder = '输入数字';
    var ok = document.createElement('button');
    ok.className = 'btn primary';
    ok.textContent = '确认';
    function submit() {
      if (String(inp.value).trim() === String(p.answer)) { puzzleSolved(p); }
      else { puzzleTries++; applyPuzzlePenalty(p); toast('不太对，再想想'); }
    }
    ok.addEventListener('click', submit);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    wrap.appendChild(inp); wrap.appendChild(ok);
    body.appendChild(wrap);

    clearPuzzleTimer();
    puzzleTimeLeft = p.timeLimit || 30;
    renderPuzzleTimer(bar, p);
    function tick() {
      puzzleTimeLeft--;
      if (puzzleTimeLeft <= 0) {
        clearPuzzleTimer();
        puzzleTimeLeft = p.timeLimit || 30;
        inp.value = '';
        toast('时间到！重新计时，再算一次');
        renderPuzzleTimer(bar, p);
        puzzleTimer = setInterval(tick, 1000);
      } else {
        renderPuzzleTimer(bar, p);
      }
    }
    puzzleTimer = setInterval(tick, 1000);
  }

  function renderFindKeyPuzzle(p, body) {
    puzzleTries = 0;
    body.innerHTML = '';
    var opts = p.options.slice();
    shuffle(opts);
    var grid = document.createElement('div');
    grid.className = 'puzzle-grid';
    opts.forEach(function (id) {
      var it = ITEMS[id];
      var cell = document.createElement('div');
      cell.className = 'puzzle-opt';
      cell.innerHTML = '<img src="' + it.img + '" alt=""><div class="po-name">' + it.name + '</div>';
      cell.addEventListener('click', function () {
        if (id === p.target) { puzzleSolved(p); return; }
        applyPuzzlePenalty(p);
        puzzleTries++;
        if (p.maxTries && puzzleTries >= p.maxTries) {
          toast('机会用尽，重新洗牌');
          renderFindKeyPuzzle(p, body);
        } else {
          var left = p.maxTries ? (p.maxTries - puzzleTries) : null;
          toast(left === null ? '这个不对，再看看' : '这个不对，还剩 ' + left + ' 次机会');
        }
      });
      grid.appendChild(cell);
    });
    body.appendChild(grid);
  }

  function renderRitualPuzzle(p, body) {
    ritualStep = 0;
    ritualPhase = 'item';
    renderRitualBody(p, body);
  }

  function renderRitualBody(p, body) {
    var cur = p.steps[ritualStep];
    body.innerHTML = '';
    var bar = document.createElement('div');
    bar.className = 'puzzle-diff';
    bar.textContent = '第 ' + (ritualStep + 1) + ' / ' + p.steps.length + ' 步';
    body.appendChild(bar);
    var clue = document.createElement('div');
    clue.className = 'puzzle-hint';
    clue.textContent = cur.clue;
    body.appendChild(clue);
    var sub = document.createElement('div');
    sub.className = 'ritual-sub';
    sub.textContent = (ritualPhase === 'item') ? '—— 先选定「法器」——' : '—— 再选定使用的「位置」——';
    body.appendChild(sub);
    var grid = document.createElement('div');
    grid.className = 'puzzle-grid';
    var labels = (ritualPhase === 'item') ? cur.options : cur.positions;
    var correct = (ritualPhase === 'item') ? cur.item : cur.target;
    labels.forEach(function (label) {
      var cell = document.createElement('div');
      cell.className = (ritualPhase === 'item') ? 'ritual-opt tool' : 'ritual-opt';
      if (ritualPhase === 'item' && TOOL_IMAGES[label]) {
        cell.innerHTML = '<img src="' + TOOL_IMAGES[label] + '" alt="' + label + '"><span>' + label + '</span>';
      } else {
        cell.textContent = label;
      }
      cell.addEventListener('click', function () {
        if (label === correct) {
          if (ritualPhase === 'item') {
            ritualPhase = 'pos';
            renderRitualBody(p, body);
          } else if (ritualStep + 1 < p.steps.length) {
            ritualStep++;
            ritualPhase = 'item';
            toast('破解！进入下一步');
            renderRitualBody(p, body);
          } else {
            puzzleSolved(p);
          }
        } else {
          applyPuzzlePenalty(p);
          puzzleTries++;
          toast('不是这个（已错 ' + puzzleTries + ' 次）');
        }
      });
      grid.appendChild(cell);
    });
    body.appendChild(grid);
  }

  function renderFindDiffPuzzle(p, body) {
    puzzleRound = 0;
    startFindDiffRound(p, body);
  }

  function startFindDiffRound(p, body) {
    var round = p.rounds[puzzleRound];
    var limit = round.timeLimit || p.timeLimit || 18;
    body.innerHTML = '';
    var bar = document.createElement('div');
    bar.className = 'puzzle-timer';
    body.appendChild(bar);

    var positions = [];
    for (var i = 0; i < round.size; i++) positions.push(i);
    shuffle(positions);
    var diffAt = {};
    for (var j = 0; j < round.diffs.length; j++) diffAt[positions[j]] = round.diffs[j];

    var found = {};
    var foundCount = 0;

    function makePanel(labelText) {
      var panel = document.createElement('div');
      panel.className = 'puzzle-panel';
      var lab = document.createElement('div');
      lab.className = 'puzzle-panel-label';
      lab.textContent = labelText;
      panel.appendChild(lab);
      var grid = document.createElement('div');
      grid.className = 'puzzle-grid';
      panel.appendChild(grid);
      return grid;
    }

    var topGrid = makePanel('参照图（原图）');
    var botGrid = makePanel('下方改动图 · 请点出 ' + round.diffs.length + ' 处不同');
    var topPanel = topGrid.parentNode;
    var botPanel = botGrid.parentNode;
    body.appendChild(topPanel);
    body.appendChild(botPanel);

    for (var k = 0; k < round.size; k++) {
      var tc = document.createElement('div');
      tc.className = 'puzzle-opt';
      tc.innerHTML = '<img src="' + ITEMS[round.base].img + '" alt="">';
      topGrid.appendChild(tc);

      var bc = document.createElement('div');
      bc.className = 'puzzle-opt';
      var isDiff = diffAt[k] !== undefined;
      bc.innerHTML = '<img src="' + ITEMS[isDiff ? diffAt[k] : round.base].img + '" alt="">';
      bc.addEventListener('click', (function (idx, diff, cell) {
        return function () {
          if (!diff) {
            applyPuzzlePenalty(p);
            puzzleTries++;
            toast('这一格和原图一样（已错 ' + puzzleTries + ' 次）');
            return;
          }
          if (found[idx]) { toast('这一处不同已经找出来了'); return; }
          found[idx] = true;
          foundCount++;
          cell.classList.add('found');
          if (foundCount >= round.diffs.length) {
            clearPuzzleTimer();
            if (puzzleRound + 1 < p.rounds.length) {
              puzzleRound++;
              toast('全部找出！进入下一轮');
              startFindDiffRound(p, body);
            } else {
              puzzleSolved(p);
            }
          } else {
            toast('找到 1 处！还剩 ' + (round.diffs.length - foundCount) + ' 处');
          }
        };
      })(k, isDiff, bc));
      botGrid.appendChild(bc);
    }

    clearPuzzleTimer();
    puzzleTimeLeft = limit;
    renderPuzzleTimer(bar, p);
    puzzleTimer = setInterval(function () {
      puzzleTimeLeft--;
      if (puzzleTimeLeft <= 0) {
        clearPuzzleTimer();
        puzzleRound = 0;
        puzzleTries = 0;
        toast('时间到！从第一轮再来');
        startFindDiffRound(p, body);
      } else {
        renderPuzzleTimer(bar, p);
      }
    }, 1000);
  }

  function renderMirrorPuzzle(p, body) {
    body.innerHTML = '';
    var target = p.order.slice().reverse();

    var revPanel = document.createElement('div');
    revPanel.className = 'puzzle-panel';
    var revLab = document.createElement('div');
    revLab.className = 'puzzle-panel-label';
    revLab.textContent = '倒影里浮出的顺序（从左到右读）';
    revPanel.appendChild(revLab);
    var revGrid = document.createElement('div');
    revGrid.className = 'puzzle-grid';
    p.order.forEach(function (sym) {
      var chip = document.createElement('div');
      chip.className = 'ritual-opt tool';
      chip.innerHTML = MIRROR_RUNES[sym]
        ? '<img src="' + MIRROR_RUNES[sym] + '" alt="' + sym + '"><span>' + sym + '</span>'
        : sym;
      revGrid.appendChild(chip);
    });
    revPanel.appendChild(revGrid);
    body.appendChild(revPanel);

    var sub = document.createElement('div');
    sub.className = 'ritual-sub';
    sub.textContent = '—— 水里的顺序与岸上相反，请按「水面真实顺序」把符纹依次点回岸上 ——';
    body.appendChild(sub);

    var ansPanel = document.createElement('div');
    ansPanel.className = 'puzzle-panel';
    var ansLab = document.createElement('div');
    ansLab.className = 'puzzle-panel-label';
    ansLab.textContent = '岸上的符纹（已打乱）';
    ansPanel.appendChild(ansLab);
    var ansGrid = document.createElement('div');
    ansGrid.className = 'puzzle-grid';
    var opts = p.symbols.slice();
    shuffle(opts);
    var progress = 0;
    var cells = [];
    opts.forEach(function (sym) {
      var cell = document.createElement('div');
      cell.className = 'ritual-opt tool';
      cell.innerHTML = MIRROR_RUNES[sym]
        ? '<img src="' + MIRROR_RUNES[sym] + '" alt="' + sym + '"><span>' + sym + '</span>'
        : sym;
      cell.addEventListener('click', function () {
        if (sym === target[progress]) {
          progress++;
          cell.classList.add('found');
          if (progress >= target.length) {
            puzzleSolved(p);
          } else {
            toast('第 ' + progress + ' 枚就位，还剩 ' + (target.length - progress) + ' 枚');
          }
        } else {
          applyPuzzlePenalty(p);
          puzzleTries++;
          progress = 0;
          cells.forEach(function (c) { c.classList.remove('found'); });
          toast('顺序不对（已错 ' + puzzleTries + ' 次）——倒影是反的，从头点起');
        }
      });
      cells.push(cell);
      ansGrid.appendChild(cell);
    });
    ansPanel.appendChild(ansGrid);
    body.appendChild(ansPanel);
  }

  function renderPuzzleTimer(bar, p) {
    var urgent = puzzleTimeLeft <= 5;
    var roundTxt = (p.rounds && p.rounds.length > 1) ? '（第 ' + (puzzleRound + 1) + ' / ' + p.rounds.length + ' 轮）' : '';
    bar.textContent = '计时 ' + puzzleTimeLeft + ' 秒' + roundTxt;
    bar.className = 'puzzle-timer' + (urgent ? ' urgent' : '');
  }

  function renderChoice(s) {
    setPortrait(null);
    setSpeakerText('抉择', s.question);
    var acts = $('actions');
    acts.innerHTML = '';
    s.options.forEach(function (o, i) {
      var b = document.createElement('button');
      b.className = (o.dark > 20) ? 'btn danger' : (o.dark > 0 ? 'btn ghost' : 'btn primary');
      b.textContent = o.label;
      b.addEventListener('click', function () { chooseOption(o); });
      acts.appendChild(b);
    });
  }

  function chooseOption(o) {
    playSound('choice');
    if (o.dark) { state.dark = Math.min(100, state.dark + o.dark); }
    if (o.flag) { state.flags[o.flag] = true; }
    syncTopbar();
    if (checkDarkBurst()) return;
    advanceStep();
  }

  function renderCraftGate(s) {
    setPortrait(null);
    setSpeakerText('旁白', s.text);
    var acts = $('actions');
    acts.innerHTML =
      '<button class="btn primary" data-act="bag">打开背包合成</button>' +
      '<button class="btn ghost" data-act="skip">先跳过</button>';
    bindActions([
      { act: 'bag', fn: function () { openBag(); } },
      { act: 'skip', fn: function () { advanceStep(); } }
    ]);
  }

  function bindActions(list) {
    var acts = $('actions');
    list.forEach(function (item) {
      var el = acts.querySelector('[data-act="' + item.act + '"]');
      if (el) el.addEventListener('click', item.fn);
    });
  }

  function advanceStep() {
    playSound('step');
    state.stepIdx++;
    saveProgress(false); // 在渲染下一步之前存档，读档时该步骤尚未生效，可安全重放
    renderStep();
  }

  function onLocationComplete(locId) {
    state.cleared[locId] = true;
    if (locId === 'finale') return;
    if (state.slept) { state.slept = false; } else { advanceTime(1); }
    syncTime();
    if (locId === 'saige' || locId === 'belltower' || locId === 'drumtower') {
      if (!state.learned[locId]) { state.learned[locId] = true; learnSkill(locId); playSound('unlock'); }
    }
    saveProgress(true); // 地点完成检查点（当前步骤已渲染、流程已走完）
    if (locId === 'gate') {
      enterLocation('dorm');
    } else if (isOutsideLoc(locId)) {
      openOutsideMenu(true);
    } else {
      openMap(false);
    }
  }

  // ---------- 地图 ----------
  function isUnlocked(locId) {
    var c = state.cleared;
    if (locId === 'gate') return true;
    if (locId === 'playground' || locId === 'cafeteria' || locId === 'dorm') return !!c['gate'];
    if (locId === 'classroom' || locId === 'supermarket') return !!c['gate'];
    if (locId === 'gym') return !!c['playground'] || !!c['cafeteria'];
    if (locId === 'library') return !!c['dorm'] || (!!c['playground'] && !!c['cafeteria']);
    if (locId === 'folk') return !!c['library'];
    if (locId === 'lake') return !!c['library'];
    if (locId === 'outside') return !!c['gate'];
    if (locId === 'finale') return !!c['gym'] && !!c['library'] && !!c['lake'];
    return false;
  }

  var VIEW_MAP = { profile: 'profile-view', map: 'profile-map-view', contacts: 'profile-contacts-view', bonds: 'profile-bonds-view' };

  function setProfileView(view) {
    view = view || 'profile';
    Object.keys(VIEW_MAP).forEach(function (k) {
      $(VIEW_MAP[k]).classList.toggle('active', k === view);
    });
    var tabs = document.querySelectorAll('.ptab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-view') === view);
    }
  }

  function openProfile(view, manual) {
    $('dialog').style.display = 'none';
    renderStatus();
    renderMapList();
    updateMapHint();
    renderContactsView();
    renderBondsProfile();
    setProfileView(view);
    $('btn-profile-close').style.display = manual === false ? 'none' : 'inline-block';
    $('overlay-status').classList.add('show');
  }

  function openMap(manual) { openProfile('map', manual); }

  function closeProfile() {
    $('overlay-status').classList.remove('show');
    if (state.afterGate) {
      state.afterGate = false;
      openMap(false);
      return;
    }
    if (state.queue && state.stepIdx < state.queue.length) {
      $('dialog').style.display = 'flex';
    }
  }

  function closeMap() { closeProfile(); }

  function updateMapHint() {
    $('map-time').textContent = '当前时间：' + timeLabel();
  }

  function renderMapList() {
    var list = $('map-list');
    list.innerHTML = '';
    LOCS.forEach(function (loc, i) {
      var card = document.createElement('div');
      var cleared = !!state.cleared[loc.id];
      var unlocked = isUnlocked(loc.id);
      card.className = 'loc-card' + (cleared ? ' done' : '') + (unlocked ? '' : ' locked');
      var badge = cleared ? '可重访' : '';
      card.innerHTML = '<div class="lc-name">' + loc.name + '</div>' +
        (badge ? '<div class="lc-badge">' + badge + '</div>' : '') +
        ((loc.note && !cleared) ? '<div class="lc-note">' + loc.note + '</div>' : '');
      // 地点背景图：懒加载 + 异步解码 + 显式尺寸 + 淡入显示
      var img = document.createElement('img');
      img.src = loc.bg;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 320; img.height = 200;
      // 首屏前 3 张提升优先级，让它们最先出来
      if (i < 3) img.fetchPriority = 'high';
      var reveal = function () { img.classList.add('is-loaded'); };
      img.addEventListener('load', reveal);
      img.addEventListener('error', reveal);  // 加载失败也展示，避免永久空白
      card.insertBefore(img, card.firstChild);
      card.addEventListener('click', function () {
        if (!unlocked) { toast('该地点尚未解锁'); return; }
        if (loc.hub) { openOutsideMenu(false); return; }
        enterLocation(loc.id);
      });
      list.appendChild(card);
    });
  }

  // ---------- 校外菜单 ----------
  function openOutsideMenu(isReturning) {
    if (!isWeekend()) {
      if (isReturning) {
        toast('夜尽天明，已至 ' + weekdayLabel() + '，校门重新关闭，你被送回了校园。仅周五、周六、周日可外出。');
        $('overlay-outside').classList.remove('show');
        openMap(false);
      } else {
        toast('校门仅在周五、周六、周日开放出入。今天是 ' + weekdayLabel() + '，暂无法外出。');
      }
      return;
    }
    $('dialog').style.display = 'none';
    $('overlay-status').classList.remove('show');
    renderOutsideMenu();
    $('overlay-outside').classList.add('show');
  }

  function closeOutsideMenu() {
    $('overlay-outside').classList.remove('show');
    openMap(false);
  }

  function renderOutsideMenu() {
    $('outside-title').textContent = '校外 · ' + weekdayLabel();
    var list = $('outside-list');
    list.innerHTML = '';
    OUTSIDE_LOCS.forEach(function (loc) {
      var cleared = !!state.cleared[loc.id];
      var ok = state.level >= loc.req;
      var card = document.createElement('div');
      card.className = 'outside-card' + (cleared ? ' done' : '');
      card.innerHTML =
        '<img src="' + loc.bg + '" alt="">' +
        '<div class="oc-name">' + loc.name + '</div>' +
        (cleared ? '<div class="oc-badge">已探索</div>' : '') +
        '<div class="oc-note">' + loc.note + (ok ? '' : ' · 需 Lv.' + loc.req) + '</div>';
      card.addEventListener('click', function () {
        if (!ok) { toast('前往「' + loc.name + '」需要 Lv.' + loc.req + '。'); return; }
        closeOutsideMenu();
        enterLocation(loc.id);
      });
      list.appendChild(card);
    });
  }

  // ---------- 背包 / 合成 ----------
  function addItem(itemId, qty) {
    state.inv[itemId] = (state.inv[itemId] || 0) + qty;
    if (itemId === 'gushu') state.hasBook = true;
  }
  function consumeItem(itemId, qty) {
    state.inv[itemId] = (state.inv[itemId] || 0) - qty;
    if (state.inv[itemId] <= 0) delete state.inv[itemId];
  }
  function hasMaterials(need) {
    return need.every(function (id) { return (state.inv[id] || 0) > 0; });
  }

  function openBag() {
    renderBag();
    $('overlay-bag').classList.add('show');
  }
  function closeBag() {
    $('overlay-bag').classList.remove('show');
    if (state.giftTarget) { state.giftTarget = null; }
  }

  function getSkillDesc(s) {
    switch (s.kind) {
      case 'strike': return '重击：造成攻击力 ×' + s.val + ' 的伤害' + (s.ignoreDef ? '（无视防御）' : '') + (s.selfDmg ? '，自身反噬 ' + s.selfDmg + ' 点' : '') + (s.debuff ? '，敌方攻击 -' + s.debuff : '');
      case 'flat': return '直接造成 ' + s.val + ' 点伤害（无视防御）';
      case 'heal': return '恢复 ' + s.val + ' 点 HP';
      case 'buff': return '攻击 +' + s.val + '（持续 3 回合）';
      case 'dodge': return '闪避下一次敌方攻击';
      case 'debuff': return '敌方攻击 -' + s.val;
      case 'stun': return '使敌方下一回合无法行动';
      default: return '（无说明）';
    }
  }

  function openStatus() { openProfile('profile', true); }
  function closeStatus() { closeProfile(); }

  function renderStatus() {
    var c = state.char;
    if (!c) return;
    $('p-avatar').src = c.portrait;
    $('p-name').textContent = c.name;
    $('p-sub').textContent = c.tag + ' · Lv.' + state.level;
    var attrs = renderRadar(effectiveStats());
    var bondIds = Object.keys(state.bonds || {});
    var bondsHtml = bondIds.length
      ? bondIds.map(function (id) {
          var ch = charById(id);
          var lv = state.bonds[id];
          var dots = '';
          for (var i = 1; i <= 5; i++) dots += '<i class="' + (i <= lv ? 'on' : '') + '"></i>';
          return '<div class="bond-row"><div class="bond-left"><img src="' + (ch ? ch.portrait : '') + '" alt=""><span>' + (ch ? ch.name : id) + '</span></div><div class="bond-right"><span class="bond-dots">' + dots + '</span><span class="bond-lv">Lv.' + lv + '</span></div></div>';
        }).join('')
      : '<div class="bond-empty">你还没有与他人建立羁绊。多与同伴同行、互相扶持，羁绊会慢慢生长。</div>';
    var next = expNext(state.level);
    var expPct = Math.min(100, Math.round(state.exp / next * 100));
    $('profile-view').innerHTML =
      '<div class="status-header">' +
        '<img class="status-portrait" src="' + c.portrait + '" alt="' + c.name + '">' +
        '<div class="status-info">' +
          '<div class="status-name">' + c.name + '</div>' +
          '<div class="status-tag">' + c.tag + '</div>' +
          '<div class="status-lv">Lv.' + state.level + '　经验 ' + state.exp + ' / ' + next + '</div>' +
          '<div class="status-exp"><i style="width:' + expPct + '%"></i></div>' +
        '</div>' +
      '</div>' +
      '<div class="status-kv">' +
        '<span>HP <b>' + state.hp + '</b>/<b>' + state.maxHp + '</b></span>' +
        '<span>攻击 <b>' + effectiveAtk() + '</b>' + (weaponBonus() ? ' <em class="bonus">+' + weaponBonus() + '</em>' : '') + '</span>' +
        '<span>防御 <b>' + effectiveDef() + '</b>' + (armorBonus() ? ' <em class="bonus">+' + armorBonus() + '</em>' : '') + '</span>' +
        '<span>速度 <b>' + state.spd + '</b></span>' +
        '<span class="dark">黑化 <b>' + state.dark + '</b></span>' +
        '<span>真相碎片 <b>' + fragmentCount() + '/4' + (state.hasTruth ? '（已合成）' : '') + '</b></span>' +
        '<span>古书 <b>' + (state.hasBook ? '已获得' : '未获得') + '</b></span>' +
      '</div>' +
      '<div class="status-section"><h4>属性</h4><div class="attrs">' + attrs + '</div></div>' +
      '<div class="status-section"><h4>技能（两槽）</h4>' +
        '<div class="skill-slot-label">主技能</div>' + skillCardHtml(c.skill) +
        '<div class="skill-slot-label">第二技能槽</div>' + skillCardHtml(state.skill2) +
        '<div class="skill-slot-label">备用技能库</div><div class="equip-list">' + skillPoolHtml() + '</div>' +
      '</div>' +
      '<div class="status-section"><h4>装备</h4>' +
        '<div class="equip-slots"><span>武器</span>' + equipCardHtml('weapon') + '<span>护甲</span>' + equipCardHtml('armor') + '</div>' +
        '<div class="skill-slot-label">装备库</div><div class="equip-list">' + ownedEquipHtml() + '</div>' +
      '</div>' +
      '<div class="status-section"><h4>羁绊</h4><div class="bonds">' + bondsHtml + '</div></div>';
    bindProfileActions();
  }

  function skillCardHtml(sk) {
    if (!sk) return '<div class="skill-card" style="color:var(--muted)">（空）——通关赛格 / 钟楼 / 鼓楼可习得新技能</div>';
    return '<div class="skill-card">' + (sk.img ? '<img class="skill-icon" src="' + sk.img + '" alt="">' : '') + '<b>' + sk.name + '</b> — ' + (sk.desc || getSkillDesc(sk)) + '</div>';
  }

  function equipCardHtml(slot) {
    var id = state.equip[slot];
    var e = id ? EQUIPMENT[id] : null;
    if (!e) return '<div class="equip-card empty">未装备' + (slot === 'weapon' ? '武器' : '护甲') + '</div>';
    return '<div class="equip-card"><img src="' + e.img + '" alt=""><span><b>' + e.name + '</b><div class="equip-desc">' + e.desc + '</div></span>' +
      '<button class="btn ghost equip-btn unequip-btn" data-unequip="' + slot + '">卸下</button></div>';
  }

  function ownedEquipHtml() {
    var all = EQUIP_WEAPONS.concat(EQUIP_ARMORS);
    var rows = '';
    all.forEach(function (id) {
      if (!state.equipOwned[id]) return;
      var e = EQUIPMENT[id];
      var equipped = state.equip[e.slot] === id;
      rows += '<div class="equip-row"><img src="' + e.img + '" alt=""><div class="equip-info"><b>' + e.name + '</b><span>' + e.desc + '</span></div>' +
        (equipped ? '<span class="equip-tag">已装备</span>' : '<button class="btn ghost equip-btn" data-equip="' + id + '">装备</button>') +
        '</div>';
    });
    if (!rows) rows = '<div class="bond-empty">尚未获得装备。探索或战斗获胜时会有机会掉落。</div>';
    return rows;
  }

  function skillPoolHtml() {
    var rows = '';
    state.skillPool.forEach(function (sk, i) {
      rows += '<div class="equip-row"><div class="skill-slot-desc"><b>' + sk.name + '</b><span>' + (sk.desc || getSkillDesc(sk)) + '</span></div>' +
        '<button class="btn ghost equip-btn" data-skill="' + i + '">装备到第二槽</button></div>';
    });
    if (!rows) rows = '<div class="bond-empty">暂无备用技能。通关赛格 / 钟楼 / 鼓楼可习得新技能。</div>';
    return rows;
  }

  function bindProfileActions() {
    var root = $('profile-view');
    var eqs = root.querySelectorAll('[data-equip]');
    for (var i = 0; i < eqs.length; i++) {
      (function (btn) { btn.addEventListener('click', function () { equipItem(btn.getAttribute('data-equip')); }); })(eqs[i]);
    }
    var uns = root.querySelectorAll('[data-unequip]');
    for (var u = 0; u < uns.length; u++) {
      (function (btn) { btn.addEventListener('click', function () { unequipItem(btn.getAttribute('data-unequip')); }); })(uns[u]);
    }
    var sks = root.querySelectorAll('[data-skill]');
    for (var j = 0; j < sks.length; j++) {
      (function (btn) { btn.addEventListener('click', function () { equipSkillFromPool(parseInt(btn.getAttribute('data-skill'), 10)); }); })(sks[j]);
    }
  }

  function equipItem(id) {
    var e = EQUIPMENT[id];
    if (!e || !state.equipOwned[id]) return;
    state.equip[e.slot] = id;
    toast('已装备「' + e.name + '」');
    renderStatus();
    saveProgress(true);
  }

  function unequipItem(slot) {
    var id = state.equip[slot];
    if (!id) return;
    var e = EQUIPMENT[id];
    state.equip[slot] = null;
    toast('已卸下「' + e.name + '」');
    renderStatus();
    saveProgress(true);
  }

  function equipSkillFromPool(idx) {
    var sk = state.skillPool[idx];
    if (!sk) return;
    var old = state.skill2;
    state.skill2 = sk;
    state.skillPool.splice(idx, 1);
    if (old) state.skillPool.push(old);
    toast('已将「' + sk.name + '」装备到第二技能槽');
    renderStatus();
    saveProgress(true);
  }

  function renderContactsView() {
    $('profile-contacts-view').innerHTML = renderContactsHtml();
    bindContactCalls($('profile-contacts-view'));
  }

  function renderBag() {
    var giftBar = $('bag-gift-bar');
    if (giftBar) {
      if (state.giftTarget) {
        var tg = charById(state.giftTarget);
        giftBar.style.display = 'flex';
        giftBar.innerHTML = '<span>赠礼给 <b>' + (tg ? tg.name : '') + '</b></span>' +
          '<span class="gift-hint">（药类/材料/攻击道具可提升好感）</span>' +
          '<button class="btn ghost" id="btn-gift-cancel">取消</button>';
        var cancelBtn = giftBar.querySelector('#btn-gift-cancel');
        if (cancelBtn) cancelBtn.addEventListener('click', cancelGift);
      } else {
        giftBar.style.display = 'none';
        giftBar.innerHTML = '';
      }
    }
    var box = $('bag-items');
    box.innerHTML = '';
    var gifting = !!state.giftTarget;
    var ids = Object.keys(state.inv);
    if (ids.length === 0) {
      box.innerHTML = '<div class="bag-item" style="color:var(--muted)">（背包空空如也）</div>';
    }
    ids.forEach(function (id) {
      var it = ITEMS[id];
      var row = document.createElement('div');
      row.className = 'bag-item';
      var usable = (it.type === 'heal' || it.type === 'calm');
      var giftVal = GIFT_VALUES[it.type] || 0;
      var giftable = gifting && giftVal > 0;
      row.innerHTML =
        '<span class="bi-left"><img class="bi-img" src="' + it.img + '" alt=""><span><span class="bi-n">' + it.name + '</span> <span class="bi-c">×' + state.inv[id] + '</span></span></span>' +
        '<span class="bi-actions">' +
        (usable && !gifting ? '<button class="btn ghost" data-use="' + id + '">使用</button>' : '') +
        (giftable ? '<button class="btn primary" data-gift-item="' + id + '">赠与（好感+' + giftVal + '）</button>' : '') +
        '<span style="color:var(--muted);font-size:0.8rem">' + it.desc + '</span>' +
        '</span>';
      box.appendChild(row);
    });
    var useBtns = box.querySelectorAll('[data-use]');
    for (var i = 0; i < useBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { useItemOutOfBattle(btn.getAttribute('data-use')); });
      })(useBtns[i]);
    }
    var giftBtns = box.querySelectorAll('[data-gift-item]');
    for (var g = 0; g < giftBtns.length; g++) {
      (function (btn) {
        btn.addEventListener('click', function () { giftItem(btn.getAttribute('data-gift-item')); });
      })(giftBtns[g]);
    }

    var cl = $('craft-list');
    cl.innerHTML = '';
    RECIPES.forEach(function (r) {
      var out = ITEMS[r.out];
      var can = hasMaterials(r.need);
      var needTxt = r.need.map(function (id) { return ITEMS[id].name + ' ×1（拥有 ' + (state.inv[id] || 0) + '）'; }).join(' + ');
      var row = document.createElement('div');
      row.className = 'craft-item';
      row.innerHTML =
        '<span class="bi-left"><img class="bi-img" src="' + out.img + '" alt=""><span><span class="bi-n">' + out.name + '</span><div class="req">' + needTxt + ' → ' + out.desc + '</div></span></span>' +
        '<button class="btn ' + (can ? 'primary' : 'ghost') + '" data-craft="' + r.out + '" ' + (can ? '' : 'disabled') + '>合成</button>';
      cl.appendChild(row);
    });
    var craftBtns = cl.querySelectorAll('[data-craft]');
    for (var j = 0; j < craftBtns.length; j++) {
      (function (btn) {
        btn.addEventListener('click', function () { doCraft(btn.getAttribute('data-craft')); });
      })(craftBtns[j]);
    }
  }

  function useItemOutOfBattle(itemId) {
    var it = ITEMS[itemId];
    if (it.type !== 'heal' && it.type !== 'calm') return;
    if (it.type === 'heal') {
      playSound('heal');
      state.hp = Math.min(state.maxHp, state.hp + it.val);
      consumeItem(itemId, 1);
      syncTopbar();
      toast('使用了「' + it.name + '」，HP +' + it.val);
    } else if (it.type === 'calm') {
      playSound('heal');
      state.dark = Math.max(0, state.dark - it.val);
      consumeItem(itemId, 1);
      syncTopbar();
      toast('使用了「' + it.name + '」，黑化值 -' + it.val);
    }
    renderBag();
    saveProgress(true);
  }

  function doCraft(outId) {
    var recipe = null;
    RECIPES.forEach(function (r) { if (r.out === outId) recipe = r; });
    if (!recipe || !hasMaterials(recipe.need)) return;
    recipe.need.forEach(function (id) { consumeItem(id, 1); });
    addItem(outId, 1);
    playSound('craft');
    toast('合成成功：' + ITEMS[outId].name + ' ×1');
    renderBag();
    saveProgress(true);
    // 若正处于合成教学，合成即推进剧情
    var cur = state.queue[state.stepIdx];
    if (cur && cur.type === 'craftGate') {
      closeBag();
      advanceStep();
    }
  }

  // ---------- 超市商店 ----------
  function renderShop(s) {
    $('dialog').style.display = 'none';
    openShop();
  }
  function openShop() {
    renderShopList();
    renderJob();
    $('overlay-shop').classList.add('show');
  }
  function closeShop(advance) {
    $('overlay-shop').classList.remove('show');
    if (advance) advanceStep();
  }
  function renderShopList() {
    $('shop-coins').textContent = state.coins;
    var box = $('shop-items');
    box.innerHTML = '';
    SHOP_ITEMS.forEach(function (sh) {
      var it = ITEMS[sh.item];
      var row = document.createElement('div');
      row.className = 'bag-item';
      var afford = state.coins >= sh.price;
      row.innerHTML =
        '<span class="bi-left"><img class="bi-img" src="' + it.img + '" alt=""><span><span class="bi-n">' + it.name + '</span> <span class="bi-c">' + it.desc + '</span></span></span>' +
        '<span class="bi-actions"><button class="btn ' + (afford ? 'primary' : 'ghost') + '" data-buy="' + sh.item + '" data-price="' + sh.price + '" ' + (afford ? '' : 'disabled') + '>购买 ' + sh.price + ' 金币</button></span>';
      box.appendChild(row);
    });
    var btns = box.querySelectorAll('[data-buy]');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { buyShopItem(btn.getAttribute('data-buy'), parseInt(btn.getAttribute('data-price'), 10)); });
      })(btns[i]);
    }
  }
  function buyShopItem(itemId, price) {
    if (state.coins < price) { toast('金币不足。'); return; }
    state.coins -= price;
    addItem(itemId, 1);
    playSound('pickup');
    toast('购买成功：' + ITEMS[itemId].name + ' ×1');
    syncTopbar();
    renderShopList();
    saveProgress(true);
  }

  // ---------- 兼职打工（超市 · 对账赚钱）----------
  var JOB_REWARD = 25;   // 兼职答对奖励金币

  function jobAvailable() { return state.jobDay !== state.day; }

  function renderJob() {
    var box = $('job-box');
    if (!box) return;
    if (!jobAvailable()) {
      box.innerHTML = '<div class="job-done">今天已经打过工了，明天再来吧。</div>';
      return;
    }
    if (state.jobPending) {
      var p = state.jobPending;
      box.innerHTML =
        '<div class="job-q">' + p.question + '</div>' +
        '<div class="job-hint">提示：' + p.hint + '</div>' +
        '<div class="puzzle-form"><input type="text" id="job-input" inputmode="numeric" placeholder="输入数字"><button class="btn primary" id="job-submit">确认</button></div>' +
        '<div class="job-reward">工钱 ' + JOB_REWARD + ' 金币 · 答错可重试</div>';
      var inp = box.querySelector('#job-input');
      var btn = box.querySelector('#job-submit');
      function submit() {
        if (String(inp.value).trim() === String(p.answer)) {
          state.coins = (state.coins || 0) + JOB_REWARD;
          state.jobDay = state.day;
          state.jobPending = null;
          playSound('exp');
          toast('对账无误！店主付给你 ' + JOB_REWARD + ' 金币。');
          syncTopbar();
          renderShopList();
          renderJob();
          saveProgress(true);
        } else {
          playSound('fail');
          toast('算错了，再核一遍。');
          inp.value = '';
        }
      }
      btn.addEventListener('click', submit);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    } else {
      box.innerHTML =
        '<div class="job-desc">帮店主对账、理货，可以挣点零花钱。答对一道算数题即可领取工钱。</div>' +
        '<button class="btn primary" id="btn-job-start">开始兼职（对账）</button>' +
        '<div class="job-reward">工钱 ' + JOB_REWARD + ' 金币 · 每日限一次</div>';
      var startBtn = box.querySelector('#btn-job-start');
      startBtn.addEventListener('click', function () {
        playSound('select');
        var bank = PUZZLE_BANK.calc;
        state.jobPending = bank[Math.floor(Math.random() * bank.length)];
        renderJob();
      });
    }
  }

  // ---------- 战斗 ----------
  function calcDmg(atk, def) { return Math.max(1, Math.round(atk - def / 2)); }

  function startBattle(enemyId, isDarkWave) {
    playSound('battleStart');
    playBgm(isDarkWave ? 'dark' : 'battle');
    var pl = state.char;
    var enemy;
    var wild = false;
    var expReward = 90;
    if (enemyId && ENEMIES[enemyId]) {
      var e = ENEMIES[enemyId];
      enemy = { id: e.pid, name: e.name, hp: e.hp, maxHp: e.hp, atk: e.atk, def: e.def, skill: e.skill, img: e.img };
      if (WILD_MOBS.indexOf(enemyId) >= 0) { wild = true; expReward = 50; }
      if (enemyId === 'wave') { isDarkWave = true; }
    } else {
      enemy = (pl.id === 'baoshixu')
        ? { id: 'wujiayi', name: '吴佳怡', hp: 135, maxHp: 135, atk: 25, def: 9, skill: '力大无穷·碎地' }
        : { id: 'baoshixu', name: '鲍施序', hp: 130, maxHp: 130, atk: 24, def: 8, skill: '精准点杀' };
    }
    enemy.hp = Math.round(enemy.hp * (1 + (save.cycles - 1) * 0.25));
    enemy.maxHp = enemy.hp;
    enemy.atk = Math.round(enemy.atk * (1 + (save.cycles - 1) * 0.15));
    var escapable = true, escapeChance = wild ? 0.7 : 0.4;
    if (isDarkWave || enemyId === 'sovereign') { escapable = false; escapeChance = 0; }
    var isSovereign = (enemyId === 'sovereign');
    state.battle = {
      player: { hp: state.hp, maxHp: state.maxHp, atk: effectiveAtk(), def: effectiveDef() },
      enemy: { name: enemy.name, hp: enemy.hp, maxHp: enemy.maxHp, atk: enemy.atk, def: enemy.def, skill: enemy.skill },
      buffAtk: 0, buffTurns: 0, enemyAtkDebuff: 0, dodgeNext: false, enemyStunned: false,
      enemyUsedSkill: false, over: false, wild: wild, expReward: expReward,
      isDarkWave: !!isDarkWave, assistUsed: false, escapable: escapable, escapeChance: escapeChance,
      boss: isSovereign, phase: isSovereign ? 1 : 0, phase2: isSovereign ? ENEMIES.sovereign2 : null, bossTurns: 0
    };
    state.gymWon = false;
    showScreen('screen-battle');
    $('player-img').src = pl.portrait;
    $('player-name').textContent = pl.name;
    $('enemy-img').src = enemy.img || portrait(enemy.id);
    $('enemy-img').classList.remove('boss-form2');
    $('enemy-name').textContent = enemy.name;
    logClear();
    log('战斗开始！');
    if (isSovereign) log('团委书记罗婷挡在出口前——她要以「思想教育」之名，裁决你是否还配得上「人」这个字。', 'hit');
    if (isDarkWave) log('黑化值满溢——十七名觉醒者群起而攻，将你团团围住！', 'hit');
    syncBattleUI();
    if (state.spd >= 9) { renderBattleActions('main'); }
    else { log(enemy.name + '速度更快，先手！', 'hit'); enemyTurn(); }
  }

  function log(txt, cls) {
    var box = $('battle-log');
    var div = document.createElement('div');
    if (cls) div.className = 'log-' + cls;
    div.textContent = txt;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }
  function logClear() { $('battle-log').innerHTML = ''; }

  function syncBattleUI() {
    var b = state.battle;
    setHpBar('player', b.player.hp, b.player.maxHp);
    setHpBar('enemy', b.enemy.hp, b.enemy.maxHp);
    $('player-hp').textContent = b.player.hp + ' / ' + b.player.maxHp;
    $('enemy-hp').textContent = b.enemy.hp + ' / ' + b.enemy.maxHp;
    var buffTxt = [];
    if (b.buffAtk > 0) buffTxt.push('攻+' + b.buffAtk);
    if (b.enemyAtkDebuff > 0) buffTxt.push('敌攻-' + b.enemyAtkDebuff);
    if (b.dodgeNext) buffTxt.push('闪避就绪');
    if (b.enemyStunned) buffTxt.push('敌将跳过回合');
    $('player-buff').textContent = buffTxt.join(' · ');
  }

  function setHpBar(which, hp, maxHp) {
    var pct = Math.max(0, Math.round(hp / maxHp * 100));
    var fill = $(which + '-hpfill');
    fill.style.width = pct + '%';
    fill.classList.toggle('low', pct <= 30);
  }

  function renderBattleActions(mode) {
    var box = $('battle-actions');
    box.innerHTML = '';
    if (mode === 'main') {
      addBattleBtn(box, '普通攻击', function () { playerAttack(); });
      addBattleBtn(box, '技能1：' + state.skill.name, function () { castSkill(state.skill, state.skill.name); });
      if (state.skill2) {
        addBattleBtn(box, '技能2：' + state.skill2.name, function () { castSkill(state.skill2, state.skill2.name); });
      }
      var items = battleItems();
      var itemBtn = addBattleBtn(box, '道具', function () { renderBattleActions('items'); });
      if (items.length === 0) itemBtn.disabled = true;
      var helper = bestAssistant();
      if (helper && !state.battle.assistUsed) {
        addBattleBtn(box, '求助 · ' + helper.name, function () { assistantStrike(); });
      }
      if (state.battle.escapable) {
        var escBtn = addBattleBtn(box, '逃脱', tryEscape);
        escBtn.className = 'btn danger';
      }
    } else if (mode === 'items') {
      var its = battleItems();
      its.forEach(function (id) {
        var it = ITEMS[id];
        addBattleBtn(box, it.name + ' ×' + state.inv[id], function () { playerUseItem(id); });
      });
      addBattleBtn(box, '← 返回', function () { renderBattleActions('main'); });
    }
  }

  function addBattleBtn(box, label, fn) {
    var b = document.createElement('button');
    b.className = 'btn ghost';
    b.textContent = label;
    b.addEventListener('click', fn);
    box.appendChild(b);
    return b;
  }

  function battleItems() {
    return Object.keys(state.inv).filter(function (id) {
      var t = ITEMS[id].type;
      return (t === 'heal' || t === 'damage') && state.inv[id] > 0;
    });
  }

  function playerAttack() {
    var b = state.battle;
    if (b.over) return;
    playSound('attack');
    var atk = b.player.atk + b.buffAtk;
    var dmg = calcDmg(atk, b.enemy.def);
    b.enemy.hp -= dmg;
    log($('player-name').textContent + ' 攻击，造成 ' + dmg + ' 点伤害', 'hit');
    afterPlayerAction();
  }

  function castSkill(sk, label) {
    var b = state.battle;
    if (b.over) return;
    playSound('skill');
    var dmg;
    var g = 1 + (state.level - 1) * 0.08;
    switch (sk.kind) {
      case 'strike':
        dmg = Math.max(1, Math.round((state.atk + b.buffAtk) * sk.val * g - (sk.ignoreDef ? 0 : b.enemy.def / 2)));
        b.enemy.hp -= dmg;
        log('发动「' + label + '」，造成 ' + dmg + ' 点伤害' + (sk.ignoreDef ? '（无视防御）' : ''), sk.ignoreDef ? 'gold' : 'hit');
        if (sk.selfDmg) { b.player.hp = Math.max(1, b.player.hp - sk.selfDmg); log('代价：自身受到 ' + sk.selfDmg + ' 点反馈伤害', 'hit'); }
        if (sk.debuff) { b.enemyAtkDebuff += sk.debuff; log('敌方攻击 -' + sk.debuff, 'gold'); }
        break;
      case 'flat':
        dmg = Math.round(sk.val * g);
        b.enemy.hp -= dmg;
        log('发动「' + label + '」，造成 ' + dmg + ' 点伤害（无视防御）', 'gold');
        break;
      case 'heal':
        var healV = Math.round(sk.val * g);
        b.player.hp = Math.min(b.player.maxHp, b.player.hp + healV);
        log('发动「' + label + '」，恢复 ' + healV + ' 点 HP', 'good');
        break;
      case 'buff':
        var buffV = Math.round(sk.val * g);
        b.buffAtk += buffV; b.buffTurns = 3;
        log('发动「' + label + '」，攻击 +' + buffV + '（3 回合）', 'gold');
        break;
      case 'dodge':
        b.dodgeNext = true;
        log('发动「' + label + '」，下一次敌方攻击将被闪避', 'good');
        break;
      case 'debuff':
        var debV = Math.round(sk.val * g);
        b.enemyAtkDebuff += debV;
        log('发动「' + label + '」，敌方攻击 -' + debV, 'gold');
        break;
      case 'stun':
        b.enemyStunned = true;
        log('发动「' + label + '」，敌方下一回合无法行动', 'gold');
        break;
    }
    afterPlayerAction();
  }

  function bestAssistant() {
    var best = null;
    Object.keys(state.affinity || {}).forEach(function (id) {
      if (id === state.char.id) return;
      if (!state.met[id]) return;
      var a = state.affinity[id] || 0;
      if (a >= ASSIST_THRESHOLD) {
        if (!best || a > best.a) best = { id: id, name: charById(id).name, a: a };
      }
    });
    return best;
  }

  function assistantStrike() {
    var b = state.battle;
    if (b.over || b.assistUsed) return;
    var h = bestAssistant();
    if (!h) return;
    b.assistUsed = true;
    playSound('assist');
    var dmg = Math.max(18, Math.round(20 + h.a * 0.5));
    b.enemy.hp -= dmg;
    log('「' + h.name + '」闻讯赶来相助，合力造成 ' + dmg + ' 点伤害！', 'gold');
    afterPlayerAction();
  }

  function playerUseItem(id) {
    var b = state.battle;
    var it = ITEMS[id];
    if (b.over || (state.inv[id] || 0) <= 0) return;
    if (it.type === 'heal') {
      playSound('heal');
      b.player.hp = Math.min(b.player.maxHp, b.player.hp + it.val);
      log('使用「' + it.name + '」，恢复 ' + it.val + ' 点 HP', 'good');
    } else if (it.type === 'damage') {
      playSound('attack');
      b.enemy.hp -= it.val;
      log('投掷「' + it.name + '」，造成 ' + it.val + ' 点伤害', 'hit');
    }
    consumeItem(id, 1);
    afterPlayerAction();
  }

  function afterPlayerAction() {
    var b = state.battle;
    if (b.buffTurns > 0) { b.buffTurns--; if (b.buffTurns === 0) b.buffAtk = 0; }
    syncBattleUI();
    if (b.enemy.hp <= 0) {
      if (b.phase === 1 && b.phase2) { b.enemy.hp = 0; syncBattleUI(); enterBossPhase2(); renderBattleActions('main'); return; }
      b.enemy.hp = 0; syncBattleUI(); finishBattle(true); return;
    }
    enemyTurn();
  }

  function enterBossPhase2() {
    var b = state.battle;
    b.phase = 2;
    var e2 = b.phase2;
    var hp2 = Math.round(e2.hp * (1 + (save.cycles - 1) * 0.25));
    b.enemy.name = e2.name;
    b.enemy.hp = hp2;
    b.enemy.maxHp = hp2;
    b.enemy.atk = Math.round(e2.atk * (1 + (save.cycles - 1) * 0.15));
    b.enemy.def = e2.def;
    b.enemy.skill = e2.skill;
    b.enemyUsedSkill = false;
    b.bossTurns = 0;
    $('enemy-name').textContent = e2.name;
    $('enemy-img').src = portrait(e2.pid);
    $('enemy-img').classList.add('boss-form2');
    playSound('scare');
    playBgm('dark');
    b.player.hp = Math.min(b.player.maxHp, b.player.hp + 30);
    log('罗婷的身体扭曲、膨胀，化作一团漆黑的阴影——她的真身，终于显露！', 'hit');
    log('「冥婚血祭」——她要吞噬你的生命，来喂养这场永不落幕的轮回！', 'hit');
    log('你屏住呼吸稳住心神，HP 恢复了 30 点。', 'good');
    syncBattleUI();
  }

  function enemyTurn() {
    var b = state.battle;
    var nm = b.enemy.name;
    if (b.over) return;
    syncBattleUI();
    if (b.enemyStunned) {
      b.enemyStunned = false;
      log(nm + '被控，跳过了这一回合！', 'gold');
      renderBattleActions('main');
      return;
    }
    if (b.dodgeNext) {
      b.dodgeNext = false;
      log('你预判了攻击，闪避了！', 'good');
    } else if (b.boss) {
      bossAttack();
    } else {
      var useSkill = b.enemy.hp < b.enemy.maxHp * 0.5 && !b.enemyUsedSkill;
      if (useSkill) {
        b.enemyUsedSkill = true;
        var d1 = 26;
        b.player.hp -= d1;
        playSound('hit', 0.2);
        log(nm + '发动「' + b.enemy.skill + '」，造成 ' + d1 + ' 点伤害', 'hit');
      } else {
        var effAtk = Math.max(1, b.enemy.atk - b.enemyAtkDebuff);
        var d2 = calcDmg(effAtk, b.player.def);
        b.player.hp -= d2;
        playSound('hit', 0.2);
        log(nm + '攻击，造成 ' + d2 + ' 点伤害', 'hit');
      }
    }
    syncBattleUI();
    if (b.player.hp <= 0) { b.player.hp = 0; syncBattleUI(); finishBattle(false); return; }
    renderBattleActions('main');
  }

  function bossAttack() {
    var b = state.battle;
    var nm = b.enemy.name;
    b.bossTurns = (b.bossTurns || 0) + 1;
    var effAtk = Math.max(1, b.enemy.atk - b.enemyAtkDebuff);
    var d;
    if (b.phase === 1) {
      // 第一阶段（人形）：规整进攻；血量低于一半时发动「绝对服从」重压
      if (b.enemy.hp < b.enemy.maxHp * 0.5 && !b.enemyUsedSkill) {
        b.enemyUsedSkill = true;
        d = 40;
        b.player.hp -= d;
        playSound('hit', 0.2);
        log(nm + '发动「' + b.enemy.skill + '」，不容置疑的威压砸下，造成 ' + d + ' 点伤害', 'hit');
      } else {
        d = calcDmg(effAtk, b.player.def);
        b.player.hp -= d;
        playSound('hit', 0.2);
        log(nm + '挥出规整而精准的一击，造成 ' + d + ' 点伤害', 'hit');
      }
    } else {
      // 第二阶段（黑化真身）：每三回合「冥婚血祭」吸血，夹杂双连击与黑影暴起
      if (b.bossTurns % 3 === 0) {
        d = 34;
        var heal = 22;
        b.player.hp -= d;
        b.enemy.hp = Math.min(b.enemy.maxHp, b.enemy.hp + heal);
        playSound('dark');
        log(nm + '发动「' + b.enemy.skill + '」，抽取你的生命造成 ' + d + ' 点伤害，并恢复自身 ' + heal + ' 点 HP！', 'hit');
      } else if (b.bossTurns % 3 === 2) {
        d = calcDmg(Math.round(effAtk * 0.75), b.player.def) + calcDmg(Math.round(effAtk * 0.75), b.player.def);
        b.player.hp -= d;
        playSound('hit', 0.2);
        log(nm + '的阴影化作无数只手，接连两次重击，共造成 ' + d + ' 点伤害！', 'hit');
      } else {
        d = calcDmg(effAtk, b.player.def);
        b.player.hp -= d;
        playSound('hit', 0.2);
        log(nm + '的黑影暴起，造成 ' + d + ' 点伤害', 'hit');
      }
    }
  }

  function tryEscape() {
    var b = state.battle;
    if (b.over) return;
    if (!b.escapable) { log('这场战斗无法逃脱！', 'hit'); return; }
    playSound('click');
    if (Math.random() < b.escapeChance) {
      b.over = true;
      state.hp = b.player.hp;
      syncTopbar();
      log('你瞅准空隙，成功逃离了战场！', 'good');
      setTimeout(function () {
        showScreen('screen-game');
        playBgm('explore');
        $('dialog').style.display = 'none';
        state.queue = [];
        state.stepIdx = 0;
        openMap(false);
        saveProgress(true);
      }, 700);
    } else {
      log('你试图逃脱，却被拦住了！', 'hit');
      afterPlayerAction();
    }
  }

  function finishBattle(win) {
    var b = state.battle;
    b.over = true;
    state.hp = b.player.hp;
    syncTopbar();
    if (win) {
      playSound('victory');
      log('——胜利！——', 'good');
      state.gymWon = true;
      var rwd = b.expReward || 90;
      if (b.boss) {
        rwd = 160;
        log('你击溃了罗婷的黑化真身——试炼的幕后组织者，终于倒下了。', 'gold');
      }
      log('获得 ' + rwd + ' 点经验', 'gold');
      gainExp(rwd);
      var coinGain = b.wild ? 12 : (b.boss ? 50 : 20);
      state.coins = (state.coins || 0) + coinGain;
      log('获得 ' + coinGain + ' 金币', 'gold');
      syncTopbar();
      if (b.wild) { log('小野怪被击倒了，它掉落了些战利品……', 'hit'); randomEquipDrop(); }
      setTimeout(function () {
        showScreen('screen-game');
        $('dialog').style.display = 'flex';
        playBgm('explore');
        advanceStep();
      }, 900);
    } else {
      playSound('defeat');
      log('你被击败了……', 'hit');
      setTimeout(function () {
        showEnding(false, '试炼失败', '你在战斗中倒了下去。意识消散前，你似乎听见了低语——「还不够，再来一次。」', true);
      }, 900);
    }
  }

  // ---------- 结局 ----------
  function renderEnding() {
    var c = state.char;
    var good = state.dark < 30 || (state.hasBook && state.dark < 45) || (state.hasTruth && state.dark < 60);
    if (state.hasTruth) {
      // 集齐真相碎片并合成「最终真相」：揭示试炼真正的答案
      showEnding(true, '真相结局 · 试炼的答案',
        '你拼出了完整的真相：所谓「幸存者试炼」，不过是同一场冥婚的轮回。团委书记罗婷把十七名觉醒者摆进喜堂当活供，用你们的执念喂养黑化——而黑化，正是她维持结界的力量。你带着这份真相走到了终点，没有变成怪物，也亲手撕碎了这场轮回。校门在你身后，第一次真正地打开了。', false);
    } else if (good) {
      showEnding(true, '好结局 · ' + c.goodEnding.title, c.goodEnding.text, false);
    } else {
      showEnding(false, '坏结局 · ' + c.badEnding.title, c.badEnding.text, false);
    }
  }

  function showEnding(good, title, text, defeat) {
    playBgm('ending');
    clearProgress(); // 本局已结束，进度存档不再可用
    var tag = $('ending-tag');
    tag.textContent = defeat ? '试炼失败' : (state.hasTruth ? '真相结局' : (good ? '唯一好结局' : '坏结局'));
    tag.className = good ? 'tag-good' : 'tag-bad';
    $('ending-title').textContent = title;
    $('ending-text').textContent = text;
    var c = state.char;
    $('ending-meta').textContent =
      '角色：' + (c ? c.name : '—') +
      ' ｜ 黑化值：' + state.dark +
      ' ｜ 真相碎片：' + fragmentCount() + '/4' + (state.hasTruth ? '（已合成最终真相）' : '') +
      ' ｜ 周目：' + save.cycles;
    if (c) recordEnding(c.id, defeat ? 'defeat' : (good ? 'good' : 'bad'));
    $('overlay-ending').classList.add('show');
  }

  function recordEnding(charId, outcome) {
    var rank = { defeat: 0, bad: 1, good: 2 };
    var cur = save.endings[charId];
    if (!cur || rank[outcome] > rank[cur]) save.endings[charId] = outcome;
    persistSave();
  }

  function galleryCleared() { return Object.keys(save.endings).length; }
  function galleryCount(outcome) {
    var n = 0;
    for (var k in save.endings) if (save.endings[k] === outcome) n++;
    return n;
  }

  var ACHIEVEMENTS = [
    { name: '初露锋芒', desc: '首次通过任意角色的试炼', done: function () { return galleryCleared() >= 1; } },
    { name: '唯一好结局', desc: '首次达成「唯一好结局」', done: function () { return galleryCount('good') >= 1; } },
    { name: '身经百战', desc: '累计通关 5 名角色', done: function () { return galleryCleared() >= 5; } },
    { name: '孤岛幸存者', desc: '累计通关 10 名角色', done: function () { return galleryCleared() >= 10; } },
    { name: '群像', desc: '17 名角色全部通关', done: function () { return galleryCleared() >= 17; } },
    { name: '全员救赎', desc: '17 名角色全部达成好结局', done: function () { return galleryCount('good') >= 17; } },
    { name: '轮回者', desc: '抵达第 3 周目', done: function () { return save.cycles >= 3; } },
    { name: '永劫轮回', desc: '抵达第 5 周目', done: function () { return save.cycles >= 5; } }
  ];

  function renderGallery() {
    var grid = $('gallery-grid');
    grid.innerHTML = '';
    CHARACTERS.forEach(function (c) {
      var e = save.endings[c.id];
      var st = !e ? '未解锁' : (e === 'good' ? '好结局' : (e === 'bad' ? '坏结局' : '败北'));
      var div = document.createElement('div');
      div.className = 'gal-card' + (e === 'good' ? ' good' : (e ? ' bad' : ''));
      div.innerHTML = '<img src="' + c.portrait + '" alt=""><div class="gal-nm">' + c.name + '</div><div class="gal-st">' + st + '</div>';
      grid.appendChild(div);
    });
    $('gal-stat').textContent = '周目：' + save.cycles + ' ｜ 通关角色：' + galleryCleared() + '/17 ｜ 好结局：' + galleryCount('good') + '/17';
    var box = $('achievements');
    box.innerHTML = '';
    ACHIEVEMENTS.forEach(function (a) {
      var d = a.done();
      var div = document.createElement('div');
      div.className = 'ach' + (d ? ' done' : '');
      div.innerHTML = '<b>' + (d ? '✓ ' : '○ ') + a.name + '</b> — ' + a.desc;
      box.appendChild(div);
    });
  }

  function openGallery() {
    renderGallery();
    $('overlay-gallery').classList.add('show');
  }
  function closeGallery() {
    $('overlay-gallery').classList.remove('show');
  }

  // ---------- 个人剧本 · 羁绊图鉴 ----------
  var bondsChar = null;
  function pairsFor(charId) {
    var list = [];
    var all = window.BOND_PAIRS || [];
    for (var i = 0; i < all.length; i++) {
      if (all[i].a === charId || all[i].b === charId) list.push(all[i]);
    }
    return list;
  }
  function pairKey(a, b) { return [a, b].sort().join('|'); }
  function bondListHtml(charId) {
    var c = charById(charId);
    var pairs = pairsFor(charId);
    var html = '<div class="bond-list-head">' + (c ? c.name : '') + ' 的个人剧本（' + pairs.length + ' 条）</div>';
    pairs.forEach(function (p) {
      var otherId = p.a === charId ? p.b : p.a;
      var other = charById(otherId);
      var met = state.met && state.met[otherId];
      html += '<div class="bond-list-item" data-key="' + pairKey(p.a, p.b) + '">' +
        '<img src="' + (other ? other.portrait : '') + '" alt="">' +
        '<div class="bli-info"><b>' + (other ? other.name : '?') + (met ? '<em class="met">已结识</em>' : '') + '</b><span>' + p.title + '</span></div>' +
        '<em>阅读 ›</em></div>';
    });
    return html;
  }
  function openBonds(charId) {
    bondsChar = charId || (state.char && state.char.id) || (CHARACTERS.length ? CHARACTERS[0].id : null);
    renderBondsBrowse();
    $('overlay-bonds').classList.add('show');
  }
  function closeBonds() { $('overlay-bonds').classList.remove('show'); }
  function renderBondsBrowse() {
    $('bonds-title').textContent = '个人剧本 · 羁绊图鉴';
    var html = '<div class="bonds-grid">';
    CHARACTERS.forEach(function (c) {
      html += '<div class="bond-char-card' + (c.id === bondsChar ? ' sel' : '') + '" data-id="' + c.id + '">' +
        '<img src="' + c.portrait + '" alt=""><span>' + c.name + '</span></div>';
    });
    html += '</div><div class="bond-list" id="bond-list">' + bondListHtml(bondsChar) + '</div>';
    $('bonds-body').innerHTML = html;
    var cards = document.querySelectorAll('#overlay-bonds .bond-char-card');
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        card.addEventListener('click', function () {
          bondsChar = card.getAttribute('data-id');
          renderBondsBrowse();
        });
      })(cards[i]);
    }
    bindBondListItems();
  }
  function bindBondListItems() {
    var items = document.querySelectorAll('#overlay-bonds .bond-list-item');
    for (var i = 0; i < items.length; i++) {
      (function (it) {
        it.addEventListener('click', function () { openBondScene(it.getAttribute('data-key')); });
      })(items[i]);
    }
  }
  function openBondScene(key) {
    var story = (window.BOND_STORIES || {})[key];
    if (!story) return;
    var a = charById(story.a), b = charById(story.b);
    var html = '<div class="bond-scene">' +
      '<button class="btn ghost bond-back" id="bond-back">← 返回列表</button>' +
      '<div class="bond-scene-head">' +
        '<img src="' + (a ? a.portrait : '') + '" alt=""><img src="' + (b ? b.portrait : '') + '" alt="">' +
        '<div><b>' + (a ? a.name : story.a) + ' × ' + (b ? b.name : story.b) + '</b><span>' + story.title + '</span></div>' +
      '</div>';
    story.lines.forEach(function (ln) {
      html += '<div class="bond-line"><span class="bond-line-name">' + ln.n + '</span><p>' + ln.t + '</p></div>';
    });
    html += '</div>';
    $('bonds-title').textContent = (a ? a.name : '') + ' × ' + (b ? b.name : '');
    $('bonds-body').innerHTML = html;
    $('bond-back').addEventListener('click', renderBondsBrowse);
  }
  function renderBondsProfile() {
    var c = state.char;
    var view = $('profile-bonds-view');
    if (!c || !view) return;
    view.innerHTML = '<div class="map-title">个人剧本</div>' +
      '<div class="map-desc">' + c.name + ' 与其他十六位觉醒者的独立剧情线，覆盖互动、对话与背景关系。点击阅读。</div>' +
      '<div class="bond-list">' + bondListHtml(c.id) + '</div>';
    var items = view.querySelectorAll('.bond-list-item');
    for (var i = 0; i < items.length; i++) {
      (function (it) {
        it.addEventListener('click', function () {
          bondsChar = c.id;
          $('overlay-bonds').classList.add('show');
          openBondScene(it.getAttribute('data-key'));
        });
      })(items[i]);
    }
  }

  function newGamePlus() {
    save.cycles += 1;
    persistSave();
    $('overlay-ending').classList.remove('show');
    $('overlay-bag').classList.remove('show');
    $('overlay-gallery').classList.remove('show');
    showScreen('screen-select');
    renderSelect();
    playBgm('title');
    toast('进入第 ' + save.cycles + ' 周目：敌人将更加强大');
  }

  // ---------- 通讯录（整合进角色状态页）----------
  function canCall(id) { return state.callLog[id] !== state.day; }
  function markCalled(id) { state.callLog[id] = state.day; }
  function infoHint(id) {
    return { doctor: '前往「医院」可结识', officer: '前往「警察局」可结识', fire: '前往「消防局」可结识' }[id] || '尚未结识';
  }

  function renderContactsHtml() {
    var html = '<div class="contact-sec-title">应急服务 · 前往对应地点可结识</div>';
    Object.keys(SERVICES).forEach(function (id) {
      var svc = SERVICES[id];
      var has = !!state.contacts[id];
      var act = has
        ? '<button class="btn ' + (canCall(id) ? 'primary' : 'ghost') + '" data-call="' + id + '" ' + (canCall(id) ? '' : 'disabled') + '>' + (canCall(id) ? '通话' : '今日已通') + '</button>'
        : '<span class="lock-hint">' + infoHint(id) + '</span>';
      html += '<div class="contact-row' + (has ? '' : ' locked') + '">' +
        '<img class="contact-avatar" src="' + svc.portrait + '" alt="">' +
        '<div class="contact-info"><div class="contact-name">' + svc.name + '</div>' +
        '<div class="contact-role">' + svc.title + '</div>' +
        '<div class="contact-desc">' + svc.helpDesc + '</div></div>' +
        '<div class="contact-act">' + act + '</div></div>';
    });

    html += '<div class="contact-sec-title">同伴 · 首次对话后加入，赠礼可提升好感</div>';
    CHARACTERS.forEach(function (ch) {
      if (ch.id === state.char.id) return;
      var met = !!state.met[ch.id];
      if (!met) {
        html += '<div class="contact-row locked">' +
          '<img class="contact-avatar" src="' + ch.portrait + '" alt="">' +
          '<div class="contact-info"><div class="contact-name">' + ch.name + '</div>' +
          '<div class="contact-role">' + ch.tag + '</div>' +
          '<div class="contact-desc">尚未结识 · 在剧情中与 TA 首次对话后才会加入通讯录</div></div>' +
          '<div class="contact-act"><span class="lock-hint">未结识</span></div></div>';
        return;
      }
      var bond = state.bonds[ch.id] || 0;
      var aff = state.affinity[ch.id] || 0;
      var callBtn = '<button class="btn ' + (canCall(ch.id) ? 'ghost' : '') + '" data-call="' + ch.id + '" ' + (canCall(ch.id) ? '' : 'disabled') + '>' + (canCall(ch.id) ? '通话' : '今日已通') + '</button>';
      var giftBtn = '<button class="btn ghost" data-gift="' + ch.id + '">赠礼</button>';
      var desc = '好感 ' + aff + (bond > 0 ? (' · 羁绊 Lv.' + bond) : '') + (aff >= ASSIST_THRESHOLD ? ' · 已可协助作战' : ' · 赠礼提升好感后可协助作战');
      html += '<div class="contact-row">' +
        '<img class="contact-avatar" src="' + ch.portrait + '" alt="">' +
        '<div class="contact-info"><div class="contact-name">' + ch.name + '</div>' +
        '<div class="contact-role">' + ch.tag + '</div>' +
        '<div class="contact-desc">' + desc + '</div></div>' +
        '<div class="contact-act">' + callBtn + giftBtn + '</div></div>';
    });
    return html;
  }

  function bindContactCalls(root) {
    var btns = root.querySelectorAll('[data-call]');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) { btn.addEventListener('click', function () { callContact(btn.getAttribute('data-call')); }); })(btns[i]);
    }
    var gifts = root.querySelectorAll('[data-gift]');
    for (var j = 0; j < gifts.length; j++) {
      (function (btn) { btn.addEventListener('click', function () { startGift(btn.getAttribute('data-gift')); }); })(gifts[j]);
    }
  }

  function startGift(charId) {
    var ch = charById(charId);
    if (!ch) return;
    state.giftTarget = charId;
    $('overlay-status').classList.remove('show');
    renderBag();
    $('overlay-bag').classList.add('show');
    toast('选择要送给「' + ch.name + '」的物品（不同物品提升的好感不同）');
  }

  function cancelGift() {
    state.giftTarget = null;
    renderBag();
    toast('已取消赠礼');
  }

  function giftItem(itemId) {
    var target = state.giftTarget;
    var ch = charById(target);
    if (!ch || (state.inv[itemId] || 0) <= 0) { toast('无法赠送该物品'); return; }
    var it = ITEMS[itemId];
    var val = GIFT_VALUES[it.type] || 0;
    if (val <= 0) { toast('「' + it.name + '」无法作为礼物'); return; }
    consumeItem(itemId, 1);
    var before = state.affinity[target] || 0;
    state.affinity[target] = Math.min(100, before + val);
    var after = state.affinity[target];
    playSound('gift');
    toast('你把「' + it.name + '」送给了 ' + ch.name + '，好感 +' + val + '（当前 ' + after + '）');
    if (after >= ASSIST_THRESHOLD && before < ASSIST_THRESHOLD) {
      toast(ch.name + ' 对你的好感已足够，战斗中可向你伸出援手！');
    }
    state.giftTarget = null;
    closeBag();
    renderStatus();
    setProfileView('contacts');
    openProfile('contacts', true);
    saveProgress(true);
  }

  function callContact(id) {
    if (!canCall(id)) { toast('对方今天已经通过话了，改天再联系吧。'); return; }
    markCalled(id);
    playSound('phone');
    var svc = SERVICES[id];
    if (svc) {
      if (svc.help === 'heal') {
        state.hp = Math.min(state.maxHp, state.hp + svc.val);
        syncTopbar();
        toast('「' + svc.name + '」为你现场急救，HP +' + svc.val);
      } else {
        gainExp(svc.val);
        toast('「' + svc.name + '」分享了一份情报（经验 +' + svc.val + '）');
      }
    } else {
      var ch = charById(id);
      var before = state.bonds[id] || 0;
      updateBond(id, 1);
      var after = state.bonds[id] || 0;
      state.affinity[id] = Math.min(100, (state.affinity[id] || 0) + 5);
      gainExp(12);
      toast('与「' + ch.name + '」通话，心头安定了些（经验 +12，好感 +5' + (after > before ? '，羁绊提升' : '') + '）');
    }
    renderStatus();
    renderContactsView();
    saveProgress(true);
  }

  // ---------- 事件绑定 ----------
  function bindGlobal() {
    $('btn-start').addEventListener('click', function () { showScreen('screen-select'); renderSelect(); playBgm('title'); });
    $('btn-bag').addEventListener('click', openBag);
    $('btn-bag-close').addEventListener('click', closeBag);
    $('btn-shop-done').addEventListener('click', function () { closeShop(true); });
    $('btn-status').addEventListener('click', openStatus);
    $('btn-map').addEventListener('click', function () { openMap(true); });
    $('btn-mute').addEventListener('click', toggleMute);
    $('volume-slider').addEventListener('input', function () { setSoundVolume(parseFloat(this.value)); });
    $('btn-profile-close').addEventListener('click', closeProfile);
    var btnBagProfile = $('btn-bag-profile');
    if (btnBagProfile) btnBagProfile.addEventListener('click', function () { playSound('click'); openBag(); });
    var pTabs = document.querySelectorAll('.ptab');
    for (var t = 0; t < pTabs.length; t++) {
      (function (tab) { tab.addEventListener('click', function () { setProfileView(tab.getAttribute('data-view')); }); })(pTabs[t]);
    }
    $('btn-outside-back').addEventListener('click', closeOutsideMenu);
    $('btn-wait').addEventListener('click', function () {
      advanceTime(1);
      syncTime();
      toast('你原地等待，时间缓缓流逝……');
      updateMapHint();
      saveProgress(true);
    });
    $('btn-continue').addEventListener('click', resumeGame);
    $('btn-confirm-ok').addEventListener('click', function () { closeConfirm(true); });
    $('btn-confirm-cancel').addEventListener('click', function () { closeConfirm(false); });
    $('btn-save-quit').addEventListener('click', function () {
      saveProgress(true);
      toast('进度已保存');
      goTitle();
    });
    $('btn-restart').addEventListener('click', goTitle);
    $('btn-gallery').addEventListener('click', openGallery);
    $('btn-gallery-end').addEventListener('click', function () {
      $('overlay-ending').classList.remove('show');
      openGallery();
    });
    $('btn-gallery-close').addEventListener('click', closeGallery);
    var btnBonds = $('btn-bonds');
    if (btnBonds) btnBonds.addEventListener('click', function () { playSound('click'); openBonds(); });
    var btnBondsClose = $('btn-bonds-close');
    if (btnBondsClose) btnBondsClose.addEventListener('click', closeBonds);
    $('btn-ngplus').addEventListener('click', newGamePlus);
    $('overlay-scare').addEventListener('click', function () {
      $('overlay-scare').classList.remove('show');
      $('dialog').style.display = 'flex';
      advanceStep();
    });

    window.addEventListener('keydown', function (e) {
      if (!$('screen-game').classList.contains('active')) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      var k = e.key;
      if (k === 'Enter') {
        if ($('overlay-bag').classList.contains('show') || $('overlay-ending').classList.contains('show') || $('overlay-status').classList.contains('show')) return;
        var s = state.queue && state.queue[state.stepIdx];
        if (s && (s.type === 'say' || s.type === 'pickup' || s.type === 'heal' || s.type === 'exp' || s.type === 'dark' || s.type === 'calm' || s.type === 'contact' || s.type === 'hurt' || s.type === 'theft')) {
          e.preventDefault();
          advanceStep();
        }
      } else if (k === 'b' || k === 'B') {
        openBag();
      } else if (k === 'm' || k === 'M') {
        if (!$('overlay-status').classList.contains('show')) openMap(true);
        else setProfileView('map');
      } else if (k === 'c' || k === 'C') {
        if (!$('overlay-status').classList.contains('show')) openStatus();
        else setProfileView('profile');
      }
    });
  }

  loadSoundPrefs();
  bindGlobal();
  syncSoundUI();
  syncContinueButton();
  syncTopbar();
  syncTime();
})();