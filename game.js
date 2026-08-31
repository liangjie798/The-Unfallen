(function () {
  'use strict';

  // ---------- 工具 ----------
  function $(id) { return document.getElementById(id); }
  function showScreen(id) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.remove('active');
    $(id).classList.add('active');
    if (id === 'screen-game') $('topbar').style.display = '';
  }
  function portrait(id) { return 'assets/portraits/' + id + '.jpg'; }
  function restoreTopbar() { $('topbar').style.display = ''; }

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
      id: 'lihaoyu', name: '李皓屿', tag: '体育部前部长 · 吟游诗人', portrait: portrait('lihaoyu'),
      stats: [5, 4, 5, 6, 6, 7], skill: { name: '战歌·昂扬', kind: 'buff', val: 6 },
      opening: [
        '试炼？我们体育部的字典里，没有「认命」这两个字。',
        '大家叫我牛大，不是因为我最能打，是因为我嗓门大、朋友多。',
        '既然没得选，那就边唱边打，把人都带出去。'
      ],
      dilemma: {
        Q: '李睿丹——你的恋人——的声音在脑中响起：「皓屿，我们不是说好要一起走到最后吗？这一次，也听我的，好吗？」',
        A: { label: '任由她操控', dark: 30 },
        B: { label: '守住自我', dark: 0, resist: true }
      },
      goodEnding: { title: '不败的战歌', text: '你以战歌唤醒同伴，无人死于无意义的厮杀，试炼在你的歌声里被唱破。' },
      badEnding: { title: '孤独的王座', text: '你杀光所有人，站在空荡的操场。吉他的弦，早已断了。' }
    },
    {
      id: 'liruidan', name: '李睿丹', tag: '可心灵操控 · 李皓屿的恋人', portrait: portrait('liruidan'),
      stats: [3, 3, 4, 7, 7, 5], skill: { name: '心灵篡夺', kind: 'stun' },
      opening: [
        '人心于我，不过是一根可以拨动的琴弦。',
        '皓屿——我的恋人——总以为是他自己在做决定。',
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
      id: 'qiuguozhu', name: '邱国铸', tag: '学生会副主席 · 无能力', portrait: portrait('qiuguozhu'),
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
      id: 'liuhanting', name: '刘翰艇', tag: '神（231 宿舍）', portrait: portrait('liuhanting'),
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
      id: 'jiangyudong', name: '蒋御东', tag: '涅槃重生归来（433）', portrait: portrait('jiangyudong'),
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
      id: 'sujiawei', name: '苏珈玮', tag: '富商 · 郑湄馨的恋人', portrait: portrait('sujiawei'),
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
      id: 'zhengmeixin', name: '郑湄馨', tag: '女强人 · 苏珈玮的恋人', portrait: portrait('zhengmeixin'),
      stats: [6, 5, 5, 7, 8, 7], skill: { name: '果决·破局', kind: 'strike', val: 1.9 },
      opening: [
        '商场如战场。我郑湄馨走到今天，靠的从不是眼泪，是拿得出手的成绩。',
        '苏珈玮总说，钱能解决一切。我就偏要证明，有些事得靠本事和手腕。',
        '这场试炼很公平——不看出身，只看你够不够强。而我，从来不做输家。'
      ],
      dilemma: {
        Q: '苏珈玮把一叠钱推到你面前：「别硬撑了，我养你，也护你，不好吗？」你知道他心疼你，可这偏偏戳中了你最不能输的地方。',
        A: { label: '退到他身后，接受庇护', dark: 25 },
        B: { label: '并肩而非依附，各自独当一面', dark: 0, resist: true }
      },
      goodEnding: { title: '并肩的王牌', text: '你没躲在他身后，也没要他躲在你身后。你们各扛半边天，把同伴都护了出去。' },
      badEnding: { title: '孤高的代价', text: '你为证明自己强到不需要任何人，亲手推开了唯一想拉你一把的人，赢到最后，身边却空无一人。' }
    },
    {
      id: 'wujiayi', name: '吴迦宜', tag: '现任体育部部长 · 力大无穷', portrait: portrait('wujiayi'),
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
      id: 'mashuang', name: '马朔', tag: '恋爱脑', portrait: portrait('mashuang'),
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
      id: 'zhouzijian', name: '周梓建', tag: '现任体育部部长', portrait: portrait('zhouzijian'),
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
      id: 'lichangxing', name: '李昶兴', tag: '现任体育部部长', portrait: portrait('lichangxing'),
      stats: [7, 5, 5, 3, 4, 5], skill: { name: '力大无穷·冲撞', kind: 'strike', val: 1.8 },
      opening: [
        '我没什么大道理，就一条——兄弟不能白死。',
        '谁敢动我的人，我李昶兴第一个不答应。',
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
      id: 'gaoyuhe', name: '高语荷', tag: '酒量最小 · 最爱喝酒 · 对别人好', portrait: portrait('gaoyuhe'),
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
      id: 'zhaomanshi', name: '赵曼施', tag: '特殊能力 · 预知', portrait: portrait('zhaomanshi'),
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
      id: 'liuyijing', name: '刘倚静', tag: '特殊能力 · 幻象', portrait: portrait('liuyijing'),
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
      id: 'yanbaihui', name: '闫柏蕙', tag: '会隐身术', portrait: portrait('yanbaihui'),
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
      id: 'baoshixu', name: '鲍诗序', tag: '无畏契约高手 · 精通枪械', portrait: portrait('baoshixu'),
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
      id: 'liwenbo', name: '李闻博', tag: '在校大四学生 · 实习老师', portrait: portrait('liwenbo'),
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
      helpDesc: '通话进行防火检查（经验 +15）；平时为你扑灭突发的失火。', help: 'intel', val: 15 },
    nurse: { id: 'nurse', name: '白露校医', title: '医务室 · 内科', portrait: portrait('nurse'),
      helpDesc: '通话获得用药叮嘱（健康 +10）；生病时提醒你尽快就诊。', help: 'health', val: 10 },
    archivist: { id: 'archivist', name: '温故先生', title: '行政楼 · 档案管理员', portrait: portrait('archivist'),
      helpDesc: '电话预约后可会面，查阅学校历年档案（关键情报）。', help: 'appt', val: 0 }
  };

  // ---------- 数据：物品 / 合成 / 地点 ----------
  var ITEMS = {
    zhitongyao: { name: '止痛药', type: 'heal', val: 30, img: 'assets/items/zhitongyao.jpg', desc: '恢复 30 HP' },
    bengdai: { name: '绷带', type: 'mat', img: 'assets/items/bengdai.jpg', desc: '合成材料' },
    liejiu: { name: '烈酒', type: 'mat', img: 'assets/items/liejiu.jpg', desc: '合成材料（仅一份，二选一）' },
    dahuoji: { name: '打火机', type: 'mat', img: 'assets/items/dahuoji.jpg', desc: '合成材料' },
    gushu: { name: '古书', type: 'key', img: 'assets/items/gushu.jpg', desc: '真相碎片，可影响好结局' },
    saige_frag: { name: '镜影残卷', type: 'key', img: 'assets/tools/tongjing.jpg', desc: '真相碎片（晶磊）：商场是另一面鱼洄湖' },
    bell_frag: { name: '谯楼古钱', type: 'key', img: 'assets/tools/tongqian.jpg', desc: '真相碎片（暮钟楼）：子夜鸣钟，是为招魂' },
    drum_frag: { name: '鼓心血书', type: 'key', img: 'assets/tools/zhusha.jpg', desc: '真相碎片（沉鼓楼）：心死，则鼓自鸣' },
    folk_frag: { name: '冥婚红笺', type: 'key', img: 'assets/tools/fuzhi.jpg', desc: '真相碎片（纸扎铺）：十七人被摆进喜堂当活供' },
    final_truth: { name: '最终真相', type: 'key', img: 'assets/items/gushu.jpg', desc: '四块碎片拼合而成的真相，试炼真正的答案' },
    zhiliao: { name: '治疗药剂', type: 'heal', val: 60, img: 'assets/items/zhiliao.jpg', desc: '恢复 60 HP' },
    ranshao: { name: '燃烧瓶', type: 'damage', val: 40, img: 'assets/items/ranshao.jpg', desc: '战斗中造成 40 点伤害' },
    jingxinfu: { name: '静心符', type: 'calm', val: 15, img: 'assets/items/jingxinfu.jpg', desc: '平复心神，黑化值 -15' },
    ningshenxiang: { name: '凝神香', type: 'calm', val: 30, img: 'assets/items/ningshenxiang.jpg', desc: '安神定魂，黑化值 -30' },
    huxinyu: { name: '护心玉', type: 'calm', val: 50, img: 'assets/items/huxinyu.jpg', desc: '温润镇邪，黑化值 -50' },
    // 食品 / 饮品（恢复饥饿值 / 口渴值）
    food_bread: { name: '面包', type: 'food', val: 30, img: 'assets/items/food_bread.jpg', desc: '松软管饱，饥饿值 +30' },
    food_meal: { name: '盒饭', type: 'food', val: 60, img: 'assets/items/food_meal.jpg', desc: '热乎的两荤一素，饥饿值 +60' },
    food_biscuit: { name: '压缩饼干', type: 'food', val: 20, img: 'assets/items/food_biscuit.jpg', desc: '耐存放，饥饿值 +20' },
    drink_water: { name: '矿泉水', type: 'drink', val: 40, img: 'assets/items/drink_water.jpg', desc: '解渴，口渴值 +40' },
    drink_soda: { name: '汽水', type: 'drink', val: 30, img: 'assets/items/drink_soda.jpg', desc: '冰镇畅快，口渴值 +30' },
    drink_soup: { name: '热汤', type: 'drink', val: 50, img: 'assets/items/drink_soup.jpg', desc: '暖胃解渴，口渴值 +50 且体力 +10' },
    // 技能增强物品（交给教室里的守夜人孟叔使用）
    item_xingshenfu: { name: '醒神符', type: 'enhance', img: 'assets/items/item_xingshenfu.jpg', desc: '黄纸朱符，孟叔可用来强化主技能' },
    item_cuigudan: { name: '淬骨丹', type: 'enhance', img: 'assets/items/item_cuigudan.jpg', desc: '赤红丹药，孟叔可用来淬炼你的筋骨（攻击 +3）' },
    item_xuanmenxiang: { name: '玄门香', type: 'enhance', img: 'assets/items/item_xuanmenxiang.jpg', desc: '三炷细香，孟叔可用来强化第二技能' },
    // 服装（可在宿舍 / 服装店换装）
    cloth_default: { name: '旧校服', type: 'cloth', img: 'assets/items/cloth_default.jpg', desc: '朴素的旧校服，日常穿着' },
    cloth_casual: { name: '便装', type: 'cloth', img: 'assets/items/cloth_casual.jpg', desc: '透气舒适，适合晴天与多云' },
    cloth_sport: { name: '运动装', type: 'cloth', img: 'assets/items/cloth_sport.jpg', desc: '轻便吸汗，行动利落' },
    cloth_raincoat: { name: '雨衣', type: 'cloth', img: 'assets/items/cloth_raincoat.jpg', desc: '雨天专用，隔绝风雨' },
    cloth_downjacket: { name: '羽绒服', type: 'cloth', img: 'assets/items/cloth_downjacket.jpg', desc: '雪天专用，抵御严寒' },
    // 心情道具（奶茶 / 美食 / 饮料）
    drink_naicha: { name: '珍珠奶茶', type: 'drink', val: 20, mood: 18, img: 'assets/items/drink_naicha.jpg', desc: '香浓丝滑，口渴 +20，心情 +18' },
    food_hotpot: { name: '热辣火锅', type: 'food', val: 50, mood: 20, img: 'assets/items/food_hotpot.jpg', desc: '滚烫暖胃，饥饿 +50，心情 +20' },
    food_cake: { name: '提拉米苏', type: 'food', val: 25, mood: 15, img: 'assets/items/food_cake.jpg', desc: '绵密香甜，饥饿 +25，心情 +15' },
    drink_coffee: { name: '热美式', type: 'drink', val: 10, mood: 10, img: 'assets/items/drink_coffee.jpg', desc: '苦中回甘，口渴 +10，心情 +10' },
    // 饰品（佩戴可小幅提升舒适度）
    acc_bell: { name: '黄铜风铃', type: 'acc', img: 'assets/items/acc_bell.jpg', desc: '清音悦耳，舒适度 +5' },
    acc_jade: { name: '白玉平安扣', type: 'acc', img: 'assets/items/acc_jade.jpg', desc: '温润安神，舒适度 +8' },
    // 道士家 · 降黑化商品
    dao_zhufu: { name: '净尘符', type: 'calm', val: 25, img: 'assets/items/dao_zhufu.jpg', desc: '道士手书，黑化 -25' },
    dao_xiang: { name: '安魂香', type: 'calm', val: 40, img: 'assets/items/dao_xiang.jpg', desc: '袅袅青烟，黑化 -40' },
    dao_ling: { name: '驱邪铜铃', type: 'calm', val: 60, img: 'assets/items/dao_ling.jpg', desc: '铃声清越，黑化 -60' }
  };

  var RECIPES = [
    { out: 'zhiliao', need: ['bengdai', 'liejiu'] },
    { out: 'ranshao', need: ['dahuoji', 'liejiu'] }
  ];

  // 食堂打饭窗口（食物仅在食堂供应；饮品超市 / 食堂均可购买）
  var CANTEEN_ITEMS = [
    { item: 'food_bread', price: 12 },
    { item: 'food_meal', price: 25 },
    { item: 'food_biscuit', price: 8 },
    { item: 'drink_water', price: 10 },
    { item: 'drink_soda', price: 12 },
    { item: 'drink_soup', price: 20 }
  ];

  var ITEM_TYPE_LABEL = {
    heal: '治疗', mat: '合成材料', key: '关键道具', damage: '战斗道具',
    calm: '安抚', food: '食物', drink: '饮品', enhance: '强化道具',
    cloth: '服装', acc: '饰品'
  };

  // ---------- 天气系统 ----------
  var WEATHERS = {
    sunny: { name: '晴', icon: '☀', comfort: 10, note: '阳光正好，适合出门走走' },
    cloudy: { name: '多云', icon: '☁', comfort: 0, note: '云层低垂，光线昏沉' },
    rain: { name: '雨', icon: '☂', comfort: -25, note: '雨水淅沥，操场与鱼洄湖无法靠近' },
    snow: { name: '雪', icon: '❄', comfort: -30, note: '大雪纷飞，操场与鱼洄湖无法靠近' },
    fog: { name: '雾', icon: '〰', comfort: -10, note: '浓雾弥漫，视界不清' }
  };
  var WEATHER_WEIGHTS = [['sunny', 38], ['cloudy', 25], ['rain', 15], ['fog', 12], ['snow', 10]];
  function rollWeather() {
    var total = 0;
    for (var i = 0; i < WEATHER_WEIGHTS.length; i++) total += WEATHER_WEIGHTS[i][1];
    var r = Math.random() * total;
    for (var j = 0; j < WEATHER_WEIGHTS.length; j++) {
      r -= WEATHER_WEIGHTS[j][1];
      if (r <= 0) return WEATHER_WEIGHTS[j][0];
    }
    return 'sunny';
  }
  function weatherName() { return (WEATHERS[state.weather] || WEATHERS.sunny).name; }
  function weatherLabel() { var w = WEATHERS[state.weather] || WEATHERS.sunny; return w.icon + ' ' + w.name; }

  // 天气动态特效：雨 / 雪 / 雾（纯 CSS 动画粒子层，随 syncTopbar 刷新）
  var fxBuilt = null;
  function buildWeatherFxInto(box, w) {
    box.innerHTML = '';
    box.className = '';
    if (w === 'rain') {
      for (var i = 0; i < 60; i++) {
        var d = document.createElement('i');
        d.className = 'fx-drop';
        d.style.left = (Math.random() * 104 - 2) + '%';
        d.style.animationDuration = (0.55 + Math.random() * 0.5) + 's';
        d.style.animationDelay = (-Math.random() * 1.2) + 's';
        d.style.opacity = 0.35 + Math.random() * 0.5;
        box.appendChild(d);
      }
      box.className = 'on';
    } else if (w === 'snow') {
      var flakes = ['❅', '❆', '❄', '•'];
      for (var s = 0; s < 46; s++) {
        var f = document.createElement('i');
        f.className = 'fx-flake';
        f.textContent = flakes[s % flakes.length];
        f.style.left = (Math.random() * 100) + '%';
        f.style.fontSize = (7 + Math.random() * 9) + 'px';
        f.style.animationDuration = (4.5 + Math.random() * 5.5) + 's';
        f.style.animationDelay = (-Math.random() * 6) + 's';
        box.appendChild(f);
      }
      box.className = 'on';
    } else if (w === 'fog') {
      for (var m = 0; m < 3; m++) {
        var mi = document.createElement('i');
        mi.className = 'fx-mist';
        mi.style.top = (8 + m * 26) + '%';
        mi.style.animationDelay = (-m * 4) + 's';
        box.appendChild(mi);
      }
      box.className = 'on';
    }
  }
  function applyWeatherFx() {
    var w = state.weather;
    if (fxBuilt === w) return;
    var main = document.getElementById('weather-fx');
    var map = document.getElementById('weather-fx-map');
    if (main) buildWeatherFxInto(main, w);
    if (map) buildWeatherFxInto(map, w);
    fxBuilt = w;
  }

  // ---------- 服装系统 ----------
  var OUTFITS = {
    default: { item: 'cloth_default', name: '旧校服', suit: [], comfort: 0, price: 0, desc: '朴素的旧校服，日常穿着' },
    casual: { item: 'cloth_casual', name: '便装', suit: ['sunny', 'cloudy'], comfort: 5, price: 40, desc: '透气舒适，适合晴天与多云' },
    sport: { item: 'cloth_sport', name: '运动装', suit: ['sunny', 'cloudy', 'fog'], comfort: 3, price: 60, desc: '轻便吸汗，行动利落' },
    raincoat: { item: 'cloth_raincoat', name: '雨衣', suit: ['rain'], comfort: 20, price: 50, desc: '雨天专用，隔绝风雨' },
    downjacket: { item: 'cloth_downjacket', name: '羽绒服', suit: ['snow'], comfort: 20, price: 70, desc: '雪天专用，抵御严寒' }
  };
  var OUTFIT_IDS = ['default', 'casual', 'sport', 'raincoat', 'downjacket'];
  function outfitSuitable(outfitId, weatherId) {
    var o = OUTFITS[outfitId];
    return !!(o && o.suit.indexOf(weatherId) >= 0);
  }
  // 舒适度 = 基础 80 + 天气修正 + 服装匹配修正（雨雪天穿错衣服额外受冻）
  function calcComfort() {
    var w = WEATHERS[state.weather] || WEATHERS.sunny;
    var o = OUTFITS[state.outfit] || OUTFITS.default;
    var v = 80 + w.comfort + o.comfort;
    if (outfitSuitable(state.outfit, state.weather)) v += 10;
    if ((state.weather === 'rain' || state.weather === 'snow') && !outfitSuitable(state.outfit, state.weather)) v -= 15;
    if (state.health < 40) v -= 8;
    if ((state.inv && state.inv.acc_jade)) v += 8;
    else if (state.inv && state.inv.acc_bell) v += 5;
    return Math.max(0, Math.min(100, Math.round(v)));
  }
  function moodLabel() {
    if (state.mood >= 80) return '愉快';
    if (state.mood >= 60) return '平静';
    if (state.mood >= 40) return '低落';
    if (state.mood >= 20) return '烦闷';
    return '崩溃';
  }
  function moodFactor() { return state.mood < 30 ? 0.75 : 1; }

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
  var GIFT_VALUES = { heal: 12, mat: 8, damage: 15, calm: 10, key: 0, food: 10, drink: 8, enhance: 0, cloth: 6, acc: 12 };

  var WILD_MOBS = ['critter', 'imp'];
  var WILD_LOCS = { playground: 1, gym: 1, folk: 1, lake: 1, saige: 1, belltower: 1, drumtower: 1 };

  // ---------- 真相碎片：散落在晶磊 / 暮钟楼 / 沉鼓楼 / 纸扎铺，集齐合成最终真相 ----------
  var TRUTH_FRAGMENTS = {
    saige: { item: 'saige_frag', name: '镜影残卷',
      text: '你忽然意识到，中庭捡到的那半张残卷，正是真相的一块碎片——商场是另一面鱼洄湖，把人的执念映成走不出的镜像。你把它贴身收好。' },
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
    var base = state.atk + (e ? e.atk : 0);
    // 心情低落（<30）时攻击下降 25%；生病时再降 10%
    if (state.mood < 30) base = Math.round(base * 0.75);
    if (state.sick) base = Math.round(base * 0.9);
    return base;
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
    { id: 'campus', name: '校内', bg: 'assets/bg/campus.jpg', req: 0, hub: true, note: '操场 / 食堂 / 体育馆 / 宿舍 / 图书馆 / 教学楼 / 超市 / 行政楼 / 医务室 / 鱼洄湖' },
    { id: 'outside', name: '校外', bg: 'assets/bg/outside.jpg', req: 0, hub: true, note: '周三 / 周五 / 六 / 日可外出' },
    { id: 'finale', name: '终局', bg: 'assets/bg/night_campus.jpg', req: 6, note: '集齐线索 · 夜晚限定' }
  ];

  // 校内子地点（操场 / 食堂 / 体育馆 / 宿舍 / 图书馆 / 教学楼 / 超市 / 鱼洄湖 / 行政楼 / 医务室）
  var CAMPUS_LOCS = [
    { id: 'playground', name: '操场', bg: 'assets/bg/playground.jpg', note: '运动 · 热身', req: 1 },
    { id: 'cafeteria', name: '食堂', bg: 'assets/bg/cafeteria.jpg', note: '觅食 · 补给', req: 2 },
    { id: 'gym', name: '体育馆', bg: 'assets/bg/gym.jpg', note: '对战 · 竞技', req: 3 },
    { id: 'dorm', name: '宿舍', bg: 'assets/bg/dorm.jpg', note: '休憩 · 睡觉 · 仓库', req: 0 },
    { id: 'library', name: '图书馆', bg: 'assets/bg/library.jpg', note: '真相 · 古籍', req: 5 },
    { id: 'teaching', name: '教学楼', bg: 'assets/bg/teaching.jpg', note: '教室 / 办公室', req: 2, hub: true },
    { id: 'supermarket', name: '超市', bg: 'assets/bg/supermarket.jpg', note: '补给 · 可购物', req: 2 },
    { id: 'admin', name: '行政楼', bg: 'assets/bg/admin.jpg', note: '校史档案 · 档案管理员', req: 2 },
    { id: 'infirmary', name: '医务室', bg: 'assets/bg/infirmary.jpg', note: '看病 · 校医', req: 1 },
    { id: 'lake', name: '鱼洄湖', bg: 'assets/bg/lake.jpg', note: '黑化之源', req: 6 }
  ];

  // 教学楼内的子地点（教室 + 办公室）
  var TEACHING_LOCS = [
    { id: 'classroom', name: '教室', bg: 'assets/bg/classroom.jpg', note: '晨课 · 守夜人孟叔', req: 2 },
    { id: 'office', name: '办公室', bg: 'assets/bg/office.jpg', note: '教师的办公区', req: 3 }
  ];

  var OUTSIDE_LOCS = [
    { id: 'saige', name: '晶磊商场', bg: 'assets/bg/saige_v2.jpg', note: '恐怖解密 · 市廛异闻', req: 5 },
    { id: 'mall', name: '镜格商城', bg: 'assets/bg/mall.jpg', note: '购物 · 打工 · 五家店铺', req: 2, hub: true },
    { id: 'belltower', name: '暮钟楼', bg: 'assets/bg/belltower_v2.jpg', note: '恐怖解密 · 暮钟楼记', req: 6 },
    { id: 'drumtower', name: '沉鼓楼', bg: 'assets/bg/drumtower_v2.jpg', note: '恐怖解密 · 鼓谱残卷', req: 6 },
    { id: 'folk', name: '纸扎铺', bg: 'assets/bg/folk.jpg', note: '隐藏支线 · 冥婚阵', req: 4, need: 'library' },
    { id: 'daoshi', name: '道士家', bg: 'assets/bg/daoshi.jpg', note: '静心购物 · 降黑化', req: 3 },
    { id: 'hospital', name: '医院', bg: 'assets/bg/hospital_v2.jpg', note: '寻医问药', req: 4 },
    { id: 'police', name: '警察局', bg: 'assets/bg/police_v2.jpg', note: '报备寻人 · 报警', req: 4 },
    { id: 'firestation', name: '消防局', bg: 'assets/bg/firestation_v2.jpg', note: '求援寻路', req: 4 }
  ];

  // 镜格商城 · 五家店铺（hub 子地点）
  var MALL_SHOPS = [
    { id: 'mall_store', name: '百货商店', bg: 'assets/bg/mall_store.jpg', npc: 'mall_clerk', npcName: '店主 · 阿满', note: '日用补给 · 杂货' },
    { id: 'mall_cloth', name: '服装店', bg: 'assets/bg/mall_cloth.jpg', npc: 'mall_tailor', npcName: '裁缝 · 苏绣娘', note: '购买 / 更换服装' },
    { id: 'mall_food', name: '餐饮店', bg: 'assets/bg/mall_food.jpg', npc: 'mall_chef', npcName: '大厨 · 老灶', note: '美食 · 恢复饥饿与心情' },
    { id: 'mall_tea', name: '奶茶店', bg: 'assets/bg/mall_tea.jpg', npc: 'mall_teagirl', npcName: '茶艺师 · 小满', note: '奶茶 · 恢复口渴与心情' },
    { id: 'mall_acc', name: '饰品店', bg: 'assets/bg/mall_acc.jpg', npc: 'mall_acc', npcName: '银匠 · 阿银', note: '饰品 · 提升舒适度' }
  ];

  var WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  function weekdayLabel() { return WEEKDAYS[state.weekday] || WEEKDAYS[0]; }
  function isWeekend() { return state.weekday === 2 || state.weekday >= 4; } // 周三 / 周五 / 周六 / 周日 可出校门
  function isOutsideLoc(locId) {
    for (var i = 0; i < OUTSIDE_LOCS.length; i++) if (OUTSIDE_LOCS[i].id === locId) return true;
    return false;
  }
  function isTeachingLoc(locId) {
    for (var i = 0; i < TEACHING_LOCS.length; i++) if (TEACHING_LOCS[i].id === locId) return true;
    return false;
  }
  function isCampusLoc(locId) {
    for (var i = 0; i < CAMPUS_LOCS.length; i++) if (CAMPUS_LOCS[i].id === locId) return true;
    return false;
  }

  var LEVEL_REQ = { gym: 3, folk: 4, library: 5, lake: 6, finale: 7, saige: 5, belltower: 6, drumtower: 6, hospital: 4, police: 4, firestation: 4, classroom: 2, office: 3, teaching: 2, supermarket: 2, playground: 1, cafeteria: 2, campus: 1, admin: 2, infirmary: 1, mall: 2, daoshi: 3 };

  var PERIODS = ['清晨', '正午', '黄昏', '夜晚', '午夜'];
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
      { id: 'pz_dorm', kind: 'findkey', difficulty: '困难', title: '宿舍 · 救命物资',
        question: '满桌散乱的杂物里，只有一件是上一位住客仓促留下的「救命物资」。在 6 件物品中把它找出来（只有 3 次机会）。',
        target: 'zhitongyao', maxTries: 3, options: ['bengdai', 'liejiu', 'gushu', 'zhitongyao', 'dahuoji', 'zhiliao'], reward: { type: 'heal', val: 20 }, penalty: { type: 'hp', val: 8 } }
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
      { id: 'pz_lake', kind: 'ritual', difficulty: '困难', title: '鱼洄湖 · 水中捞月',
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
      { id: 'pz_saige', kind: 'ritual', difficulty: '困难', title: '晶磊商场 · 市廛异闻 · 镜中煞',
        question: '闭店后的晶磊商场死寂无声，扶梯仍在自行运转，倒映着一串无人经过的脚步。立柱上贴着一张褪色的告示，字迹如血书。',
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
      { id: 'pz_belltower', kind: 'ritual', difficulty: '困难', title: '暮钟楼 · 暮钟楼记 · 子夜撞钟',
        question: '暮钟楼四檐挑向夜空，檐下铜铃无风自鸣。楼中那口大明铜钟，忽地「咚」地一响——此刻分明不是报时。',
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
      { id: 'pz_drumtower', kind: 'ritual', difficulty: '困难', title: '沉鼓楼 · 鼓谱残卷 · 午夜鼓谱',
        question: '沉鼓楼的暮鼓本该酉时敲响，如今深更半夜，却一下一下地自己响了起来。鼓皮上渗出一圈圈暗红纹路。',
        steps: [
          { clue: '「鼓面有谱：三点为快，一长一短为慢。听声辨谱，须以何物蒙鼓止响，置于何处？」',
            options: ['黄绸', '木槌', '水'], item: '黄绸',
            positions: ['鼓心', '鼓沿', '鼓架', '门楣'], target: '鼓心' },
          { clue: '鼓声既止，鼓腹中滚出一卷《鼓谱残页》：「五色之鼓，各主一方；先击其震，再击其离。」',
            options: ['鼓签', '木槌', '响鞭'], item: '鼓签',
            positions: ['震位鼓', '离位鼓', '坎位鼓', '兑位鼓'], target: '震位鼓' }
        ], reward: { type: 'heal', val: 30 }, penalty: { type: 'hp', val: 10 } }
    ],
    office: [
      { id: 'pz_office', kind: 'calc', difficulty: '中等', title: '办公室 · 缺勤名单',
        question: '办公室的黑板上写着试炼当晚的缺勤记录：三个班各有学生缺勤，一班缺 7 人，二班缺的人数是一班的 2 倍少 3，三班比二班少 5 人。请问三个班一共缺勤多少人？',
        answer: '22', timeLimit: 25, hint: '7 + (14−3) + (11−5) = ?', reward: { type: 'item', item: 'zhiliao', qty: 1 }, penalty: { type: 'hp', val: 6 } }
    ],
    admin: [
      { id: 'pz_admin', kind: 'captcha', difficulty: '中等', title: '行政楼 · 档案检索终端',
        question: '温故先生引你到一台老式检索终端前：「调阅旧档，得过它这一关。这机器认物不认人——按它的规矩来。」',
        reward: { type: 'heal', val: 15 }, penalty: { type: 'hp', val: 8 } }
    ],
    daoshi: [
      { id: 'pz_daoshi', kind: 'captcha', difficulty: '较难', title: '玄尘观 · 山门心印',
        question: '玄尘观的山门上悬着一面铜镜符牌，符纸无火自明：「欲入观门，先过心印——镜中所映之物，按言点选，方见诚心。」',
        reward: { type: 'item', item: 'dao_zhufu', qty: 1 }, penalty: { type: 'hp', val: 10 } }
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
    ],
    captcha: [
      { kind: 'captcha', difficulty: '中等', title: '安全验证 · 心念印', pick: 'food', pickCount: 3, maxTries: 3, question: '眼前的门禁泛起幽光，浮现一行字：「验明心念——请点选所有『能吃的东西』。」（答错会反噬心神）' },
      { kind: 'captcha', difficulty: '中等', title: '安全验证 · 心念印', pick: 'drink', pickCount: 3, maxTries: 3, question: '门禁的幽光晃了晃：「口干舌燥？点选所有『能喝的东西』，证明你还有活人的欲求。」' },
      { kind: 'captcha', difficulty: '较难', title: '安全验证 · 心念印', pick: 'cloth', pickCount: 3, maxTries: 3, question: '幽光凝成一面镜子：「点选所有『衣物』。怪物可不懂得遮体——你呢？」' },
      { kind: 'captcha', difficulty: '较难', title: '安全验证 · 心念印', pick: 'calm', pickCount: 2, maxTries: 3, question: '门禁嗡鸣起来：「欲过此门，先点出所有『安神法器』。心不诚者，即被识破。」' }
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
      { name: '邱国铸', pid: 'qiuguozhu', text: '又回来看出口？结界还没打开。别太靠近，它会「看」你。' },
      { name: '高语荷', pid: 'gaoyuhe', text: '门……还是出不去吧。没关系，我在这儿陪你一会儿。' },
      { name: '罗霆', portrait: portrait('luoting'), text: '（立在门卫室旁，头也不抬）又想出去？纪律面前，没有例外。' }
    ],
    playground: [
      { name: '吴迦宜', pid: 'wujiayi', text: '还惦记操场呢？来，陪我跑两圈，身体动起来就不慌了。' },
      { name: '马朔', pid: 'mashuang', text: '你又回来啦……我、我其实一直在这附近，想等个人经过。' },
      { name: '李昶兴', pid: 'lichangxing', text: '操场还是这么空。以前的我们，可比现在热闹多了。' }
    ],
    cafeteria: [
      { name: '苏珈玮', pid: 'sujiawei', text: '觅食？规矩我懂，先到先得。要我帮忙「不打烊」吗——当然，收费。' },
      { name: '高语荷', pid: 'gaoyuhe', text: '食堂也冷清下来了……这瓶酒我还藏着，你要不要来一口？' }
    ],
    classroom: [
      { name: '李闻博', pid: 'liwenbo', text: '（正整理讲台）又来了？这间教室的风水，其实挺适合静下心想事。' },
      { name: '李闻博', pid: 'liwenbo', text: '（抬头，扶了扶眼镜）讲台站久了，总容易忘了自己也只是个学生。' },
      { name: '李闻博', pid: 'liwenbo', text: '（在黑板上写下一个「人」字）人在绝境里会变成什么，这道题，我们都得写答案。' },
      { name: '孟叔', portrait: 'assets/portraits/mengshu.jpg', text: '（提着马灯巡过）晚自习都散了，你一个人，别在教室里待太晚。若想长点本事，拿东西来找我。' },
      { name: '李睿丹', pid: 'liruidan', text: '讲台上的粉笔灰还没散尽。这间教室，还留着谁没说完的话。' },
      { name: '刘翰艇', pid: 'liuhanting', text: '黑板上的字，擦得再干净，也会留下水渍的影子。' }
    ],
    supermarket: [
      { name: '郑湄馨', pid: 'zhengmeixin', text: '（清点着货架）补给的账，得算清楚。钱要花在刀刃上。' },
      { name: '郑湄馨', pid: 'zhengmeixin', text: '（递过一包东西）拿着，别饿着。这场试炼里，饿肚子最不值得。' },
      { name: '郑湄馨', pid: 'zhengmeixin', text: '（靠在一旁）珈玮总想把什么好用的都塞给我……有时候，独立比物资更解渴。' },
      { name: '李昶兴', pid: 'lichangxing', text: '又缺物资了？货架上的东西倒是还多，就是不知还能撑几天。' },
      { name: '苏珈玮', pid: 'sujiawei', text: '购物记得货比三家。不过在这鬼地方，你也没得挑。' }
    ],
    gym: [
      { name: '鲍诗序', pid: 'baoshixu', text: '又来？这次不打架。我就在这儿坐会儿——赢了之后，反而不知道该干嘛。' },
      { name: '闫柏蕙', pid: 'yanbaihui', text: '（从阴影里出声）别怕。我想……学着不隐身地，出来走走。' }
    ],
    dorm: [
      { name: '刘翰艇', pid: 'liuhanting', text: '回来了。灯还亮着，人不一定在。门没锁，自己进来。' },
      { name: '蒋御东', pid: 'jiangyudong', text: '这间宿舍，总让人想起「活着」这件事。你也是吧？' },
      { name: '邱国铸', pid: 'qiuguozhu', text: '我回来整理物资。记着，账本不能乱，人心更不能乱。' }
    ],
    library: [
      { name: '赵曼施', pid: 'zhaomanshi', text: '你还回来？这里每一本书，都可能藏着某个人的命运。' },
      { name: '刘倚静', pid: 'liuyijing', text: '真真假假的书堆里，难得有个肯回来重读的人。' },
      { name: '罗霆', portrait: portrait('luoting'), text: '（在借阅台前翻阅一份名册，合上时轻叹）再有天分的人，也得先学会「服从」二字。' }
    ],
    lake: [
      { name: '刘倚静', pid: 'liuyijing', text: '湖里的倒影，是我做过最逼真的幻象……可它偏偏，才是真的。' },
      { name: '蒋御东', pid: 'jiangyudong', text: '我死过一次又回来了。湖底那些人，可就没这个运气了。' },
      { name: '高语荷', pid: 'gaoyuhe', text: '别盯着水面看太久……你会看见自己最怕的那个样子。' }
    ],
    folk: [
      { name: '赵曼施', pid: 'zhaomanshi', text: '别回那间铺子……我看见你，在纸轿前回了头。' },
      { name: '闫柏蕙', pid: 'yanbaihui', text: '（半个身子隐在阴影里）纸人不会眨眼。会眨眼的，是看着你的那个。' }
    ],
    saige: [
      { name: '刘倚静', pid: 'liuyijing', text: '商场的镜子，比我做的幻象还多。你在镜子里看到的，未必是你。' },
      { name: '闫柏蕙', pid: 'yanbaihui', text: '（声音从货架间传来）扶梯还在走，说明还有「人」在赶路。快走吧。' }
    ],
    belltower: [
      { name: '刘翰艇', pid: 'liuhanting', text: '子夜的钟不能乱撞。撞错了，唤醒的可不止一口钟。' },
      { name: '蒋御东', pid: 'jiangyudong', text: '钟声能把死人叫醒。我死过一次，还记得那声音。' }
    ],
    drumtower: [
      { name: '李皓屿', pid: 'lihaoyu', text: '鼓点是有脾气的。拍子乱了，它就跟上你的心跳，越敲越响。' },
      { name: '马朔', pid: 'mashuang', text: '你听……那面鼓，还在替谁敲着「救命」。' }
    ],
    hospital: [
      { name: '高语荷', pid: 'gaoyuhe', text: '医院最能提醒人活着是多浅的一件事。药能止疼，止不住执念。' },
      { name: '李昶兴', pid: 'lichangxing', text: '急诊灯还亮着，好像在等一个「再也等不到」的人。' }
    ],
    police: [
      { name: '邱国铸', pid: 'qiuguozhu', text: '报了案也没用。这里没有「外界」，只有我们自己。' },
      { name: '罗霆', portrait: portrait('luoting'), text: '（立在警徽下，语气平静）想报警？在试炼结束前，没有人会来找你们。' }
    ],
    firestation: [
      { name: '鲍诗序', pid: 'baoshixu', text: '水能灭火，却浇不灭心里的那团黑。我试过。' },
      { name: '吴迦宜', pid: 'wujiayi', text: '消防局的人都去哪儿了？门开着，灯亮着，就是没有人。' }
    ],
    office: [
      { name: '李闻博', pid: 'liwenbo', text: '（翻着一叠教案）办公室的人，好像都在试炼开始那天，一起「请假」了。' },
      { name: '邱国铸', pid: 'qiuguozhu', text: '（翻找文件）这里应该有份名册……十七个人的档案，唯独少了「罗霆」的那一页。' },
      { name: '郑湄馨', pid: 'zhengmeixin', text: '（敲了敲键盘）电脑还亮着，邮件停在没发出去的那封——收件人，是校团委。' }
    ]
  };

  var ENEMIES = {
    darkened: { name: '黑化学生', pid: 'lichangxing', hp: 100, atk: 22, def: 7, skill: '狂暴冲撞' },
    shadow: { name: '影傀儡', pid: 'yanbaihui', hp: 115, atk: 26, def: 6, skill: '暗影突袭' },
    feral: { name: '失控者', pid: 'zhouzijian', hp: 125, atk: 28, def: 8, skill: '无序重击' },
    echo: { name: '镜中人', pid: 'liuyijing', hp: 140, atk: 30, def: 9, skill: '幻象重击' },
    wraith: { name: '夜怨', pid: 'mashuang', hp: 155, atk: 32, def: 10, skill: '执念绞杀' },
    sovereign: { name: '团委书记 · 罗霆', pid: 'luoting', hp: 480, atk: 55, def: 20, skill: '绝对服从' },
    sovereign2: { name: '罗霆 · 黑化真身', pid: 'luoting', hp: 720, atk: 74, def: 24, skill: '冥婚血祭' },
    critter: { name: '游荡的野怪', pid: 'zhouzijian', img: 'assets/monsters/monster_critter.jpg', hp: 70, atk: 18, def: 5, skill: '乱抓' },
    imp: { name: '阴影小兽', pid: 'yanbaihui', img: 'assets/monsters/monster_imp.jpg', hp: 85, atk: 20, def: 6, skill: '暗袭' },
    wave: { name: '暴走的觉醒者们', pid: 'luoting', hp: 220, atk: 40, def: 14, skill: '群起围攻' }
  };

  // ---------- 突脸 / 解密道具 / 符纹 ----------
  var SCARE_STEPS = {
    folk: { img: 'assets/bg/folk_scare.jpg', text: '一个惨白的纸人，猛地从暗处扑到你眼前！', dark: 4 },
    saige: { img: 'assets/bg/saige_scare.jpg', text: '试衣镜里，一具无脸的人形突然贴到玻璃上，死死盯住你！', dark: 4 },
    belltower: { img: 'assets/bg/belltower_scare.jpg', text: '青铜钟后，一张青灰的脸缓缓探出，几乎贴上你的鼻尖！', dark: 4 },
    drumtower: { img: 'assets/bg/drumtower_scare.jpg', text: '鼓面上，一只湿淋淋的手啪地拍下，浮出一张血写的脸！', dark: 4 },
    lake: { img: 'assets/bg/lake_scare.jpg', text: '水面下，一张惨白浮肿的脸骤然冲破湖面，湿漉漉的黑发几乎甩到你脸上！', dark: 5 }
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

  // ---------- 饥饿 / 口渴 / 体力 → 健康 → HP ----------
  var NEED_DECAY = { hunger: 6, thirst: 8 };   // 每推进一个时段衰减量
  var NEED_PENALTY = { health: 10, dark: 2 };   // 饥饿/口渴任一归零时每时段惩罚（直接伤及健康值）
  var STAMINA_COLLAPSE = 12;                    // 体力透支晕倒的健康损耗
  var HEALTH_STRAIN = { low: 40, lowHp: 6, critical: 20, criticalHp: 10, regen: 70, regenHp: 3 }; // 健康值对 HP 的持续影响

  // ---------- 技能增强（守夜人孟叔 · 教室）----------
  var ENHANCE_ITEMS = {
    item_xingshenfu: { effect: 'skill', label: '醒神符', desc: '主技能威力永久 +20%' },
    item_cuigudan: { effect: 'atk', label: '淬骨丹', desc: '攻击力永久 +3' },
    item_xuanmenxiang: { effect: 'skill2', label: '玄门香', desc: '第二技能威力永久 +20%' }
  };
  var ENHANCE_CAP = 3;   // 每种最多强化 3 次

  // ---------- 通讯录每日聊天上限 ----------
  var DAILY_CALL_LIMIT = 5;

  // ---------- 聊天剧情（每位同伴 3 组对话，轮流播放）----------
  var CHAT_LINES = {
    lihaoyu: [
      ['牛大，这破地方我最怕的，就是哪天嗓子哑了，一首战歌都唱不出来。', '那咱们就先唱，唱到嗓子哑了再想办法。'],
      ['以前体育部的人多，我一嗓子能把人都聚起来。现在……也不知道散哪儿去了。', '人还在。等试炼一散，我第一个帮你把人喊回来。'],
      ['我偷偷写了首新歌，唱给谁听都行，就是不敢唱给睿丹听。', '等出去了，我替你把这首歌，当面唱给她。']
    ],
    liruidan: [
      ['人心于我像琴弦，可有些弦，我越是想拨，越怕拨断。', '弦不断，怎么知道下一首能弹多好听。'],
      ['皓屿总以为是他自己做的决定。其实他从来都知道，只是不说破。', '他懂你，所以由着你。这比什么都难得。'],
      ['我试着不操控任何人地活一次。挺难的，但很安心。', '你已经走在路上了。']
    ],
    qiuguozhu: [
      ['情报这东西，贵的时候一条命，贱的时候一句空话。你信几分？', '我只信你这个人，不信你那张嘴。'],
      ['账本不能乱，人心更不能乱。可这鬼地方，偏要两样都乱给你看。', '那我们就一样一样，捋清楚。'],
      ['我算过，活到最后未必是赢。输得其所，才是我要的。', '你比谁都清醒。']
    ],
    liuhanting: [
      ['神也会累。看你们一个个在深渊边上试探，比我自己答题还费神。', '那你下来歇会儿，别总挂在天上。'],
      ['我不杀生，不是不能，是不想被这道题牵着走。', '所以答案在你手里，从没丢过。'],
      ['若我真是神，这试炼早该被我掀了。可惜，我也只是个被困住的凡人。', '困住你的，从来不是结界。']
    ],
    jiangyudong: [
      ['死过一次，最怕的不是疼，是醒来发现，自己连「活着」的理由都忘了。', '那就把「再来一次」当成新的理由。'],
      ['湖底那些人，连我这点运气都没有。', '你活着，就是替他们看看结局。'],
      ['涅槃不是恩赐，是没完没了的惩罚。可奇怪，我竟有点舍不得。', '舍不得就对了，说明你还想活。']
    ],
    sujiawei: [
      ['钱能买来很多东西，唯独买不来一句真心话。', '那你现在，不就在跟我要真心话吗。'],
      ['我见过太多人冲钱来的。分不清的时候，就干脆谁都不信。', '可你还是会，为湄馨倾家荡产。'],
      ['试炼这单生意，赔本赔得我心服口服。', '能认赔，就是赚了。']
    ],
    zhengmeixin: [
      ['我不需要谁养，也不需要谁护。但偶尔，也想有个能靠一下的肩膀。', '珈玮的肩膀，一直给你留着。'],
      ['商场上我从不认输，可这里，输赢由不得我。', '由不得你的，就一起扛。'],
      ['我拼了这么多年，最怕的不是失败，是回头看，身边一个人都没有。', '回头吧，我们都还在。']
    ],
    wujiayi: [
      ['部长的脸面不能砸，可有些时候，我真想躲起来哭一场。', '哭不丢人。哭完，拳头还是你的。'],
      ['体育部的人，我一个个都要带出去。少一个都不行。', '我信你，迦宜。'],
      ['别看我总逞强，其实我也怕哪天，挥不动这双拳头。', '真有那天，换我护着你。']
    ],
    mashuang: [
      ['喜欢一个人，是不是就活该把自己搭进去？', '不是。喜欢和失去自己，是两回事。'],
      ['我总在暗处看他，他从来不知道。', '那这次，试着站到光里，让他看见你。'],
      ['放手好难。可抓着不放，更疼。', '你已经在慢慢松手了。']
    ],
    zhouzijian: [
      ['殿后的人，最怕回头一看，身后一个人都没了。', '那就让所有人，都走在你前面。'],
      ['我的拳头能打死一头猪，却扛不起兄弟的命。', '你扛得起，你一直扛着。'],
      ['冲太猛的时候，我总忘了自己也会倒。', '有我在，你倒不了。']
    ],
    lichangxing: [
      ['兄弟不能白死。这话我记了一路。', '可活着的人，更得替你活出个样来。'],
      ['我这人没别的，就一条：谁动我的人，我跟谁拼命。', '所以我一直把你当后盾。'],
      ['讲义气的人，最后往往最孤单。', '你身后，站着一群讲义气的。']
    ],
    gaoyuhe: [
      ['我酒量最差，却最爱喝。因为醉了，才敢说心里话。', '那现在没喝酒，我也愿意听。'],
      ['总对别人好，累不累？累，可改不掉。', '那就先对你自己好一点，从今天开始。'],
      ['我最怕的，是大家需要我的时候，我什么都做不了。', '你递出去的那碗热水，就是最大的本事。']
    ],
    zhaomanshi: [
      ['我看得见结局，却常常无力改变。这比不知道更折磨人。', '可你每试着改一次，结局就多一条岔路。'],
      ['预知不是祝福，是诅咒。我越来越信这句话了。', '那我们就赌，诅咒也能被打破。'],
      ['有些未来，我不忍说出口。', '那就藏好，等它自己过去。']
    ],
    liuyijing: [
      ['真与假之间，只隔一层幻象。我造了太多，快分不清了。', '你心里那份真，一直都在。'],
      ['人们宁愿信温柔的假象，也不愿看残忍的真相。', '所以你才最懂，真话有多重。'],
      ['我骗过很多人，唯独不敢骗你。', '那我可得好好记着。']
    ],
    yanbaihui: [
      ['藏在暗处最安全，我一直这么活过来的。', '可光里，也有你的位置。'],
      ['没人看得见我，也就没人伤害我。', '看得见你的人，从没想伤害你。'],
      ['我想试试，走到光里。', '我陪你，一步一步走。']
    ],
    baoshixu: [
      ['一枪一个，是我的原则。可这里没有重来键。', '所以你的原则，该换换了。'],
      ['我总怕自己，把鼠标变成扣在人命上的扳机。', '你肯怕，就说明你还没变成那样。'],
      ['放下枪，是我做过最难的决定。', '也是最对的一个。']
    ],
    liwenbo: [
      ['站在讲台上我是老师，走出教室，我也只是个大四学生。', '这两个身份，你一直背得很好。'],
      ['老师的责任，是引导学生自己找到答案。', '那这道题，我们一起找。'],
      ['我总想调和一切，却怕在最该出手时犹豫。', '你已经出手了，比谁都及时。']
    ]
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
  var EFFECT_STEPS = { pickup: 1, heal: 1, exp: 1, dark: 1, calm: 1, bond: 1, contact: 1, hurt: 1, theft: 1, equipDrop: 1, scare: 1, truth: 1, stamina: 1, treat: 1 };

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
    ['overlay-shop', 'overlay-status', 'overlay-outside', 'overlay-ending', 'overlay-gallery', 'overlay-scare', 'overlay-confirm'].forEach(function (id) {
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
    hunger: 100, thirst: 100, stamina: 100, maxStamina: 100, skillEnhance: 0, skill2Enhance: 0, enhanceUsed: {},
    callDay: -1, callCount: 0,
    level: 1, exp: 0, cycle: 1,
    day: 1, period: 0, weekday: 0, cleared: {}, curLoc: null,
    queue: [], stepIdx: 0, itemSelected: null, solved: {},
    // 新系统：天气 / 舒适度 / 心情 / 健康 / 服装 / 仓库
    weather: 'sunny', comfort: 80, mood: 80, health: 100, sick: false,
    outfit: 'default', outfitOwned: { default: true }, warehouse: {}, stolen: {},
    guideMet: false, adminMet: false, adminAppt: null, mallIntro: false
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
    $('hunger').textContent = state.hunger;
    $('thirst').textContent = state.thirst;
    $('stamina').textContent = state.stamina + '/' + (state.maxStamina || 100);
    var need = expNext(state.level);
    $('exp').textContent = state.exp + ' / ' + need;
    $('expmeter').style.width = Math.min(100, Math.round(state.exp / need * 100)) + '%';
    // 天气 / 舒适度 / 心情 / 健康
    var wEl = $('weather-text'); if (wEl) wEl.textContent = weatherLabel();
    var wWrap = $('stat-weather'); if (wWrap) wWrap.title = (WEATHERS[state.weather] || WEATHERS.sunny).note;
    var cfEl = $('comfort'); if (cfEl) cfEl.textContent = state.comfort;
    var mdEl = $('mood'); if (mdEl) mdEl.textContent = state.mood + ' ' + moodLabel();
    var hlEl = $('health'); if (hlEl) hlEl.textContent = state.sick ? '生病' : state.health;
    var hlWrap = $('stat-health'); if (hlWrap) hlWrap.className = 'stat health' + (state.sick ? ' sick' : '');
    var mdWrap = $('stat-mood'); if (mdWrap) mdWrap.className = 'stat mood' + (state.mood < 30 ? ' low' : '');
    var c = state.char;
    if (c) {
      var avatar = $('ps-avatar'); if (avatar) avatar.src = c.portrait;
      var pn = $('ps-name'); if (pn) pn.textContent = c.name;
      var ps = $('ps-sub'); if (ps) ps.textContent = c.tag + ' · Lv.' + state.level;
    }
    // 同步档案面板数值（若面板已渲染）
    var psHp = document.getElementById('pstat-hp'); if (psHp) psHp.textContent = state.hp;
    var psHpMax = document.getElementById('pstat-hpmax'); if (psHpMax) psHpMax.textContent = state.maxHp;
    var psDark = document.getElementById('pstat-dark'); if (psDark) psDark.textContent = state.dark;
    var psHunger = document.getElementById('pstat-hunger'); if (psHunger) psHunger.textContent = state.hunger;
    var psThirst = document.getElementById('pstat-thirst'); if (psThirst) psThirst.textContent = state.thirst;
    var psStamina = document.getElementById('pstat-stamina'); if (psStamina) psStamina.textContent = state.stamina + '/' + (state.maxStamina || 100);
    applyWeatherFx();
  }

  function expNext(lv) { return Math.round(80 * Math.pow(1.3, lv - 1)); }

  // 饥饿/口渴随时段衰减，归零则拖垮健康（健康过低再由 healthStrain 蚕食 HP）
  function decayNeeds(periods) {
    var p = periods || 1;
    state.hunger = Math.max(0, state.hunger - NEED_DECAY.hunger * p);
    state.thirst = Math.max(0, state.thirst - NEED_DECAY.thirst * p);
    if (state.hunger <= 0 || state.thirst <= 0) {
      state.health = Math.max(1, state.health - NEED_PENALTY.health);
      state.dark = Math.min(100, state.dark + NEED_PENALTY.dark);
      playSound('hurt');
      toast((state.hunger <= 0 ? '你饿得胃里绞痛，' : '你渴得嗓子冒烟，') + '身体被一点点拖垮——健康值 -10，再这样下去 HP 也保不住……（去超市或食堂补充食水）');
    }
    healthStrain();
    syncTopbar();
  }

  // 健康值持续作用于 HP：<20 重度掉血，<40 轻度掉血，≥70 且无病时缓慢回血
  function healthStrain() {
    if (state.health < HEALTH_STRAIN.critical) {
      state.hp = Math.max(1, state.hp - HEALTH_STRAIN.criticalHp);
      toast('你浑身发虚，连站立都在发抖——健康值岌岌可危，HP -' + HEALTH_STRAIN.criticalHp + '（去医务室或医院治疗）');
    } else if (state.health < HEALTH_STRAIN.low) {
      state.hp = Math.max(1, state.hp - HEALTH_STRAIN.lowHp);
    } else if (state.health >= HEALTH_STRAIN.regen && !state.sick) {
      state.hp = Math.min(state.maxHp, state.hp + HEALTH_STRAIN.regenHp);
    }
  }

  // 体力值：随探索衰减，归零则透支晕倒（健康受损）（心情低落时体力消耗更快）
  function decayStamina(n) {
    var cost = n || 12;
    if (state.mood < 30) cost = Math.round(cost * 1.3);
    state.stamina = Math.max(0, state.stamina - cost);
    syncTopbar();
    if (state.stamina <= 0) {
      state.health = Math.max(1, state.health - STAMINA_COLLAPSE);
      forceSleep();
    }
  }
  function forceSleep() {
    playSound('sleep');
    state.stamina = state.maxStamina || 100;
    state.hp = state.maxHp;
    state.hunger = Math.max(0, state.hunger - 10);
    var skip = (PERIODS.length - state.period) || PERIODS.length;
    advanceTime(skip);
    state.slept = true;
    syncTopbar();
    syncTime();
    $('game-bg').src = 'assets/bg/dorm.jpg';
    $('loc-label').textContent = '宿舍';
    state.curLoc = 'dorm';
    toast('你的双腿一软，眼前阵阵发黑——你勉强挪回宿舍，一头栽倒在床上，昏睡了过去……（体力透支，健康 -' + STAMINA_COLLAPSE + '）');
    toast('再睁眼时已是 ' + weekdayLabel() + ' 清晨。体力恢复了，但这一天已经溜走。（提示：留意体力，用热汤和休息提前补足）');
  }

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

  function timeLabel() { return '第 ' + state.day + ' 天 · ' + PERIODS[state.period] + ' · ' + weekdayLabel() + ' · ' + weatherLabel(); }
  function advanceTime(n) {
    var steps = n || 1;
    for (var i = 0; i < steps; i++) {
      state.period += 1;
      // 心情随舒适度缓慢漂移（舒适度高则心情回暖，反之低落）
      state.comfort = calcComfort();
      state.mood = Math.max(0, Math.min(100, state.mood + Math.round((state.comfort - state.mood) * 0.15)));
      if (state.period >= PERIODS.length) {
        state.period -= PERIODS.length;
        state.day++;
        state.weekday = (state.weekday + 1) % 7;
        onNewDay();
      }
    }
    if (state.period === 4) { onMidnight(); }
  }
  function syncTime() { $('time-text').textContent = timeLabel(); }

  // ---------- 新的一天：天气轮换 / 生病判定 / 健康变化 ----------
  function onNewDay() {
    var oldW = state.weather;
    state.weather = rollWeather();
    if (oldW !== state.weather) {
      var w = WEATHERS[state.weather];
      toast('天气转变：' + w.icon + ' ' + w.name + ' —— ' + w.note);
    }
    // 生病判定：基础 8%；雨雪天穿错衣服 +12%；舒适度 < 30 再 +10%；已生病则不重复
    if (!state.sick) {
      var chance = 0.08;
      if ((state.weather === 'rain' || state.weather === 'snow') && !outfitSuitable(state.outfit, state.weather)) chance += 0.12;
      if (calcComfort() < 30) chance += 0.10;
      if (state.health < 50) chance += 0.08;
      if (Math.random() < chance) {
        state.sick = true;
        playSound('hurt');
        toast('你着凉了，开始发烧——身体滚烫，四肢无力。生病期间只能前往宿舍、医务室或医院。');
      } else {
        state.health = Math.min(100, state.health + 5); // 无病则缓慢恢复
      }
    } else {
      state.health = Math.max(1, state.health - 10); // 带病硬扛则恶化
    }
    state.comfort = calcComfort();
    // 心情每天向舒适度回落
    state.mood = Math.max(0, Math.min(100, state.mood + Math.round((state.comfort - 60) * 0.2)));
    syncTopbar();
  }

  // ---------- 午夜：强制回宿舍休息 ----------
  function onMidnight() {
    playSound('sleep');
    var skip = 1; // 午夜之后到次日清晨
    state.period = 0;
    state.day++;
    state.weekday = (state.weekday + 1) % 7;
    onNewDay();
    state.hp = Math.max(1, state.hp - 5);
    state.stamina = Math.max(30, state.stamina);
    state.slept = true;
    if (state.sick) { state.health = Math.max(1, state.health - 8); toast('你在病中昏睡了过去，病情没有好转……'); }
    toast('午夜已至，宿舍楼的铁门轰然合拢——你被值班的声音赶回了床上。（时间跳至 ' + weekdayLabel() + ' 清晨）');
    syncTopbar();
    syncTime();
    // 若在剧情中，直接结束当前地点流程
    if (state.queue && state.stepIdx < state.queue.length) {
      state.queue = [];
      state.stepIdx = 0;
    }
    saveProgress(false);
  }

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
    state.hunger = 100;
    state.thirst = 100;
    state.stamina = 100;
    state.maxStamina = 100;
    state.skillEnhance = 0;
    state.skill2Enhance = 0;
    state.enhanceUsed = {};
    state.callDay = -1;
    state.callCount = 0;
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
    // 新系统初始化
    state.weather = rollWeather();
    state.comfort = calcComfort();
    state.mood = 80;
    state.health = 100;
    state.sick = false;
    state.outfit = 'default';
    state.outfitOwned = { default: true };
    state.warehouse = {};
    state.stolen = {};
    state.guideMet = false;
    state.adminMet = false;
    state.adminAppt = null;
    state.mallIntro = false;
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
      S('旁白', null, '十年前，雁回学院的鱼洄湖里，溺死过一个学生。没人知道那晚的湖底，究竟发生了什么。'),
      S('旁白', null, '自那以后，每隔几年，就有十七名学生在一夜之间「集体失联」，又同样地被「找回」——只是再没人能说出，失联的那一夜，自己究竟去了哪里。'),
      S('旁白', null, '他们被称作「觉醒者」。所谓的试炼，其实是一场被反复重启的冥婚：有人把活人当作祭品，摆进黑气弥漫的喜堂，以生祭死，以阳养阴。'),
      S('旁白', null, '鱼洄湖的黑水，是这一切的源头；校门，是困住所有人的结界入口；而散落在校园与城外各处的线索——暮钟楼、沉鼓楼、商场、医院、派出所、消防局——都在指向同一个答案。'),
      S('旁白', null, '今年，轮到你了。'),
      S(c.name, c.portrait, c.opening[0]),
      S('旁白', null, '——试炼，即将开始。')
    ];
  }

  function buildOutsideLinkSteps() {
    return [
      S('旁白', null, '踏出校门，整座雁回城都浸在同一种黏稠的夜色里。你终于明白——校园的结界之外，从未有过真正的「安全区」。'),
      S('旁白', null, '晶磊商场的镜、暮钟楼的钟、沉鼓楼的鼓，藏着同一桩旧案的三个碎片；医院、派出所、消防局留下的记录，则指向同一群「失联的人」。'),
      S('旁白', null, '而它们最终，都连回鱼洄湖底那汪黑水，连回你此刻站着的地方。')
    ];
  }

  // ---------- 镜格商城：店铺场景构造 ----------
  var MALL_SHOP_IDS = MALL_SHOPS.map(function (s) { return s.id; });
  function mallShopById(id) {
    for (var i = 0; i < MALL_SHOPS.length; i++) if (MALL_SHOPS[i].id === id) return MALL_SHOPS[i];
    return null;
  }
  var MALL_FIRST_TALK = {
    mall_store: [
      S('阿满', portrait('mall_clerk'), '（柜台后的圆脸店主一边扫码一边招呼你）哟，稀客！外头乱成那样，你还有心思逛商场？'),
      S('阿满', portrait('mall_clerk'), '别管外头怎么传，我这儿货全：药、水、绷带，要啥有啥。钱货两讫，童叟无欺。'),
      { type: 'shop', mode: 'mall_store' },
      S('阿满', portrait('mall_clerk'), '（他一边找零一边压低声音）对了，四楼那家……晚上别一个人去。我是说真的。')
    ],
    mall_cloth: [
      S('苏绣娘', portrait('mall_tailor'), '（服装店里蒸汽熨斗嘶嘶作响，一位盘着发髻的裁缝抬起头）来了？看看料子？'),
      S('苏绣娘', portrait('mall_tailor'), '这天气说变就变——雨要雨衣，雪要棉袄。人啊，得学会给自己添衣。'),
      { type: 'shop', mode: 'mall_cloth' },
      S('苏绣娘', portrait('mall_tailor'), '衣服合身了，心也就定了三分。去吧，孩子。')
    ],
    mall_food: [
      S('老灶', portrait('mall_chef'), '（后厨的火焰腾地窜起半米高，掌勺的大厨头也不回）坐！'),
      S('老灶', portrait('mall_chef'), '外头的事我听说了。天塌下来，饭也得吃——热乎的饭菜下肚，人才有力气扛事。'),
      { type: 'shop', mode: 'mall_food' },
      S('老灶', portrait('mall_chef'), '（他把最后一块肉夹进你碗里）吃干净。糟蹋粮食的人，天收。')
    ],
    mall_tea: [
      S('小满', portrait('mall_teagirl'), '（奶茶店的甜香混着茉莉味儿，扎马尾的茶艺师冲你眨眨眼）常规配方，还是隐藏款？'),
      S('小满', portrait('mall_teagirl'), '心情不好的时候，甜的就是对的。这是本店宗旨～'),
      { type: 'shop', mode: 'mall_tea' },
      S('小满', portrait('mall_teagirl'), '（她把奶茶递给你，杯壁上画了个小太阳）送你的。愿你的晴天多一点。')
    ],
    mall_acc: [
      S('阿银', portrait('mall_acc'), '（饰品店安静得能听见錾刀的声音，银匠抬眼看你）不是来买首饰的。你是来「求点什么」的。'),
      S('阿银', portrait('mall_acc'), '（他从绒布上拿起一枚平安扣）银器辟邪，铃铛定神。戴着吧——比你攥紧拳头管用。'),
      { type: 'shop', mode: 'mall_acc' },
      S('阿银', portrait('mall_acc'), '（你付钱时，他只收了一半）另一半，等你出了那扇门再给。')
    ]
  };
  var MALL_RETURN_TALK = {
    mall_store: '（阿满正在盘货，冲你扬了扬下巴）又来啦？自己挑。翻乱了我可要生气。',
    mall_cloth: '（苏绣娘正在给一件大衣锁边）今天的天气……嗯，你自己看，该添哪件。',
    mall_food: '（老灶把锅铲敲得铛铛响）老位置坐！还是老样子？',
    mall_tea: '（小满摇晃着雪克杯）今天这杯，给你多加了三分甜～',
    mall_acc: '（阿银擦拭着一枚银镯）来了。最近……戴着的那个物件，还稳吗？'
  };
  // 商城偶遇同伴：随机遇到一位已结识角色，好感 +5
  function mallEncounterSteps() {
    var met = [];
    CHARACTERS.forEach(function (ch) {
      if (ch.id !== state.char.id && state.met[ch.id]) met.push(ch);
    });
    if (met.length === 0 || Math.random() > 0.4) return [];
    var ch = met[Math.floor(Math.random() * met.length)];
    var lines = [
      S(ch.name, ch.portrait, '（在货架间转角撞见你）……是你？没想到会在这儿碰到。'),
      S(ch.name, ch.portrait, '一起逛逛吧。两个人总比一个人稳当些。'),
      { type: 'bond', id: ch.id, val: 1 }
    ];
    return [S('旁白', null, '转过货架，你竟在镜格商城里遇到了熟人——' + ch.name + '。')].concat(lines);
  }
  function buildMallShopSteps(locId) {
    var shop = mallShopById(locId);
    if (!shop) return [];
    state['met_' + shop.npc] = true;
    var steps = [];
    if (!state['shopMet_' + locId]) {
      state['shopMet_' + locId] = true;
      steps = (MALL_FIRST_TALK[locId] || []).slice();
    } else {
      steps = [S(shop.npcName.split(' · ')[1] || shop.npcName, portrait(shop.npc), MALL_RETURN_TALK[locId] || '（店主朝你点点头。）'), { type: 'shop', mode: locId }];
    }
    // 偶遇同伴（好感 +5）
    var enc = mallEncounterSteps();
    if (enc.length) steps = steps.concat(enc);
    return steps;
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
        S('旁白', null, '鱼洄湖的水面黑得像一面镜子，倒映着另一个你，和另一片天。'),
        S(c.name, c.portrait, '十年前的溺亡者……那汪黑水，怕不是从那时候就盯上人了。')
      ],
      folk: [
        S('旁白', null, '纸扎铺隐在巷尾，朱红的纸轿和惨白的纸人，全都在门后静静地等着。'),
        S(c.name, c.portrait, '喜堂、冥婚……这里的东西，件件都透着不祥。')
      ],
      saige: [
        S('旁白', null, '闭店后的晶磊商场死寂无声，只有扶梯还在自顾自地转。'),
        S(c.name, c.portrait, '镜子里……是不是有东西，跟着我一起动了？')
      ],
      belltower: [
        S('旁白', null, '暮钟楼四檐挑向夜空，檐下的铜铃无风自动，叮叮地响。'),
        S(c.name, c.portrait, '这钟声，不该在这个时辰响起。')
      ],
      drumtower: [
        S('旁白', null, '沉鼓楼深处，一面面蒙尘战鼓沉默地立着，鼓皮上似有暗红的纹路。'),
        S(c.name, c.portrait, '有人在敲鼓。一下，一下，敲得人心口发紧。')
      ]
    };
    return map[locId] || [];
  }

  function buildSteps(locId) {
    var c = state.char;
    if (window.STORIES && window.STORIES[c.id] && window.STORIES[c.id][locId]) {
      return maybeGuideIntro(window.STORIES[c.id][locId], locId);
    }
    var steps;

    if (locId === 'gate') {
      steps = [
        S('系统', null, '欢迎来到雁回学院。十七名觉醒者，已被卷入「幸存者试炼」。'),
        S('系统', null, '规则只有一条——让其余所有人出局，你才能活着离开。拒绝者，将被「黑化」侵蚀。'),
        S('系统', null, '出去的路，只有成为最后的幸存者。祝你好运。'),
        S('邱国铸', P('qiuguozhu'), '……你也被卷进来了。我是学生会副主席邱国铸。这里没有官方救援，只能靠我们自己。'),
        S('邱国铸', P('qiuguozhu'), '先别慌。我提议我们先结盟，至少能互相照应。你愿意相信我吗？'),
        choiceStep('你的第一反应是？', [
          { label: '相信国铸，先搞清楚状况', dark: 0 },
          { label: '这是不是你在搞鬼，副主席？', dark: 10 }
        ]),
        S(c.name, c.portrait, c.opening[0]),
        S(c.name, c.portrait, c.opening[1]),
        S(c.name, c.portrait, c.opening[2]),
        S('旁白', null, '（你决定先熟悉校园，寻找幸存者与线索。前往【操场】。）')
      ];
    } else if (locId === 'playground') {
      steps = [
        S('高语荷', P('gaoyuhe'), '你也没事，太好了……我、我只找到这个。'),
        S('高语荷', P('gaoyuhe'), '一点白酒。我酒量最差却最爱喝……你拿着吧，能提神，也能当药引子。'),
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
        S('王姨', 'assets/portraits/wangyi.jpg', '（从打饭窗口探出头）同学，饿坏了吧？灶上的饭菜还热着，别空着肚子熬。'),
        S('王姨', 'assets/portraits/wangyi.jpg', '米面主食、热汤都有，收你几个铜板。吃口热的，喝口水，才撑得到明天。'),
        { type: 'shop', mode: 'canteen' },
        S('旁白', null, '背包里可以「合成」道具：绷带 + 烈酒 → 治疗药剂；打火机 + 烈酒 → 燃烧瓶。烈酒只有一份，要慎重。'),
        craftGateStep('打开背包，合成一件道具后再继续（合成会立即推进剧情）。')
      ];
    } else if (locId === 'gym') {
      steps = [
        S('鲍诗序', P('baoshixu'), '……到我了。不好意思，试炼的规则：要么你出局，要么我出局。'),
        S('鲍诗序', P('baoshixu'), '我玩 FPS，从来一枪一个。但这里没有重来键……来吧。'),
        { type: 'battle' },
        S('鲍诗序', P('baoshixu'), '……是我输了。'),
        choiceStep('他已成待宰之躯。你的选择？', [
          { label: '处决他，永绝后患', dark: 25 },
          { label: '放过他，留一条命', dark: 0, flag: 'spare' }
        ]),
        ifSay('spare', '鲍诗序', P('baoshixu'), '……谢了。作为答谢，提醒你一句：图书馆里有人在等你。小心，她的话，能「操控」你。'),
        S('旁白', null, '（体育馆一战告一段落。【图书馆】已可进入，也可顺路去【宿舍】翻找旧物。）')
      ];
    } else if (locId === 'library') {
      steps = [
        S('李睿丹', P('liruidan'), '……你来了。我就知道，你一定会来。'),
        S('李睿丹', P('liruidan'), '别那么看着我。我不会伤害你——除非，你非要挣扎。'),
        S('李睿丹', P('liruidan'), '那么现在，告诉我你的选择吧。'),
        choiceStep(c.dilemma.Q, [
          { label: c.dilemma.A.label, dark: c.dilemma.A.dark },
          { label: c.dilemma.B.label, dark: c.dilemma.B.dark, flag: c.dilemma.B.resist ? 'resist' : null }
        ]),
        S('旁白', null, '她走后，你在古籍区最深处的暗格里，寻到那本没有署名的「古书」——封皮的纹路，与宿舍里那几页手稿同源。'),
        pickupItem('gushu', 1, '获得「古书」×1'),
        S('旁白', null, '翻开同一处创口，那句话再次浮现。这一次，它终于完整。'),
        S('旁白', null, '（图书馆的谜团暂告一段落。【鱼洄湖】已可进入；校外的【镜格商场】【谯楼】【沉鼓楼】【纸扎铺】还散落着真相碎片，集齐后终局方会显现。）')
      ];
    } else if (locId === 'dorm') {
      steps = [
        S('旁白', null, '433 与 231 的宿舍铁门半掩。你在床头翻到几页零散的手稿，读罢又依原样折好放了回去。'),
        S('旁白', null, '手稿上写着：试炼的出口，从来不是杀戮，而是「别让自己变成怪物」。你隐约觉得，与这行字同源的东西，藏在别处。'),
        S('旁白', null, '（你放回手稿，离开了宿舍。）')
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
        S('旁白', null, '你穿过垂柳，来到鱼洄湖边。水面平得像一面黑镜，倒映着另一座鱼洄湖——和另一个「你」。'),
        S('旁白', null, '岸边竖着一块被水泡得发青的石碑，字迹时隐时现：十年前，有个学生在这里溺亡，绝望从他身上漫出来，把整座湖都染成了黑色。'),
        S('旁白', null, '湖面漾开一圈涟漪。水底传来一个不属于任何人的声音：「你们的力量，都从这水里来。水最诚实——它能把你心里的一滴执念，涨成一片淹没你的湖。」'),
        S(c.name, c.portrait, '黑化的源头……原来在这里。'),
        S('旁白', null, '你望着湖中自己的倒影，它似乎不再那么陌生。守住这潭水，别让它漫出来——这，才是终结试炼的资格。'),
        { type: 'exp', val: 40, text: '你从鱼洄湖的水光里，读懂了「黑化」的由来。' }
      ];
    } else if (locId === 'saige') {
      steps = [
        S('旁白', null, '你从停运的 B1 层钻出，踏进午夜后的晶磊商场。白日里人声鼎沸的中庭，此刻只剩半壁残亮的霓虹。'),
        S('旁白', null, '扶梯无声运转，货架上风干的彩带一飘一飘。某个背对你的服装模特，好像换了个姿势。'),
        S('旁白', null, '你在一根立柱上看到血书般的告示：「市廛异闻：闭市之后，勿照镜，勿回望，勿应无人之呼。」'),
        S(c.name, c.portrait, '这不是普通的商场……这里也被人「摆」了什么阵。'),
        S('旁白', null, '你在中庭捡到半张烧焦的票根，背面写着：商场是另一面鱼洄湖——把人的执念，映成走不出的镜像。'),
        { type: 'exp', val: 45, text: '你从晶磊商场的镜像里，又拼出一块「黑化之源」的残图。' }
      ];
    } else if (locId === 'belltower') {
      steps = [
        S('旁白', null, '你穿过无人的钟沉鼓楼广场，仰头望向暮钟楼。四层檐角挂满的铜铃，明明无风，却响了一夜。'),
        S('旁白', null, '楼门虚掩。楼梯盘旋向上，每一级都像踩在某种旧日的心跳上。'),
        S('旁白', null, '墙上一方残碑，字迹斑驳：「谯楼立六百载，报时则有，误时则灾。子夜勿鸣，鸣则招魂。」'),
        S(c.name, c.portrait, '招魂……那些被钟声叫醒的，会是当年的「出局者」吗。'),
        S('旁白', null, '你从暮钟楼旧物里翻到一枚古钱，背面刻着与你那本古书扉页相似的纹路。'),
        { type: 'exp', val: 45, text: '暮钟楼残碑与古书互证，你对试炼里「时间」的秘密又近了一步。' }
      ];
    } else if (locId === 'drumtower') {
      steps = [
        S('旁白', null, '与暮钟楼遥相对望的沉鼓楼，在夜色里像一头蹲伏的巨兽。楼上的鼓，一声不响，却仿佛都在等你。'),
        S('旁白', null, '鼓面落满灰尘，唯有几面鼓上留着新的指痕，一圈一圈，像谁刚刚绝望地挠过。'),
        S('旁白', null, '鼓谱残页被你一点点拼回原样，页末浮出一行血书：「鼓者，心之鸣也。心死，则鼓自鸣。」'),
        S(c.name, c.portrait, '所以这楼里自己响的鼓，其实是那些死掉的「心」在叫。'),
        S('旁白', null, '你临走前，把最后一面鼓的鼓面轻轻按稳。鼓声停了，你的心，却更沉了。'),
        { type: 'exp', val: 45, text: '沉鼓楼的血书，让你读懂了「黑化」最后一段伏笔。' }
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
      // 生病时来医院：直接输液治疗，痊愈后跳到次日清晨
      if (state.sick) {
        steps.push(S('沈医生', portrait('doctor'), '（她注意到你通红的脸颊，伸手一探，眉头拧紧）这么烫还到处乱走？不能再拖了。输液，留观，今晚就住在观察室。'));
        steps.push({ type: 'treat', loc: 'hospital' });
      }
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
        { type: 'exp', val: 25, text: '派出所的记录，揭开了罗霆在试炼之外的另一重身份。' }
      ];
    } else if (locId === 'firestation') {
      steps = [
        S('旁白', null, '你找到那家消防局。红色消防车整整齐齐停在库里，车灯蒙尘，出勤记录停在多年以前。'),
        S('旁白', null, '你翻看值班簿，最后一次出动，方向直指学校——「鱼洄湖溺水救援」，结果一栏只写了个「无」。'),
        S(c.name, c.portrait, '十年前……湖里那个溺亡的学生，最后也没被救回来。'),
        S('旁白', null, '你在器械柜里寻到还能用的急救物资，顺手带上。'),
        pickupItem('zhitongyao', 1, '获得「止痛药」×1'),
        S('赵消防', portrait('fire'), '十年前那趟，我就在车上。湖水冷得刺骨，我们捞到天快亮，只捞上一把湿透的纸钱。'),
        S('赵消防', portrait('fire'), '火来喊我，人出事了也喊我。别再让「捞不着」这种事，又重演一遍。'),
        { type: 'contact', id: 'fire', text: '（赵消防的号码已存入通讯录）' },
        { type: 'exp', val: 25, text: '消防局的旧记录，把鱼洄湖那桩溺亡旧事钉在了时间线上。' }
      ];
    } else if (locId === 'office') {
      steps = [
        S('旁白', null, '你推开办公室虚掩的门。日光灯一明一暗地闪着，桌上一杯凉透的茶，还冒着最后一丝热气。'),
        S('旁白', null, '教师办公区空无一人。你翻到一份《学生请假汇总表》，试炼当晚，十七个名字整齐地列在「事假」一栏——唯独没有你自己。'),
        S(c.name, c.portrait, '我们是被「叫」来的。这场试炼，从一开始就是有人安排好的。'),
        S('旁白', null, '你在抽屉里发现一张泛黄的便签，落款画着一枚熟悉的徽记，字迹像极了团委书记罗霆：「名单已定，十七人，一个也不能少。」'),
        { type: 'exp', val: 30, text: '办公室里这枚徽记，把罗霆的操控痕迹又拼上了一块。' }
      ];
    } else if (locId === 'admin') {
      // 行政楼：首次见面 + 突脸剧情（仅一次）；重访需电话预约
      if (!state.adminMet) {
        state.adminMet = true;
        steps = [
          S('旁白', null, '行政楼比教学楼更旧，走廊尽头的灯管嗡嗡作响。你循着「档案室」的铜牌，推开那扇绿漆斑驳的木门。'),
          S('温故先生', portrait('archivist'), '（一位戴着老花镜的先生从档案架后直起身，掸了掸袖口的灰）稀客。多少年了，头一个走进这间屋子的学生。'),
          S('温故先生', portrait('archivist'), '温故，温故而知新的温故。学校里大大小小的旧事，都在我这四百个铁皮柜里睡着。'),
          S('温故先生', portrait('archivist'), '你想问什么？鱼洄湖？十年前那桩事？还是——这场「试炼」？'),
          { type: 'scare', img: 'assets/bg/admin_scare.jpg', text: '你身后那排顶到天花板的档案柜，忽然齐齐震了一下——最上一层的卷宗哗啦啦滑出半截，纸页无风自动，哗地翻到同一页：一列被红笔圈住的名字。下一瞬，一张惨白的脸从柜缝里挤了出来，几乎贴上你的鼻尖！', dark: 8 },
          S('温故先生', portrait('archivist'), '（头也不抬）别理它。老房子的脾气，见生人就这样。你要看的东西，不归它管。'),
          S('温故先生', portrait('archivist'), '（他抽出一份牛皮纸档案，轻轻放在你面前）自己看吧。看完，记得放回原处——档案这东西，少一页，就少一段真相。'),
          S('旁白', null, '档案封面写着：《2016 学年度 · 鱼洄湖溺水事件 · 结案卷》。里面夹着一张泛黄的处分决定：「团委书记罗某，因组织活动疏于管理……通报批评」。'),
          S('旁白', null, '另有半页手写批注，字迹潦草：「她不止办了一次。名单年年都在。十七人，一个不少。」'),
          S('温故先生', portrait('archivist'), '（他替你合上卷宗）看明白了吧。这学校发生的每一件事，纸都记得。纸比人长情。'),
          S('温故先生', portrait('archivist'), '以后想查什么，先打电话给我约时间——档案室不是菜市场，我也不是随时都在。（留个号码，写在门房的黑板上）'),
          { type: 'contact', id: 'archivist', text: '（温故先生的号码已存入通讯录 · 重访需电话预约）' },
          { type: 'exp', val: 35, text: '行政楼的旧档案，把罗霆与十年前那桩溺亡事件钉在了一起。' }
        ];
      } else if (state.adminAppt === state.day) {
        state.adminAppt = null;
        steps = [
          S('旁白', null, '档案室的门虚掩着，油墨与旧纸的味道扑面而来。温故先生果然在等你。'),
          S('温故先生', portrait('archivist'), '守时。好习惯。（他指了指桌上已经抽好的几份卷宗）今天这几份，你可以慢慢看。'),
          S('旁白', null, '你翻到一份《历年学生失踪情况统计》：试炼的年份，失踪人数一栏，恰好都是「十七」。'),
          S('温故先生', portrait('archivist'), '每一届都少十七个人，每一届都「查无此事」。你不觉得，这四个字才最吓人么。'),
          { type: 'exp', val: 30, text: '你把「十七」这个数字，又往前数了十年。' }
        ];
      } else {
        var adminAway = [
          '门房黑板上的预约栏空空如也——温故先生今天不在。他托门卫留了张字条：「去市档案馆调卷，天黑前回。」',
          '档案室铁将军把门。黑板上写着：「除虫熏蒸，勿入。纸比人金贵。」',
          '你在档案室门口等了十分钟，只有穿堂风。隔壁办公室的老师探出头：温师傅？他给人送三十年前的学籍档案去了。'
        ];
        steps = [
          S('旁白', null, adminAway[Math.floor(Math.random() * adminAway.length)]),
          S('旁白', null, '（想见温故先生，需先在通讯录中打电话预约，他同意后当天前往即可会面。）')
        ];
      }
    } else if (locId === 'infirmary') {
      // 医务室：校医白露 + 治疗跳天
      if (state.sick) {
        steps = [
          S('旁白', null, '医务室的白炽灯亮得晃眼。你扶着门框走进去，校医白露一抬头，眉头立刻皱了起来。'),
          S('白露校医', portrait('nurse'), '烧成这样才来？坐下。（她按了按你的额头，又看了看你的喉咙）着凉转的炎症，拖不得了。'),
          S('白露校医', portrait('nurse'), '打一针，再睡一觉。这一觉要睡到明天早上——中途别醒，醒了病就白治了。'),
          { type: 'treat', loc: 'infirmary' }
        ];
      } else if (!state.contacts['nurse']) {
        steps = [
          S('旁白', null, '医务室在教学楼西侧的一层，门口挂着褪色的红十字。推门进去，消毒水的气味让紧绷的神经松了一寸。'),
          S('白露校医', portrait('nurse'), '（正在整理药柜的年轻校医回过头）同学，哪里不舒服？还是……来避难的？'),
          S('白露校医', portrait('nurse'), '这阵子学校怪怪的，来我这儿「蹭安全感」的比看病的多。行吧，坐。我给你量个血压。'),
          S('白露校医', portrait('nurse'), '身体是本钱，这话俗，但没错。你这种连轴转的，最容易积劳成疾——哪天真病倒了，可别硬扛。'),
          S('白露校医', portrait('nurse'), '留个号码。不舒服就打电话，别不好意思。医务室全天有人。'),
          { type: 'contact', id: 'nurse', text: '（白露校医的号码已存入通讯录）' },
          { type: 'heal', val: 15, text: '白露校医给你做了个简单的放松理疗，紧绷的身体轻快了不少。' },
          { type: 'exp', val: 20, text: '你记住了医务室的位置——在这里，身体的事有人管。' }
        ];
      } else {
        steps = [
          S('白露校医', portrait('nurse'), '又来啦？脸色比上次好点。（她递给你一杯温水）喝完这杯再走。'),
          { type: 'heal', val: 20, text: '一杯温水下肚，你顺了顺气，疲劳散去几分。' },
          { type: 'contact', id: 'nurse', text: '（白露校医叮嘱你按时休息）' }
        ];
      }
    } else if (locId === 'daoshi') {
      // 道士家：玄尘道长 · 降黑化商品 · 串联主剧情
      if (!state.daoshiMet) {
        state.daoshiMet = true;
        steps = [
          S('旁白', null, '老城区的巷子七拐八绕，尽头是一户挂着铜铃的门脸。门楣上的木匾写着两个字：玄尘。'),
          S('旁白', null, '你还没敲门，门就开了。一位穿灰布道袍的中年人立在门内，手里拂尘一摆。'),
          S('玄尘道长', portrait('daoshi'), '印堂发黑，眉间带煞——进来吧。你这身上的东西，跟了我一路了。'),
          S('玄尘道长', portrait('daoshi'), '（他替你斟了杯粗茶）说吧。是「水」的事，还是「心」的事？'),
          S('玄尘道长', portrait('daoshi'), '（你把鱼洄湖、黑化、十七个人的事讲了一遍，他听完久久不语）果然……又是那一汪水。'),
          S('玄尘道长', portrait('daoshi'), '黑化不是病，是心里的浊气让水养大了。杀戮压不住它，只会喂饱它。要压，得用清静的东西——符、香、铃，都是引子，真正的药，是你自己那颗没烂透的心。'),
          S('玄尘道长', portrait('daoshi'), '我这儿有几样老物件，不白送——道观的香火钱，你懂的。（他掀开柜台上的红布）净尘符、安魂香、驱邪铃，看你顺眼，随便挑。'),
          { type: 'shop', mode: 'dao' },
          S('玄尘道长', portrait('daoshi'), '（你临走时，他在你背后说）记住——那湖里困着的东西，等的是肯回头的人，不是肯杀人的。'),
          { type: 'exp', val: 35, text: '玄尘道长的话，与古书手稿里的句子遥遥呼应。' }
        ];
      } else {
        steps = [
          S('玄尘道长', portrait('daoshi'), '（他正闭目打坐，眼皮都没抬）又心浮气躁了？自己看，想要什么拿什么。'),
          { type: 'shop', mode: 'dao' },
          S('玄尘道长', portrait('daoshi'), '（你放香火钱时，他忽然开口）浊气又重了。少动杀心，多晒太阳。走吧。')
        ];
      }
    } else if (MALL_SHOP_IDS.indexOf(locId) >= 0) {
      steps = buildMallShopSteps(locId);
    } else if (locId === 'finale') {
      steps = [
        S('旁白', null, '你站在空荡的校门口。结界的微光在你身后明灭。一切，都要在此了结。'),
        S('旁白', null, '十七名觉醒者，如今只剩你一个。你轻轻闭上眼睛，等待命运的宣判。'),
        endingStep()
      ];
    }
    return maybeGuideIntro(steps, locId);
  }

  // ---------- 指引者 · 提灯人 ----------
  // 序章完成后的首次校门剧情中主动接触玩家；重访校门时大概率在场、随机提点。
  function maybeGuideIntro(steps, locId) {
    if (locId !== 'gate' || !steps || !steps.length || state.guideMet) return steps;
    state.guideMet = true;
    return steps.concat([
      S('提灯人', portrait('guide'), '（一位提着老式马灯的人，不知何时已站在校门边。灯光昏黄，照不清他的脸）……醒了就好。'),
      S('提灯人', portrait('guide'), '叫我提灯人就行。这盏灯照过一届又一届的「试炼」，我也送走过……不少像你这样的孩子。'),
      S('提灯人', portrait('guide'), '记住三件事：图书馆的古籍区，藏着能救你命的东西；校外各地散落着真相的碎片，集齐它们才有活路；还有——别让那股黑气，爬满你的心。'),
      S('提灯人', portrait('guide'), '（他把灯往你面前照了照）天冷了记得添衣，饿了要吃饭，病了要治。这试炼杀人，先杀的是不会照顾自己的人。'),
      S('提灯人', portrait('guide'), '我会常在校门这儿守着。迷了路，就回来找我——但灯总有照不到的时候，我不一定在。')
    ]);
  }

  var GUIDE_AWAY = [
    '（校门边空荡荡的，只有那盏马灯还挂在门柱上，灯罩蒙着灰——他不在。）',
    '（你等了片刻，只有夜风卷着落叶擦过脚边。提灯人今晚没有出现。）',
    '（地上有一道用灯油画出的箭头，指向图书馆的方向——看来他先一步去查些什么了。）',
    '（门柱上的马灯不见了，灯钩还在轻轻晃。他不在这里，也不知道去了哪儿。）'
  ];
  var GUIDE_TIPS = [
    { a: '体育馆、图书馆那些地方都有一道「门槛」——等级不够，门不会为你开。多重访熟悉的地方，你会自然变强。', b: '（他抬了抬灯）操场和体育馆都能练身子骨。练的时候挑对方式，出的汗才值钱。' },
    { a: '看天行事。雨雪天，操场和鱼洄湖去不得；穿错了衣裳，浑身湿透，心情也会跟着发霉。', b: '（他指了指你身上的衣服）要换衣裳，只有宿舍和商城的服装店可以。出门前，先看看天。' },
    { a: '心情糟透了的时候，喝口热奶茶、吃顿饱饭。人会垮，都是从心里先垮的。', b: '（他往商城的方向偏了偏灯）商城里有餐饮店和奶茶店，还有家饰品店——那些小玩意儿，能让人舒坦些。' },
    { a: '值钱的东西，别都揣在身上。宿舍的仓库锁得结实——当然，前提是你得记得用。', b: '（他压低了灯）这年头有贼。东西要是被偷了，去警察局报案——前提是，你先跟陈警官换过名片。' },
    { a: '解密答错、动杀念，都会喂饱那股黑气。黑气涨满一百，你的同伴会一拥而上。', b: '（他看了看你）真到那一步，医院和道士家，是仅有的两个能把它洗掉的地方。' },
    { a: '体育馆、图书馆、鱼洄湖——这三处走完，再集齐四块真相碎片，终局的门才会开。', b: '（他把灯凑近了些）碎片在晶磊商场、暮钟楼、沉鼓楼和纸扎铺。别急，一样一样找。' }
  ];
  function guideReturnSteps() {
    if (Math.random() < 0.35) {
      return [S('旁白', null, GUIDE_AWAY[Math.floor(Math.random() * GUIDE_AWAY.length)])];
    }
    var tip = GUIDE_TIPS[Math.floor(Math.random() * GUIDE_TIPS.length)];
    return [
      S('提灯人', portrait('guide'), '（那盏熟悉的马灯还亮着。他看见你，朝你晃了晃灯）来了？'),
      S('提灯人', portrait('guide'), tip.a),
      S('提灯人', portrait('guide'), tip.b)
    ];
  }

  function buildFolkLakeLinkSteps() {
    var c = state.char;
    return [
      S('旁白', null, '你正要离开，忽地想起纸扎铺里那半张烧焦的红纸——「冥婚者，以生祭死，以阳养阴。」'),
      S('旁白', null, '原来，十年前溺亡在这湖里的学生，正是被摆进喜堂的第一桩冥婚：生人被当作祭品，按进了湖心；咽不下的那口绝望，从此把整座湖都染成了黑。'),
      S('旁白', null, '所谓「试炼」，不过是同一场冥婚的轮回。团委书记罗霆把你们十七个人重新摆上喜堂，等你们像当年的祭品一样，一个接一个「黑化」、出局。'),
      S(c.name, c.portrait, '当年的活供，就是这潭水的源头……而现在，轮到我们了。'),
      S('旁白', null, '两条线索终于在你脑中连成一线：纸扎铺的喜堂是开端，鱼洄湖的黑水是代价，而终局，是要你去偿还这笔旧账。'),
      { type: 'exp', val: 25, text: '你把纸扎铺的真相与湖底的旧事串了起来，对试炼的把控又深了一层。' }
    ];
  }

  function buildDormFolkLinkSteps() {
    var c = state.char;
    return [
      S('旁白', null, '红纸上的「活供」二字，让你想起怀中古书扉页的话——「试炼的出口，从来不是杀戮，而是别让自己变成怪物。」'),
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
      [ { type: 'exercise', mode: 'playground', text: '跑道上空无一人。你活动开手脚，打算练上一练——出出汗，把体力上限往上顶一顶。' } ],
      [ S('旁白', null, '球门后似乎站着一个人影。你追过去，那里只剩一只轻轻滚动的空水瓶。'), { type: 'dark', val: 2, text: '疑神疑鬼的念头，让你有些不安。' } ]
    ],
    cafeteria: [
      [ { type: 'pickup', item: 'dahuoji', qty: 1, msg: '获得「打火机」×1', text: '你在后厨灶台边，捡起一只被遗忘的打火机。' } ],
      [ { type: 'pickup', item: 'food_meal', qty: 1, msg: '获得「盒饭」×1', text: '保温柜里还剩一盒温热的盒饭，你把它收进了背包。' } ],
      [ { type: 'pickup', item: 'drink_soup', qty: 1, msg: '获得「热汤」×1', text: '后厨锅里还温着一锅热汤，你盛了一碗装好。' } ],
      [ { type: 'pickup', item: 'food_bread', qty: 1, msg: '获得「面包」×1', text: '餐台角落里放着一袋没拆封的面包。' } ],
      [ { type: 'heal', val: 25, text: '你在保温柜最底层找到一盒半温的盒饭，狼吞虎咽地吃下。' } ],
      [ { type: 'exp', val: 20, text: '你翻看后厨油腻的记账本，算清了这几天物资的去向。' } ],
      [ S('旁白', null, '打饭窗口的玻璃上映出你自己的脸，似乎比昨天更苍白了一点。') ]
    ],
    gym: [
      [ { type: 'battle', enemy: 'darkened' } ],
      [ { type: 'pickup', item: 'liejiu', qty: 1, msg: '获得「烈酒」×1', text: '你在更衣室某件外套的口袋里，摸到半瓶酒。' } ],
      [ { type: 'exp', val: 30, text: '你在器械区练了几组力量，肌肉记得每一次举起的重量。' } ],
      [ { type: 'exercise', mode: 'gym', text: '器械区的杠铃还留着上一组人的手温。你搓了搓手——练什么，怎么练，得先想好。' } ],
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
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在纸轿的坐垫下，摸到一板被人遗落的止痛药。' } ],
      [ { type: 'pickup', item: 'item_xuanmenxiang', qty: 1, msg: '获得「玄门香」×1', text: '你在香案下寻到三支未燃尽的细香，香灰还温着，像刚有人祭过。' } ]
    ],
    saige: [
      [ { type: 'dark', val: 3, text: '扶梯旁的穿衣镜里，你手腕上的红绳似乎比方才又紧了一圈。' }, S('旁白', null, '镜中的你，站在与你相反的位置，迟迟不肯离开。') ],
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在商场的便民药箱里，翻出一板还没过期的止痛药。' } ],
      [ { type: 'exp', val: 25, text: '你在无人的中庭坐下，对照着传单上的商场平面图，把各层出口记进心里。' } ],
      [ { type: 'heal', val: 20, text: '美食区的空气里还残留着一点烟火气，你提起精神，紧绷的神经松弛了些。' } ],
      [ { type: 'pickup', item: 'item_xingshenfu', qty: 1, msg: '获得「醒神符」×1', text: '你在试衣镜后的暗格里，摸到一张朱砂醒神符——像是有人特意镇在镜后。' } ]
    ],
    belltower: [
      [ { type: 'dark', val: 3, text: '午夜钟声本该停了，可你的耳朵里，似乎还响着它最后的那一下。' }, S('旁白', null, '你抬头，看见暮钟楼的一扇窗，轻轻合上了。') ],
      [ { type: 'exp', val: 30, text: '你沿暮钟楼楼梯一圈圈向上，数清了大明钟上的铭文，又读懂了几个「报时」的关窍。' } ],
      [ { type: 'pickup', item: 'bengdai', qty: 1, msg: '获得「绷带」×1', text: '你在暮钟楼的杂物间角落，捡到一卷被人遗落的绷带。' } ],
      [ { type: 'heal', val: 25, text: '你扶着朱红栏杆眺望整座城，夜风把心口的闷气一点点吹散。' } ],
      [ { type: 'pickup', item: 'item_cuigudan', qty: 1, msg: '获得「淬骨丹」×1', text: '你在暮钟楼藏经的木匣里，摸到一颗赤红的淬骨丹，丹香若有若无。' } ]
    ],
    drumtower: [
      [ { type: 'dark', val: 3, text: '鼓面在你转身时，又自顾自地轻响了一下，像一颗心在里头不甘地跳动。' }, S('旁白', null, '你数了数这一层的鼓——比方才，多了一面。') ],
      [ { type: 'exp', val: 30, text: '你研读那张残破的鼓谱，把「五色之鼓、各主一方」的排布牢牢记在心里。' } ],
      [ { type: 'pickup', item: 'zhitongyao', qty: 1, msg: '获得「止痛药」×1', text: '你在鼓架后的木箱里，摸到一板被人遗落的止痛药。' } ],
      [ { type: 'heal', val: 25, text: '你坐在门槛上歇了歇，远处若有若无的鼓点，像在为谁送行。' } ],
      [ { type: 'pickup', item: 'item_xuanmenxiang', qty: 1, msg: '获得「玄门香」×1', text: '你在沉鼓楼供案的香炉旁，寻到三支未燃尽的玄门香。' } ]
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
    ],
    office: [
      [ { type: 'exp', val: 25, text: '你翻到一份《学生请假汇总表》，试炼当晚，十七个人的名字整齐地列在「事假」一栏。' } ],
      [ { type: 'pickup', item: 'drink_water', qty: 1, msg: '获得「矿泉水」×1', text: '你在某位老师的桌下，摸到一瓶还没开封的矿泉水。' } ],
      [ { type: 'pickup', item: 'drink_water', qty: 1, msg: '获得「矿泉水」×1', text: '饮水机旁搁着一瓶没开封的矿泉水，你顺手拿上。' } ],
      [ { type: 'dark', val: 3, text: '墙上的挂钟，秒针突然倒着走。你分明看见，钟面的玻璃里，映着一排空荡荡的座位。' }, S('旁白', null, '你移开视线，不敢再看。') ]
    ]
  };

  // 体育馆一战的对手由玩家角色决定（玩家为鲍诗序时是吴迦宜，否则是鲍诗序）；
  // 若通关且未选「放过」即视为处决，该角色此后不再出现于任何场景
  function gymVictim() { return (state.char && state.char.id === 'baoshixu') ? 'wujiayi' : 'baoshixu'; }
  function gymVictimDead() { return !!state.cleared.gym && !state.flags.spare; }

  function buildReturnSteps(locId) {
    var steps = [];
    var victim = gymVictim();
    var pool = (RETURN_SCENES[locId] || []).filter(function (n) { return !(n.pid === victim && gymVictimDead()); });
    if (pool.length) {
      var npc = pool[Math.floor(Math.random() * pool.length)];
      steps.push(S(npc.name, npc.portrait || P(npc.pid), npc.text));
      // 有苏珈玮出现的地方，有概率碰到郑湄馨（两人形影不离）
      if (npc.pid === 'sujiawei' && Math.random() < 0.55) {
        steps.push(S('郑湄馨', P('zhengmeixin'), '（从一旁踱来）珈玮，你又在这儿。这地方人多眼杂，别总一个人乱晃。'));
        steps.push(S('苏珈玮', P('sujiawei'), '（冲你无奈一笑）看吧，我走到哪儿，她都能找过来。'));
      }
    }
    // 超市重访：可随时购物（无次数限制）
    if (locId === 'supermarket') {
      steps.push(S('旁白', null, '货架上的物资还充裕。你掏出刚攒下的金币，盘算着该补点什么。'));
      steps.push({ type: 'shop' });
    }
    // 校门重访：提灯人大概率在场提点，小概率不在（有不在的理由）
    if (locId === 'gate') {
      steps = steps.concat(guideReturnSteps());
    }
    // 食堂重访：打饭窗口照常营业，食物与饮品随时可买
    if (locId === 'cafeteria') {
      steps.push(S('王姨', 'assets/portraits/wangyi.jpg', '（掀开蒸笼，热气腾腾）又来了？饭菜都温着，想吃什么自己挑。'));
      steps.push({ type: 'shop', mode: 'canteen' });
    }
    // 商城店铺重访：店铺常驻营业，每次进店都能再次购物
    var mallShop = mallShopById(locId);
    if (mallShop) {
      var shopKeeper = mallShop.npcName.split(' · ')[1] || mallShop.npcName;
      steps.push(S(shopKeeper, portrait(mallShop.npc), MALL_RETURN_TALK[locId] || '（店主朝你点点头。）'));
      steps.push({ type: 'shop', mode: locId });
      var mallEnc = mallEncounterSteps();
      if (mallEnc.length) steps = steps.concat(mallEnc);
    }
    // 道士家重访：香火柜常驻，每次进观都可购买降黑化商品
    if (locId === 'daoshi') {
      steps.push(S('玄尘道长', portrait('daoshi'), '（他正闭目打坐，眼皮都没抬）又心浮气躁了？自己看，想要什么拿什么。'));
      steps.push({ type: 'shop', mode: 'dao' });
      steps.push(S('玄尘道长', portrait('daoshi'), '（你放香火钱时，他忽然开口）浊气又重了。少动杀心，多晒太阳。走吧。'));
    }
    // 医务室 / 医院重访：生病时可直接接受治疗（痊愈 + 跳天）
    if (state.sick && (locId === 'infirmary' || locId === 'hospital')) {
      var docLine = locId === 'hospital'
        ? '（她检查了你的体征，眉头拧紧）炎症不轻，不能再拖了。输液，留观，明天早上再走。'
        : '（她一量体温就沉了脸）又烧起来了？躺下，打一针，这一觉要睡到明早。';
      steps.push(S(locId === 'hospital' ? '沈医生' : '白露校医', portrait(locId === 'hospital' ? 'doctor' : 'nurse'), docLine));
      steps.push({ type: 'treat', loc: locId });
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
    // 重访有概率再次遭遇突脸（鱼洄湖 / 纸扎铺 / 三城）
    if (SCARE_STEPS[locId] && Math.random() < 0.35) {
      var sc2 = SCARE_STEPS[locId];
      steps.push({ type: 'scare', img: sc2.img, text: sc2.text, dark: sc2.dark });
    }
    if (WILD_LOCS[locId] && Math.random() < 0.5) {
      steps.push(S('旁白', null, '阴影里传来窸窣的响动——一只游荡的怪物，猛地挡住了你的去路！'));
      steps.push({ type: 'battle', enemy: Math.random() < 0.5 ? 'critter' : 'imp' });
    }
    if (Math.random() < 0.12) {
      steps.push(S('旁白', null, '你在角落的杂物堆里翻找，眼角瞥见一件还能用的装备。'));
      steps.push({ type: 'equipDrop' });
    }
    steps.push({ type: 'exp', val: 18, text: '你在熟悉的地点来回搜寻，对这里的一切越发得心应手。' });
    // 教室重访：守夜人孟叔仍会现身，继续为你强化技能
    if (locId === 'classroom') {
      steps.push(S('孟叔', 'assets/portraits/mengshu.jpg', '（提着马灯，从后门踱进来）又来了。东西带了吗？老朽的手艺，可还热乎着。'));
      steps.push({ type: 'enhance' });
    }
    steps.push(S('旁白', null, '这里的人各自怀着心事，而你，也在一点点变强。'));
    return steps;
  }

  // 突发事件：失火 / 盗窃 / 受伤。应急联系人到位可「大概率」化解，但并非百分百。
  function incidentSteps() {
    if (Math.random() > 0.14) return [];
    var r = Math.random();
    if (r < 0.34) {
      if (state.contacts.fire && Math.random() < 0.82) {
        return [
          S('旁白', null, '墙角忽地窜起一簇诡火，火星子直往你身上扑。你刚要跑，手机震了一下。'),
          S('赵消防', portrait('fire'), '别乱动！灭火器已经就位。'),
          S('旁白', null, '赵消防带人冲进来，三下五除二把火压了下去，还顺手给你递了瓶水。'),
          { type: 'exp', val: 10, text: '消防队及时赶到，化解了一场失火。' }
        ];
      }
      return [
        S('旁白', null, '墙角忽地窜起一簇无名的火苗，转眼舔上了你的衣摆。' + (state.contacts.fire ? '你拨通了赵消防的电话，可这一次，救援迟迟没能赶到。' : '')),
        { type: 'hurt', val: 15, text: '你被火燎了几道，又惊又痛。' },
        { type: 'dark', val: 3, text: '那火像有生命似的，你越拍，它烧得越欢。' }
      ];
    } else if (r < 0.67) {
      if (state.contacts.officer && Math.random() < 0.82) {
        return [
          S('旁白', null, '一只手悄悄探向你的背包。没等你回头，身后已响起一声喝止。'),
          S('陈警官', portrait('officer'), '干什么的？把手举起来！'),
          S('旁白', null, '陈警官把那人扭到了墙边，回头冲你点头：这种地方，多个心眼。'),
          { type: 'exp', val: 10, text: '多亏陈警官巡防，你躲过了一次盗窃。' }
        ];
      }
      return [
        S('旁白', null, '一阵冷风掠过，你肩头一轻——背包的扣子，不知什么时候被人解开了。' + (state.contacts.officer ? '你回头想喊陈警官，可这条街，今晚没有巡逻。' : '')),
        { type: 'theft', text: '你心头一沉，有东西不见了。' }
      ];
    } else {
      if (state.contacts.doctor && Math.random() < 0.82) {
        return [
          S('旁白', null, '脚下一滑，你整个人朝台阶栽去。慌乱中，你按下了那个号码。'),
          S('沈医生', portrait('doctor'), '别慌。手按住出血点，深呼吸，照我说的慢慢来。'),
          S('旁白', null, '在沈医生的远程指导下，你有惊无险地处理好了伤口。'),
          { type: 'exp', val: 10, text: '沈医生的叮嘱，让你躲过了一次受伤。' }
        ];
      }
      return [
        S('旁白', null, '你一个踉跄，被什么绊倒在地，膝盖磕上了台阶棱角。' + (state.contacts.doctor ? '你拨通了沈医生的电话，可占线声，响了很久。' : '')),
        { type: 'hurt', val: 12, text: '伤口火辣辣地疼。' }
      ];
    }
  }

  // ---------- 游戏流程 ----------
  function enterLocation(locId) {
    // 统一关闭所有菜单/档案遮罩，避免残留的全屏遮罩盖住剧情对话框（null 安全，缺元素不致崩溃）
    ['overlay-outside', 'overlay-campus', 'overlay-teaching', 'overlay-status', 'overlay-shop', 'overlay-mall'].forEach(function (id) {
      var ov = $(id);
      if (ov) ov.classList.remove('show');
    });
    restoreTopbar();
    // 雨雪天封锁操场与鱼洄湖
    if ((locId === 'playground' || locId === 'lake') && (state.weather === 'rain' || state.weather === 'snow')) {
      toast((state.weather === 'rain' ? '雨水淅沥，' : '大雪封路，') + (locId === 'playground' ? '操场积水泥泞，' : '鱼洄湖雾气翻涌，') + '今天无法靠近。改日再来，或先做点别的。');
      openCampusMenu(false);
      return;
    }
    // 生病期间只能去宿舍 / 医务室 / 医院
    if (state.sick && locId !== 'dorm' && locId !== 'infirmary' && locId !== 'hospital') {
      toast('你烧得头昏眼花，浑身没有力气——生病期间只能回宿舍躺着，或去医务室 / 医院看病。');
      openCampusMenu(false);
      return;
    }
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
      if (!(state.cleared['gym'] && state.cleared['library'] && state.cleared['lake'])) { toast('还需完成体育馆、图书馆与鱼洄湖，才能迎来终局。'); openMap(false); return; }
      if (!state.hasTruth) { toast('真相尚未拼全——集齐晶磊、暮钟楼、沉鼓楼、纸扎铺四地的真相碎片，终局才会显现。'); openMap(false); return; }
    }
    // 镜格商城是 hub：打开商城菜单
    if (locId === 'mall') { openMallMenu(); return; }
    var revisit = !!state.cleared[locId];
    state.curLoc = locId;
    state.stepIdx = 0;
    var loc = null;
    for (var i = 0; i < LOCS.length; i++) if (LOCS[i].id === locId) loc = LOCS[i];
    if (!loc) { for (var j = 0; j < OUTSIDE_LOCS.length; j++) if (OUTSIDE_LOCS[j].id === locId) loc = OUTSIDE_LOCS[j]; }
    if (!loc) { for (var k = 0; k < TEACHING_LOCS.length; k++) if (TEACHING_LOCS[k].id === locId) loc = TEACHING_LOCS[k]; }
    if (!loc) { for (var m = 0; m < CAMPUS_LOCS.length; m++) if (CAMPUS_LOCS[m].id === locId) loc = CAMPUS_LOCS[m]; }
    if (!loc) { for (var ms = 0; ms < MALL_SHOPS.length; ms++) if (MALL_SHOPS[ms].id === locId) loc = MALL_SHOPS[ms]; }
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
        queue.push(S('罗霆', portrait('luoting'), '——终于，有人走到最后一步了。'));
        queue.push(S('旁白', null, '校门后那团浓稠的黑暗里，走出一道笔直的身影。她抬手正了正领口，胸前那枚再熟悉不过的徽章，在昏暗中泛着一点冷光。'));
        queue.push(S('罗霆', portrait('luoting'), '我是校团委书记，罗霆。这场「试炼」，是我为你们十七个人准备的一次思想教育。'));
        queue.push(S('罗霆', portrait('luoting'), '你以为规则是「让别人出局」？不。真正的课题，从来只有一个——在绝境里，你到底会变成人，还是怪物。'));
        queue.push(S('罗霆', portrait('luoting'), '想出去？很简单。向我证明，你从头到尾，都还配得上「人」这个字。'));
        if (state.hasTruth) {
          queue.push(S('罗霆', portrait('luoting'), '……等等。你身上，怎么会有那股气息？'));
          queue.push(S('旁白', null, '你缓缓取出那份合成后的「最终真相」。那一瞬间，罗霆脸上的平静第一次裂开了一道缝。'));
          queue.push(S('罗霆', portrait('luoting'), '原来……你已经拼出了全部的真相。那么，我连最后一块遮羞布，也不必留了。'));
          queue.push(S('旁白', null, '她的影子在脚底扭曲、膨胀，像有什么东西，正要从那具躯壳里挣出来。'));
          queue.push(S('旁白', null, '就在此时，你身侧的空气骤然一冷。一道半透明的身影，从浓雾里缓缓浮了出来——浑身湿透，黑发滴水，穿着十年前的旧校服。'));
          queue.push(S('湖心故人', 'assets/portraits/huxin_guren.jpg', '……你终于，走到这里了。'));
          queue.push(S('湖心故人', 'assets/portraits/huxin_guren.jpg', '十年前，我是被罗霆摆进喜堂的第一桩活供。她把我按进湖心，用我的绝望，养出了这整场试炼。'));
          queue.push(S('湖心故人', 'assets/portraits/huxin_guren.jpg', '我回不去，也散不去。今天，就让我陪你把这场轮回，做个了断。'));
          queue.push(S('旁白', null, '湖心故人站到你身侧，那股彻骨的寒意，竟奇异地，让你多了一分底气。'));
        } else {
          queue.push(S('罗霆', portrait('luoting'), '（轻笑）可惜，你连真相都还没拼全。散在晶磊、暮钟楼、沉鼓楼、纸扎铺的那四块碎片，你，找齐了吗？'));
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
      if (locId === 'folk' && state.hasBook) {
        queue = queue.concat(buildDormFolkLinkSteps());
      }
      if (TRUTH_FRAGMENTS[locId] && !state.fragments[locId]) {
        queue = queue.concat(truthFragmentSteps(locId));
      }
      if (locId === 'classroom') {
        queue.push(S('孟叔', 'assets/portraits/mengshu.jpg', '（提着马灯，从教室后门踱进来）孩子，这楼里阴气重。你一个人闯试炼，手上那点本事，可还欠点火候。'));
        queue.push(S('孟叔', 'assets/portraits/mengshu.jpg', '老朽在这儿守了半辈子夜。你若有「醒神符」「淬骨丹」「玄门香」之类的东西，尽可拿来，我替你点一点，教你多一分自保。'));
        queue.push({ type: 'enhance' });
      }
      if (isOutsideLoc(locId) && !state.outsideIntroShown) {
        state.outsideIntroShown = true;
        queue = buildOutsideLinkSteps().concat(queue);
      }
    }
    if (locId === 'dorm') {
      queue.push({ type: 'sleep', text: '你回到宿舍。窗外夜已深，床铺似乎在低声召唤你。' });
    }
    // 警察局：有失物在册则可报案追回
    if (locId === 'police' && Object.keys(state.stolen).length) {
      queue.push({ type: 'report' });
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
    else if (s.type === 'teachMenu') { renderTeachMenu(); }
    else if (s.type === 'enhance') { renderEnhance(s); }
    else if (s.type === 'stamina') { renderStamina(s); }
    else if (s.type === 'exercise') { renderExercise(s); }
    else if (s.type === 'report') { renderReport(s); }
    else if (s.type === 'treat') { renderTreat(s); }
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

  function renderStamina(s) {
    playSound('heal');
    state.stamina = Math.min(state.maxStamina || 100, state.stamina + s.val);
    syncTopbar();
    setPortrait(null);
    setSpeakerText('旁白', s.text + '（体力值 +' + s.val + '）');
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">继续</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
  }

  // ---------- 运动系统：选择运动方式，扣体力、涨上限 ----------
  var EXERCISES = {
    playground: [
      { key: 'jog', name: '慢跑', cost: 10, gain: 2, desc: '绕跑道匀速三圈，微微出汗' },
      { key: 'sprint', name: '冲刺跑', cost: 18, gain: 4, desc: '直道全力冲刺×4，跑到肺发烫' },
      { key: 'ball', name: '球类运动', cost: 12, gain: 3, desc: '对着墙练习传接与折返' }
    ],
    gym: [
      { key: 'weight', name: '负重训练', cost: 25, gain: 7, desc: '深蹲、卧推、硬拉各五组' },
      { key: 'machinery', name: '器械循环', cost: 15, gain: 4, desc: '沿器械区做一整套循环' },
      { key: 'shadow', name: '对镜空击', cost: 12, gain: 3, desc: '对着更衣室的镜子练拳法步法' }
    ]
  };
  function renderExercise(s) {
    setPortrait(null);
    setSpeakerText((s.mode === 'gym' ? '体育馆' : '操场'), s.text + '（运动消耗体力，但能提升体力上限；穿运动装更舒适）');
    var acts = $('actions');
    acts.innerHTML = '';
    var list = EXERCISES[s.mode] || EXERCISES.playground;
    list.forEach(function (ex) {
      var b = document.createElement('button');
      b.className = 'btn ghost';
      b.textContent = ex.name + '（体力 -' + ex.cost + ' → 上限 +' + ex.gain + '）';
      b.addEventListener('click', function () { doExercise(ex); });
      acts.appendChild(b);
    });
    var skip = document.createElement('button');
    skip.className = 'btn ghost';
    skip.textContent = '今天不练了';
    skip.addEventListener('click', advanceStep);
    acts.appendChild(skip);
  }
  function doExercise(ex) {
    playSound('equip');
    state.stamina = Math.max(0, state.stamina - ex.cost);
    state.maxStamina = Math.min(200, (state.maxStamina || 100) + ex.gain);
    state.hp = Math.min(state.maxHp, state.hp + 2); // 适量运动强健体魄
    syncTopbar();
    var flavor = {
      jog: '你收住脚步，膝盖微酸，呼吸却前所未有地顺。',
      sprint: '你扶着膝盖大口喘气，双腿灌铅——但你知道，极限又退后了一步。',
      ball: '球在你手里转了一圈。掌心的热，慢慢传遍全身。',
      weight: '最后一组放下杠铃，铁片哐当作响。手臂在抖，心却定了。',
      machinery: '一圈器械做完，汗顺着下巴滴在垫子上。身体是诚实的。',
      shadow: '镜子里的出拳越来越稳。你与那个影子，互为对手。'
    }[ex.key] || '你练完了。';
    setSpeakerText('旁白', flavor + '（体力 -' + ex.cost + '，体力上限 +' + ex.gain + '，现为 ' + state.maxStamina + '）');
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">继续</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
    saveProgress(true);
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
    $('topbar').style.display = 'none';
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

  // 窃贼优先盯上贵重的解密道具（床底暗格里的不算）
  var THIEF_PRIORITY = ['gushu', 'dao_zhufu', 'dao_xiang', 'dao_ling', 'zhiliao', 'huxinyu', 'ningshenxiang', 'jingxinfu'];
  function stealRandomItem() {
    var ids = Object.keys(state.inv).filter(function (id) { return state.inv[id] > 0; });
    if (!ids.length) return null;
    var pool = ids.filter(function (id) { return THIEF_PRIORITY.indexOf(id) >= 0; });
    if (!pool.length) pool = ids;
    var id = pool[Math.floor(Math.random() * pool.length)];
    consumeItem(id, 1);
    state.stolen[id] = (state.stolen[id] || 0) + 1;
    return ITEMS[id].name;
  }

  function renderTheft(s) {
    playSound('theft');
    var name = stealRandomItem();
    setPortrait(null);
    var hint = state.contacts.officer ? '（陈警官在通讯录里——去警察局报案，可以追回失物）' : '（听说警察局的陈警官管这类事——先在通讯录里存下他，才能去报案追回）';
    setSpeakerText('旁白', name ? (s.text + '（「' + name + '」被偷走了！）' + hint) : (s.text + '（你翻遍衣兜，什么都没丢，只是虚惊一场。）'));
    continueBtn();
  }

  // ---------- 警察局 · 报案追回失物 ----------
  function renderReport() {
    var lost = Object.keys(state.stolen).filter(function (id) { return state.stolen[id] > 0; });
    setPortrait(portrait('officer'));
    var acts = $('actions');
    acts.innerHTML = '';
    if (!state.contacts.officer) {
      setSpeakerText('值班台', '接警台空无一人。失物登记簿的扉页写着：报案前，请先与责任民警建立联系（通讯录）。');
      var back0 = document.createElement('button');
      back0.className = 'btn ghost';
      back0.textContent = '先离开';
      back0.addEventListener('click', advanceStep);
      acts.appendChild(back0);
      return;
    }
    var lostNames = lost.map(function (id) { return '「' + ITEMS[id].name + '」×' + state.stolen[id]; }).join('、');
    setSpeakerText('陈警官', '（合上值班日志）你说有东西被偷了？城南那伙销赃的最近又冒头了。说说，丢了什么？');
    var b = document.createElement('button');
    b.className = 'btn primary';
    b.textContent = '报案登记（追回：' + lostNames + '）';
    b.addEventListener('click', doReport);
    acts.appendChild(b);
    var b2 = document.createElement('button');
    b2.className = 'btn ghost';
    b2.textContent = '算了，这些东西不要了';
    b2.addEventListener('click', advanceStep);
    acts.appendChild(b2);
  }

  function doReport() {
    var names = [];
    Object.keys(state.stolen).forEach(function (id) {
      addItem(id, state.stolen[id]);
      names.push('「' + ITEMS[id].name + '」×' + state.stolen[id]);
      delete state.stolen[id];
    });
    playSound('unlock');
    setPortrait(portrait('officer'));
    setSpeakerText('陈警官', '都找回来了：' + names.join('、') + '。我们在城南窝点人赃并获。东西拿好——下回把贵重物件锁进宿舍床底的暗格，比什么都稳。');
    var acts = $('actions');
    acts.innerHTML = '';
    var ok = document.createElement('button');
    ok.className = 'btn primary';
    ok.textContent = '多谢陈警官';
    ok.addEventListener('click', advanceStep);
    acts.appendChild(ok);
    saveProgress(true);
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
      setSpeakerText('旁白', '四块碎片在掌心同时亮起，彼此吸引、缓缓拼合——晶磊的镜像、暮钟楼的招魂、沉鼓楼的自鸣、纸扎铺的活供，原来都指向同一件事。完整而冰冷的真相，正在你脑海中成形。');
      toast('真相碎片集齐！「最终真相」已合成。');
      continueBtn('合上真相');
    } else {
      setSpeakerText('旁白', '你把真相碎片小心收好。已经找到 ' + n + '/4 块，还差 ' + (4 - n) + ' 块。');
      continueBtn();
    }
  }

  function renderTeachMenu() {
    $('dialog').style.display = 'none';
    openTeachingMenu(true);
  }

  // ---------- 守夜人孟叔 · 技能增强 ----------
  function renderEnhance(s) {
    setPortrait('assets/portraits/mengshu.jpg');
    setSpeakerText('孟叔', s.text || '孩子，你的本事还欠点火候。若你手里有那几样东西，老朽可以替你，点一点。');
    var acts = $('actions');
    acts.innerHTML = '';
    var hasAny = false;
    Object.keys(ENHANCE_ITEMS).forEach(function (itemId) {
      var e = ENHANCE_ITEMS[itemId];
      var cnt = state.inv[itemId] || 0;
      var used = state.enhanceUsed[itemId] || 0;
      if (cnt > 0 && used < ENHANCE_CAP) {
        hasAny = true;
        var b = document.createElement('button');
        b.className = 'btn primary';
        b.textContent = '献上「' + e.label + '」×1（' + e.desc + '）';
        b.addEventListener('click', function () { applyEnhance(itemId); });
        acts.appendChild(b);
      } else if (cnt > 0 && used >= ENHANCE_CAP) {
        var cap = document.createElement('button');
        cap.className = 'btn ghost';
        cap.disabled = true;
        cap.textContent = '「' + e.label + '」已强化至上限';
        acts.appendChild(cap);
      }
    });
    if (!hasAny) {
      var hint = document.createElement('span');
      hint.style.cssText = 'color:var(--muted);font-size:0.85rem';
      hint.textContent = '（你还没有孟叔需要的物品。它们或许能在校园的某个角落找到。）';
      acts.appendChild(hint);
    }
    var leave = document.createElement('button');
    leave.className = 'btn ghost';
    leave.textContent = '离开';
    leave.addEventListener('click', advanceStep);
    acts.appendChild(leave);
  }

  function applyEnhance(itemId) {
    var e = ENHANCE_ITEMS[itemId];
    if (!e || (state.inv[itemId] || 0) <= 0) return;
    var used = state.enhanceUsed[itemId] || 0;
    if (used >= ENHANCE_CAP) return;
    consumeItem(itemId, 1);
    state.enhanceUsed[itemId] = used + 1;
    if (e.effect === 'skill') { state.skillEnhance += 0.2; }
    else if (e.effect === 'skill2') { state.skill2Enhance += 0.2; }
    else if (e.effect === 'atk') { state.atk += 3; }
    playSound('bond');
    toast('孟叔为你点化：「' + e.label + '」生效！' + e.desc + '。');
    syncTopbar();
    // 重新渲染增强面板
    var s = state.queue[state.stepIdx];
    renderEnhance(s);
    saveProgress(true);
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
    var b3 = document.createElement('button');
    b3.className = 'btn ghost';
    b3.textContent = '换一身衣服（衣柜）';
    b3.addEventListener('click', function () { renderOutfitMenu(false); });
    var b4 = document.createElement('button');
    b4.className = 'btn ghost';
    b4.textContent = '整理仓库（存入 / 取出贵重物品）';
    b4.addEventListener('click', renderWarehouse);
    acts.appendChild(b1);
    acts.appendChild(b2);
    acts.appendChild(b3);
    acts.appendChild(b4);
  }

  // ---------- 换装（宿舍衣柜 / 服装店试衣间）----------
  function renderOutfitMenu(backToShop) {
    $('dialog').style.display = 'flex';
    setPortrait(null);
    var cur = OUTFITS[state.outfit] || OUTFITS.default;
    var suitNote = outfitSuitable(state.outfit, state.weather)
      ? '（当前天气适穿，舒适 +10）'
      : ((state.weather === 'rain' || state.weather === 'snow') ? '（今日' + weatherName() + '，这身衣服会让你挨冻！）' : '');
    setSpeakerText(backToShop ? '试衣间' : '衣柜',
      '当前穿着：「' + cur.name + '」' + suitNote + '。今日天气：' + weatherLabel() + '。挑一身合适的衣服，能让你在坏天气里好受些。');
    var acts = $('actions');
    acts.innerHTML = '';
    OUTFIT_IDS.forEach(function (key) {
      if (!state.outfitOwned[key]) return;
      var o = OUTFITS[key];
      var b = document.createElement('button');
      b.className = 'btn ' + (key === state.outfit ? 'primary' : 'ghost');
      b.textContent = (key === state.outfit ? '▶ ' : '') + o.name + '（' + o.desc + '）';
      if (key === state.outfit) b.disabled = true;
      b.addEventListener('click', function () { changeOutfit(key, backToShop); });
      acts.appendChild(b);
    });
    var back = document.createElement('button');
    back.className = 'btn ghost';
    back.textContent = backToShop ? '回到商店' : '先不换了';
    back.addEventListener('click', function () {
      if (backToShop) { openShop(curShopMode); } else { renderSleep(state.queue[state.stepIdx]); }
    });
    acts.appendChild(back);
  }

  function changeOutfit(key, backToShop) {
    var o = OUTFITS[key];
    if (!o || !state.outfitOwned[key]) return;
    state.outfit = key;
    state.comfort = calcComfort();
    state.mood = Math.max(0, Math.min(100, state.mood + (outfitSuitable(key, state.weather) ? 3 : -2)));
    playSound('equip');
    syncTopbar();
    toast('换上了「' + o.name + '」。' + (outfitSuitable(key, state.weather) ? '这身打扮很适合今天的天气。' : ''));
    renderOutfitMenu(backToShop);
    saveProgress(true);
  }

  // ---------- 宿舍仓库：存入 / 取出（仓库存放的物品不会被窃贼偷走）----------
  function renderWarehouse() {
    setPortrait(null);
    var whCount = Object.keys(state.warehouse).reduce(function (a, k) { return a + state.warehouse[k]; }, 0);
    setSpeakerText('宿舍 · 床底暗格',
      '床板下有个只有你知道的暗格。仓库存放的物品绝不失窃（现有 ' + whCount + ' 件）。贵重的解密道具放在这里最稳妥——万一被偷，还可以去警察局报案，请陈警官帮忙追回。');
    var acts = $('actions');
    acts.innerHTML = '';
    var invIds = Object.keys(state.inv).filter(function (id) { return state.inv[id] > 0; });
    var whIds = Object.keys(state.warehouse).filter(function (id) { return state.warehouse[id] > 0; });
    if (!invIds.length && !whIds.length) {
      var empty = document.createElement('span');
      empty.style.cssText = 'color:var(--muted);font-size:0.85rem';
      empty.textContent = '（背包和暗格都空空如也。）';
      acts.appendChild(empty);
    }
    invIds.forEach(function (id) {
      var b = document.createElement('button');
      b.className = 'btn ghost';
      b.textContent = '存入「' + ITEMS[id].name + '」×1（背包余 ' + state.inv[id] + '）';
      b.addEventListener('click', function () { warehouseMove(id, 1); });
      acts.appendChild(b);
    });
    whIds.forEach(function (id) {
      var b = document.createElement('button');
      b.className = 'btn primary';
      b.textContent = '取出「' + ITEMS[id].name + '」×1（暗格余 ' + state.warehouse[id] + '）';
      b.addEventListener('click', function () { warehouseMove(id, -1); });
      acts.appendChild(b);
    });
    var back = document.createElement('button');
    back.className = 'btn ghost';
    back.textContent = '合上床板';
    back.addEventListener('click', function () { renderSleep(state.queue[state.stepIdx]); });
    acts.appendChild(back);
  }

  function warehouseMove(id, dir) {
    if (dir > 0) {
      if ((state.inv[id] || 0) <= 0) return;
      consumeItem(id, 1);
      state.warehouse[id] = (state.warehouse[id] || 0) + 1;
      playSound('click');
      toast('「' + ITEMS[id].name + '」已藏入床底暗格。');
    } else {
      if ((state.warehouse[id] || 0) <= 0) return;
      state.warehouse[id]--;
      if (state.warehouse[id] <= 0) delete state.warehouse[id];
      addItem(id, 1);
      playSound('pickup');
      toast('「' + ITEMS[id].name + '」已从暗格取回背包。');
    }
    syncTopbar();
    renderWarehouse();
    saveProgress(true);
  }

  function doSleep() {
    playSound('sleep');
    var skip = (PERIODS.length - state.period) || PERIODS.length;
    advanceTime(skip);
    state.slept = true;
    // 健康值决定睡眠恢复的上限：身体垮了，睡再久也回不满
    if (state.health >= HEALTH_STRAIN.regen) {
      state.hp = state.maxHp;
    } else if (state.health >= HEALTH_STRAIN.low) {
      state.hp = Math.max(state.hp, Math.round(state.maxHp * 0.7));
    } else {
      state.hp = Math.max(state.hp, Math.round(state.maxHp * 0.5));
    }
    state.stamina = state.maxStamina || 100;
    syncTopbar();
    syncTime();
    if (state.health < HEALTH_STRAIN.low) {
      toast('你睡了很久，却总在半梦半醒间惊醒——身体太虚，只恢复了五成 HP。醒时已是 ' + weekdayLabel() + ' 清晨。（健康值过低会持续蚕食 HP，去医务室或医院治疗）');
    } else if (state.health < HEALTH_STRAIN.regen) {
      toast('你睡得不算踏实，醒来仍有些乏力，只恢复了七成 HP。醒时已是 ' + weekdayLabel() + ' 的清晨。');
    } else {
      toast('你睡了一个安稳觉，体力恢复，醒时已是 ' + weekdayLabel() + ' 的清晨。');
    }
    advanceStep();
  }

  // ---------- 治疗跳天（医务室 / 医院）：痊愈 + 健康恢复 + 跳到次日清晨 ----------
  function renderTreat(s) {
    playSound('heal');
    var isHospital = s.loc === 'hospital';
    var docName = isHospital ? '沈医生' : '白露校医';
    var skip = (PERIODS.length - state.period) || PERIODS.length;
    state.sick = false;
    advanceTime(skip);
    state.slept = true;
    state.health = 100;
    state.hp = state.maxHp;
    state.stamina = state.maxStamina || 100;
    state.hunger = Math.max(state.hunger, 40);
    state.thirst = Math.max(state.thirst, 40);
    syncTopbar();
    syncTime();
    setPortrait(portrait(isHospital ? 'doctor' : 'nurse'));
    setSpeakerText(docName, '（输完液，你沉沉睡去。再睁眼时，已是 ' + weekdayLabel() + ' 的清晨）烧退了，炎症也消了。记住——身体垮了，什么真相都轮不到你。');
    var acts = $('actions');
    acts.innerHTML = '<button class="btn ghost dialog-btn-continue" data-act="next">继续</button>';
    bindActions([{ act: 'next', fn: advanceStep }]);
    toast('治疗完成：生病痊愈，健康值恢复 100，HP / 体力全满（这一天在病床上溜走了）');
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
    else if (p.kind === 'captcha') { renderCaptchaPuzzle(p, body); }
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

  // ---------- 人机验证（CAPTCHA）· 心念印 ----------
  var CAPTCHA_LABELS = { food: '能吃的东西', drink: '能喝的东西', cloth: '衣物', heal: '药品', calm: '安神法器', enhance: '强化材料', acc: '饰品' };
  function renderCaptchaPuzzle(p, body) {
    puzzleTries = 0;
    var curNeed = [];
    body.innerHTML = '';
    var phase = 0; // 0 = 勾选「我不是怪物」，1 = 图片点选
    var pickedIds = {};
    // 第一阶段：复古人机验证的勾选框
    var checkRow = document.createElement('div');
    checkRow.className = 'captcha-check-row';
    var box = document.createElement('span');
    box.className = 'captcha-box';
    var boxLabel = document.createElement('span');
    boxLabel.className = 'captcha-label';
    boxLabel.textContent = '我不是怪物';
    checkRow.appendChild(box); checkRow.appendChild(boxLabel);
    body.appendChild(checkRow);
    var taskBox = document.createElement('div');
    taskBox.className = 'captcha-task';
    taskBox.style.display = 'none';
    body.appendChild(taskBox);
    var grid = document.createElement('div');
    grid.className = 'puzzle-grid captcha-grid';
    grid.style.display = 'none';
    body.appendChild(grid);
    var btnRow = document.createElement('div');
    btnRow.className = 'captcha-btnrow';
    btnRow.style.display = 'none';
    body.appendChild(btnRow);
    var triesLeft = document.createElement('div');
    triesLeft.className = 'captcha-tries';
    triesLeft.style.display = 'none';
    body.appendChild(triesLeft);

    function label() { return CAPTCHA_LABELS[p.pick] || p.pick; }
    function build() {
      pickedIds = {};
      var pool = Object.keys(ITEMS).filter(function (id) { return ITEMS[id].img && id !== 'final_truth'; });
      var targets = pool.filter(function (id) { return ITEMS[id].type === p.pick; });
      var others = pool.filter(function (id) { return ITEMS[id].type !== p.pick; });
      shuffle(targets); shuffle(others);
      var n = Math.min(p.pickCount || 3, targets.length);
      curNeed = targets.slice(0, n);
      var sel = curNeed.concat(others.slice(0, 9 - n));
      while (sel.length < 9 && others.length) sel.push(others.pop());
      shuffle(sel);
      grid.innerHTML = '';
      sel.forEach(function (id) {
        var it = ITEMS[id];
        var cell = document.createElement('div');
        cell.className = 'captcha-cell';
        cell.title = it.name;
        cell.innerHTML = '<img src="' + it.img + '" alt="">';
        cell.addEventListener('click', function () {
          if (pickedIds[id]) { delete pickedIds[id]; cell.classList.remove('picked'); }
          else { pickedIds[id] = true; cell.classList.add('picked'); }
        });
        grid.appendChild(cell);
      });
      taskBox.textContent = '「请点选所有『' + label() + '』（共 ' + n + ' 个）」';
    }

    box.addEventListener('click', function () {
      if (phase !== 0) return;
      phase = 1;
      box.classList.add('checked');
      playSound('click');
      taskBox.style.display = '';
      grid.style.display = '';
      btnRow.style.display = '';
      triesLeft.style.display = '';
      build();
      syncTries();
    });

    function syncTries() {
      var maxT = p.maxTries || 3;
      triesLeft.textContent = '剩余验证机会：' + (maxT - puzzleTries) + ' 次';
    }

    var submitBtn = document.createElement('button');
    submitBtn.className = 'btn primary';
    submitBtn.textContent = '提交验证';
    submitBtn.addEventListener('click', function () {
      var need = curNeed;
      var pickedList = Object.keys(pickedIds);
      var ok = need.length === pickedList.length && need.every(function (id) { return pickedIds[id]; });
      if (ok) {
        playSound('unlock');
        puzzleSolved(p);
        return;
      }
      puzzleTries++;
      applyPuzzlePenalty(p);
      var maxT = p.maxTries || 3;
      if (puzzleTries >= maxT) {
        toast('心印黯了下去——你被它当成怪物赶了出来（本次验证失败）');
        puzzleTries = 0;
      } else {
        toast('验证未通过！符牌重排了镜中之物（黑化 +15）');
      }
      build();
      syncTries();
    });
    btnRow.appendChild(submitBtn);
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
    if (state.slept) { state.slept = false; } else { advanceTime(1); decayNeeds(1); decayStamina(); }
    syncTime();
    if (locId === 'saige' || locId === 'belltower' || locId === 'drumtower') {
      if (!state.learned[locId]) { state.learned[locId] = true; learnSkill(locId); playSound('unlock'); }
    }
    saveProgress(true); // 地点完成检查点（当前步骤已渲染、流程已走完）
    if (locId === 'gate') {
      enterLocation('dorm');
    } else if (MALL_SHOP_IDS.indexOf(locId) >= 0) {
      openMallMenu(true);
    } else if (isOutsideLoc(locId)) {
      openOutsideMenu(true);
    } else if (isTeachingLoc(locId)) {
      openTeachingMenu(true);
    } else if (isCampusLoc(locId)) {
      openCampusMenu(true);
    } else {
      openMap(false);
    }
  }

  // ---------- 地图 ----------
  function isUnlocked(locId) {
    var c = state.cleared;
    if (locId === 'gate') return true;
    if (locId === 'playground' || locId === 'cafeteria' || locId === 'dorm' || locId === 'infirmary') return !!c['gate'];
    if (locId === 'teaching' || locId === 'supermarket' || locId === 'admin') return !!c['gate'];
    if (locId === 'campus') return !!c['gate'];
    if (locId === 'gym') return !!c['playground'] || !!c['cafeteria'];
    if (locId === 'library') return !!c['dorm'] || (!!c['playground'] && !!c['cafeteria']);
    if (locId === 'lake') return !!c['library'];
    if (locId === 'outside') return !!c['gate'];
    if (locId === 'finale') return !!c['gym'] && !!c['library'] && !!c['lake'] && !!state.hasTruth;
    return false;
  }

  var VIEW_MAP = { profile: 'profile-view', map: 'profile-map-view', contacts: 'profile-contacts-view', bag: 'profile-bag-view' };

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
    $('topbar').style.display = 'none';
    renderStatus();
    renderMapList();
    updateMapHint();
    renderContactsView();
    if (view === 'bag') renderBag();
    setProfileView(view || 'map');
    $('btn-profile-close').style.display = manual === false ? 'none' : 'inline-block';
    $('overlay-status').classList.add('show');
  }

  function openMap(manual) { openProfile('map', manual); }

  function closeProfile() {
    $('overlay-status').classList.remove('show');
    $('topbar').style.display = '';
    if (state.afterGate) {
      state.afterGate = false;
      openMap(false);
      return;
    }
    if (state.queue && state.stepIdx < state.queue.length) {
      $('dialog').style.display = 'flex';
    } else {
      // 不在剧情中（例如正停留在校园地图页）：关闭档案/背包后回到地图，而非残留地点背景
      openMap(false);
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
        if (loc.hub) {
          if (loc.id === 'campus') { openCampusMenu(false); }
          else { openOutsideMenu(false); }
          return;
        }
        enterLocation(loc.id);
      });
      list.appendChild(card);
    });
  }

  // ---------- 校外菜单 ----------
  function openOutsideMenu(isReturning) {
    if (!isWeekend()) {
      if (isReturning) {
        toast('夜尽天明，已至 ' + weekdayLabel() + '，校门重新关闭，你被送回了校园。仅周三、周五、周六、周日可外出。');
        $('overlay-outside').classList.remove('show');
        openMap(false);
      } else {
        toast('校门仅在周三、周五、周六、周日开放出入。今天是 ' + weekdayLabel() + '，暂无法外出。');
      }
      return;
    }
    $('dialog').style.display = 'none';
    $('overlay-status').classList.remove('show');
    restoreTopbar();
    renderOutsideMenu();
    $('overlay-outside').classList.add('show');
  }

  function closeOutsideMenu() {
    $('overlay-outside').classList.remove('show');
    openMap(false);
  }

  // ---------- 镜格商城菜单 ----------
  function openMallMenu(isReturning) {
    $('dialog').style.display = 'none';
    $('overlay-status').classList.remove('show');
    restoreTopbar();
    $('overlay-outside').classList.remove('show');
    renderMallMenu();
    $('overlay-mall').classList.add('show');
  }
  function closeMallMenu() {
    $('overlay-mall').classList.remove('show');
    openOutsideMenu(false);
  }
  function renderMallMenu() {
    $('mall-title').textContent = '镜格商城 · ' + weekdayLabel();
    $('mall-weather').textContent = '当前天气：' + weatherLabel() + ' · 今日 ' + (state.mallJobsLeft != null ? state.mallJobsLeft : 2) + ' 次打工机会';
    var list = $('mall-list');
    list.innerHTML = '';
    MALL_SHOPS.forEach(function (shop) {
      var met = !!state['shopMet_' + shop.id];
      var card = document.createElement('div');
      card.className = 'outside-card';
      card.innerHTML =
        '<img src="' + shop.bg + '" alt="">' +
        '<div class="oc-name">' + shop.name + (met ? ' <span class="oc-badge">已光顾</span>' : '') + '</div>' +
        '<div class="oc-note">' + shop.npcName + ' · ' + shop.note + '</div>';
      card.addEventListener('click', function () {
        $('overlay-mall').classList.remove('show');
        enterLocation(shop.id);
      });
      list.appendChild(card);
    });
    var jobCard = document.createElement('div');
    jobCard.className = 'outside-card mall-job-card';
    jobCard.innerHTML =
      '<img src="assets/bg/mall_store.jpg" alt="">' +
      '<div class="oc-name">商城打工</div>' +
      '<div class="oc-note">搬运 / 收银 / 理货 · 赚取金币与好感（每日 2 次）</div>';
    jobCard.addEventListener('click', function () { doMallJob(); });
    list.appendChild(jobCard);
  }
  function doMallJob() {
    if (state.mallJobDay !== state.day) { state.mallJobDay = state.day; state.mallJobsLeft = 2; }
    if (state.mallJobsLeft <= 0) {
      toast('今天在商城打工的力气用完了，明天再来吧。');
      return;
    }
    state.mallJobsLeft--;
    var jobs = [
      { name: '搬运理货', coins: 18, text: '你跟着阿满把一整车货搬进仓库，后背湿透，掌心发红。' },
      { name: '临时收银', coins: 22, text: '你替阿满顶了半小时收银台，扫码扫得手腕发酸。' },
      { name: '后厨帮工', coins: 25, text: '你在老灶的后厨洗了一下午的盘子，油烟味渗进了头发。' }
    ];
    var j = jobs[Math.floor(Math.random() * jobs.length)];
    state.coins += j.coins;
    state.stamina = Math.max(0, state.stamina - 10);
    state.mood = Math.min(100, state.mood + 5);
    playSound('coin');
    syncTopbar();
    toast(j.name + '完成！金币 +' + j.coins + '，心情 +5（今日剩余 ' + state.mallJobsLeft + ' 次）');
    renderMallMenu();
    saveProgress(true);
  }

  function renderOutsideMenu() {
    $('outside-title').textContent = '校外 · ' + weekdayLabel();
    var list = $('outside-list');
    list.innerHTML = '';
    OUTSIDE_LOCS.forEach(function (loc) {
      var cleared = !!state.cleared[loc.id];
      var ok = state.level >= loc.req;
      var needOk = !loc.need || !!state.cleared[loc.need];
      var card = document.createElement('div');
      card.className = 'outside-card' + (cleared ? ' done' : '');
      card.innerHTML =
        '<img src="' + loc.bg + '" alt="">' +
        '<div class="oc-name">' + loc.name + '</div>' +
        (cleared ? '<div class="oc-badge">已探索</div>' : '') +
        '<div class="oc-note">' + loc.note + (ok ? '' : ' · 需 Lv.' + loc.req) + (needOk ? '' : ' · 需完成图书馆') + '</div>';
      card.addEventListener('click', function () {
        if (!ok) { toast('前往「' + loc.name + '」需要 Lv.' + loc.req + '。'); return; }
        if (!needOk) { toast('前往「' + loc.name + '」需要先完成图书馆。'); return; }
        closeOutsideMenu();
        enterLocation(loc.id);
      });
      list.appendChild(card);
    });
  }

  // ---------- 校内菜单 ----------
  function openCampusMenu(isReturning) {
    $('dialog').style.display = 'none';
    $('overlay-status').classList.remove('show');
    restoreTopbar();
    renderCampusMenu();
    $('overlay-campus').classList.add('show');
  }
  function closeCampusMenu() {
    $('overlay-campus').classList.remove('show');
    openMap(false);
  }
  function renderCampusMenu() {
    $('campus-title').textContent = '校内';
    var list = $('campus-list');
    list.innerHTML = '';
    CAMPUS_LOCS.forEach(function (loc) {
      var cleared = !!state.cleared[loc.id];
      var ok = state.level >= loc.req;
      var unlocked = isUnlocked(loc.id);
      var card = document.createElement('div');
      card.className = 'outside-card' + (cleared ? ' done' : '');
      card.innerHTML =
        '<img src="' + loc.bg + '" alt="">' +
        '<div class="oc-name">' + loc.name + '</div>' +
        (cleared ? '<div class="oc-badge">已探索</div>' : '') +
        '<div class="oc-note">' + loc.note + (ok ? '' : ' · 需 Lv.' + loc.req) + (unlocked ? '' : ' · 尚未解锁') + '</div>';
      card.addEventListener('click', function () {
        if (!unlocked) { toast('「' + loc.name + '」尚未解锁。'); return; }
        if (!ok) { toast('前往「' + loc.name + '」需要 Lv.' + loc.req + '。'); return; }
        if (loc.hub) { closeCampusMenu(); openTeachingMenu(false); return; }
        closeCampusMenu();
        enterLocation(loc.id);
      });
      list.appendChild(card);
    });
  }

  // ---------- 教学楼菜单 ----------
  function openTeachingMenu(isReturning) {
    $('dialog').style.display = 'none';
    $('overlay-status').classList.remove('show');
    restoreTopbar();
    renderTeachingMenu();
    $('overlay-teaching').classList.add('show');
  }
  function closeTeachingMenu() {
    $('overlay-teaching').classList.remove('show');
    openCampusMenu(false);
  }
  function renderTeachingMenu() {
    $('teaching-title').textContent = '教学楼';
    var list = $('teaching-list');
    list.innerHTML = '';
    // 教学楼大厅：有概率碰到其他角色
    var hall = document.createElement('div');
    hall.className = 'outside-card';
    hall.innerHTML = '<img src="assets/bg/teaching.jpg" alt="">' +
      '<div class="oc-name">教学楼大厅</div>' +
      '<div class="oc-note">在走廊里走走，或许能碰到同学</div>';
    hall.addEventListener('click', meetInTeachingHall);
    list.appendChild(hall);
    TEACHING_LOCS.forEach(function (loc) {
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
        $('overlay-teaching').classList.remove('show');
        enterLocation(loc.id);
      });
      list.appendChild(card);
    });
  }
  // 在教学楼大厅偶遇其他角色（每次有概率碰到，随机一位）
  function meetInTeachingHall() {
    var others = CHARACTERS.filter(function (ch) { return ch.id !== state.char.id; });
    var ch = others[Math.floor(Math.random() * others.length)];
    var line = '（在教学楼走廊里，' + ch.name + '抱着一摞书与你擦肩，又折了回来）';
    $('overlay-teaching').classList.remove('show');
    $('game-bg').src = 'assets/bg/teaching.jpg';
    $('loc-label').textContent = '教学楼';
    state.curLoc = 'teaching';
    state.queue = [
      S(ch.name, ch.portrait, line),
      S(ch.name, ch.portrait, (CHAT_LINES[ch.id] ? CHAT_LINES[ch.id][0][0] : '这栋楼里，总有人在上晚自习……也总有人，再没回来。')),
      { type: 'bond', id: ch.id, val: 1 },
      { type: 'exp', val: 20, text: '一次不期而遇的交谈，让你对彼此多了一分了解。' },
      { type: 'teachMenu' }
    ];
    state.stepIdx = 0;
    $('dialog').style.display = 'flex';
    saveProgress(false);
    renderStep();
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
    openProfile('bag', true);
  }
  function closeBag() {
    if (state.giftTarget) { state.giftTarget = null; }
    closeProfile();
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
    var ps = document.getElementById('pstat-hp'); if (ps) ps.textContent = state.hp;
    var pm = document.getElementById('pstat-hpmax'); if (pm) pm.textContent = state.maxHp;
    var pd = document.getElementById('pstat-dark'); if (pd) pd.textContent = state.dark;
    var ph = document.getElementById('pstat-hunger'); if (ph) ph.textContent = state.hunger;
    var pt = document.getElementById('pstat-thirst'); if (pt) pt.textContent = state.thirst;
    var pst = document.getElementById('pstat-stamina'); if (pst) pst.textContent = state.stamina;
    var pcoin = document.getElementById('pstat-coins'); if (pcoin) pcoin.textContent = state.coins;
    var pwea = document.getElementById('pstat-weather'); if (pwea) pwea.textContent = weatherLabel();
    var pcom = document.getElementById('pstat-comfort'); if (pcom) pcom.textContent = state.comfort;
    var pmd = document.getElementById('pstat-mood'); if (pmd) pmd.textContent = state.mood + ' ' + moodLabel();
    var phl = document.getElementById('pstat-health'); if (phl) phl.textContent = state.sick ? '生病' : state.health;
    var phlIco = document.querySelector('#pstat-health');
    if (phlIco && phlIco.previousElementSibling) phlIco.previousElementSibling.classList.toggle('sick', !!state.sick);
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
        '<span>当前服装 <b>' + (OUTFITS[state.outfit] || OUTFITS.default).name + (outfitSuitable(state.outfit, state.weather) ? '（适穿）' : '') + '</b></span>' +
        '<span>天气 <b>' + weatherLabel() + '</b></span>' +
        '<span>舒适度 <b>' + state.comfort + '</b></span>' +
        '<span>心情 <b>' + state.mood + ' ' + moodLabel() + '</b></span>' +
        '<span>健康 <b>' + (state.sick ? '生病（需治疗）' : state.health) + '</b></span>' +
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
    if (!sk) return '<div class="skill-card" style="color:var(--muted)">（空）——通关晶磊 / 暮钟楼 / 沉鼓楼可习得新技能</div>';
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
    if (!rows) rows = '<div class="bond-empty">暂无备用技能。通关晶磊 / 暮钟楼 / 沉鼓楼可习得新技能。</div>';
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
    if (!box) return;
    box.innerHTML = '';
    var gifting = !!state.giftTarget;
    var ids = Object.keys(state.inv);
    if (ids.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'contact-row item-row empty';
      empty.textContent = '（背包空空如也）';
      box.appendChild(empty);
    }
    ids.forEach(function (id) {
      var it = ITEMS[id];
      var card = document.createElement('div');
      card.className = 'contact-row item-row';
      var usable = (it.type === 'heal' || it.type === 'calm' || it.type === 'food' || it.type === 'drink');
      var giftVal = GIFT_VALUES[it.type] || 0;
      var giftable = gifting && giftVal > 0;
      var typeLabel = ITEM_TYPE_LABEL[it.type] || '道具';
      var actions = '';
      if (usable && !gifting) actions += '<button class="btn ghost" data-use="' + id + '">使用</button>';
      if (giftable) actions += '<button class="btn primary" data-gift-item="' + id + '">赠与（好感+' + giftVal + '）</button>';
      card.innerHTML =
        '<img class="contact-avatar" src="' + it.img + '" alt="" onerror="this.style.opacity=0">' +
        '<div class="contact-info">' +
          '<div class="contact-name">' + it.name + ' <span class="ic-qty">×' + state.inv[id] + '</span></div>' +
          '<div class="contact-role">' + typeLabel + '</div>' +
          '<div class="contact-desc">' + it.desc + '</div>' +
        '</div>' +
        (actions ? '<div class="contact-act">' + actions + '</div>' : '');
      box.appendChild(card);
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
    if (!cl) return;
    cl.innerHTML = '';
    RECIPES.forEach(function (r) {
      var out = ITEMS[r.out];
      var can = hasMaterials(r.need);
      var needTxt = r.need.map(function (id) { return ITEMS[id].name + ' ×1（拥有 ' + (state.inv[id] || 0) + '）'; }).join(' + ');
      var card = document.createElement('div');
      card.className = 'item-card' + (can ? '' : ' disabled');
      card.innerHTML =
        '<img class="ic-img" src="' + out.img + '" alt="" onerror="this.style.opacity=0">' +
        '<div class="ic-body">' +
          '<div class="ic-head"><span class="ic-name">' + out.name + '</span><span class="ic-qty">→ ' + out.desc + '</span></div>' +
          '<div class="ic-desc">需要：' + needTxt + '</div>' +
          '<div class="ic-actions"><button class="btn ' + (can ? 'primary' : 'ghost') + '" data-craft="' + r.out + '" ' + (can ? '' : 'disabled') + '>合成</button></div>' +
        '</div>';
      cl.appendChild(card);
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
    if (it.type !== 'heal' && it.type !== 'calm' && it.type !== 'food' && it.type !== 'drink') return;
    if (it.type === 'heal') {
      if (state.hp >= state.maxHp) { toast('你的生命值已经满了，不需要治疗。'); return; }
      playSound('heal');
      state.hp = Math.min(state.maxHp, state.hp + it.val);
      consumeItem(itemId, 1);
      syncTopbar();
      toast('使用了「' + it.name + '」，HP +' + it.val);
    } else if (it.type === 'calm') {
      if (state.dark <= 0) { toast('你心神安定，没有黑化值需要平复。'); return; }
      playSound('heal');
      state.dark = Math.max(0, state.dark - it.val);
      consumeItem(itemId, 1);
      syncTopbar();
      toast('使用了「' + it.name + '」，黑化值 -' + it.val);
    } else if (it.type === 'food') {
      if (state.hunger >= 100) { toast('你已经吃饱了，不需要再进食。'); return; }
      playSound('heal');
      state.hunger = Math.min(100, state.hunger + it.val);
      consumeItem(itemId, 1);
      syncTopbar();
      toast('吃下了「' + it.name + '」，饥饿值 +' + it.val);
    } else if (it.type === 'drink') {
      if (state.thirst >= 100) { toast('你已经不渴了，不需要再喝。'); return; }
      playSound('heal');
      state.thirst = Math.min(100, state.thirst + it.val);
      consumeItem(itemId, 1);
      if (itemId === 'drink_soup') { state.stamina = Math.min(state.maxStamina || 100, state.stamina + 10); }
      syncTopbar();
      toast('喝下了「' + it.name + '」，口渴值 +' + it.val + (itemId === 'drink_soup' ? '，体力 +10' : ''));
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

  // ---------- 商店系统（超市 / 食堂 / 镜格商城五店 / 道士家）----------
  var SHOP_TABLES = {
    market: { title: '超市 · 补给站', items: [
      { item: 'zhitongyao', price: 15 }, { item: 'bengdai', price: 10 }, { item: 'dahuoji', price: 10 },
      { item: 'zhiliao', price: 40 }, { item: 'ranshao', price: 45 },
      { item: 'drink_water', price: 10 }, { item: 'drink_soda', price: 12 }, { item: 'drink_soup', price: 20 }
    ], job: true },
    canteen: { title: '食堂 · 打饭窗口', items: [
      { item: 'food_bread', price: 12 }, { item: 'food_meal', price: 25 }, { item: 'food_biscuit', price: 8 },
      { item: 'drink_water', price: 10 }, { item: 'drink_soda', price: 12 }, { item: 'drink_soup', price: 20 }
    ], job: false },
    mall_store: { title: '镜格商城 · 百货商店', items: [
      { item: 'zhitongyao', price: 14 }, { item: 'bengdai', price: 9 }, { item: 'zhiliao', price: 38 },
      { item: 'drink_water', price: 9 }, { item: 'drink_soda', price: 10 }, { item: 'drink_coffee', price: 15 },
      { item: 'food_biscuit', price: 7 }, { item: 'drink_naicha', price: 16 }
    ], job: false },
    mall_cloth: { title: '镜格商城 · 服装店', items: [
      { item: 'cloth_casual', price: 40 }, { item: 'cloth_sport', price: 60 },
      { item: 'cloth_raincoat', price: 50 }, { item: 'cloth_downjacket', price: 70 }
    ], job: false, outfit: true },
    mall_food: { title: '镜格商城 · 餐饮店', items: [
      { item: 'food_meal', price: 22 }, { item: 'food_hotpot', price: 45 }, { item: 'food_cake', price: 18 },
      { item: 'food_bread', price: 10 }, { item: 'drink_soup', price: 18 }
    ], job: false },
    mall_tea: { title: '镜格商城 · 奶茶店', items: [
      { item: 'drink_naicha', price: 14 }, { item: 'drink_soda', price: 10 },
      { item: 'drink_coffee', price: 12 }, { item: 'drink_water', price: 8 }
    ], job: false },
    mall_acc: { title: '镜格商城 · 饰品店', items: [
      { item: 'acc_bell', price: 35 }, { item: 'acc_jade', price: 55 }
    ], job: false },
    dao: { title: '玄尘观 · 香火柜', items: [
      { item: 'dao_zhufu', price: 30 }, { item: 'dao_xiang', price: 55 }, { item: 'dao_ling', price: 85 }
    ], job: false }
  };
  var curShopMode = 'market';
  function renderShop(s) {
    $('dialog').style.display = 'none';
    openShop(s.mode || 'market');
  }
  function openShop(mode) {
    mode = mode || 'market';
    curShopMode = mode;
    $('dialog').style.display = 'none';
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
    var cfg = SHOP_TABLES[curShopMode] || SHOP_TABLES.market;
    var items = cfg.items;
    $('shop-title').textContent = cfg.title;
    var jobSection = document.querySelector('#overlay-shop .job-section');
    if (jobSection) jobSection.style.display = cfg.job ? '' : 'none';
    var box = $('shop-items');
    box.innerHTML = '';
    if (cfg.outfit) {
      var tip = document.createElement('div');
      tip.className = 'shop-outfit-tip';
      tip.innerHTML = '购买后即可在店内「试衣间」换装；回宿舍也可随时换装。当前服装：<b>' + (OUTFITS[state.outfit] || OUTFITS.default).name + '</b>';
      box.appendChild(tip);
    }
    items.forEach(function (sh) {
      var it = ITEMS[sh.item];
      var row = document.createElement('div');
      row.className = 'bag-item';
      var afford = state.coins >= sh.price;
      var owned = (it.type === 'cloth' && state.outfitOwned[sh.item.replace('cloth_', '')]);
      row.innerHTML =
        '<span class="bi-left"><img class="bi-img" src="' + it.img + '" alt=""><span><span class="bi-n">' + it.name + '</span> <span class="bi-c">' + it.desc + '</span></span></span>' +
        '<span class="bi-actions">' + (owned ? '<span class="owned-tag">已拥有</span>' :
          '<button class="btn ' + (afford ? 'primary' : 'ghost') + '" data-buy="' + sh.item + '" data-price="' + sh.price + '" ' + (afford ? '' : 'disabled') + '>购买 ' + sh.price + ' 金币</button>');
      row.innerHTML += '</span>';
      box.appendChild(row);
    });
    if (cfg.outfit) {
      var fit = document.createElement('div');
      fit.className = 'bag-item outfit-row';
      fit.innerHTML =
        '<span class="bi-left"><img class="bi-img" src="' + ITEMS[OUTFITS[state.outfit].item].img + '" alt=""><span><span class="bi-n">试衣间 · 换装</span> <span class="bi-c">换上衣柜里的衣服（仅限已拥有）</span></span></span>' +
        '<span class="bi-actions"><button class="btn primary" id="btn-shop-outfit">换装</button></span>';
      box.appendChild(fit);
      var ofb = box.querySelector('#btn-shop-outfit');
      if (ofb) ofb.addEventListener('click', function () {
        $('overlay-shop').classList.remove('show');
        renderOutfitMenu(true);
      });
    }
    var btns = box.querySelectorAll('[data-buy]');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { buyShopItem(btn.getAttribute('data-buy'), parseInt(btn.getAttribute('data-price'), 10)); });
      })(btns[i]);
    }
  }
  function buyShopItem(itemId, price) {
    if (state.coins < price) { toast('金币不足。'); return; }
    var it = ITEMS[itemId];
    if (it.type === 'cloth') {
      var key = itemId.replace('cloth_', '');
      if (state.outfitOwned[key]) { toast('这件衣服你已经有了。'); return; }
      state.coins -= price;
      state.outfitOwned[key] = true;
      addItem(itemId, 1);
      playSound('pickup');
      toast('购买成功：' + it.name + '（已收入衣柜，可在宿舍或服装店换装）');
      state.outfit = key;
      state.comfort = calcComfort();
      syncTopbar();
      renderShopList();
      saveProgress(true);
      return;
    }
    state.coins -= price;
    addItem(itemId, 1);
    playSound('pickup');
    toast('购买成功：' + it.name + ' ×1');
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
    if (curShopMode === 'canteen') { box.innerHTML = ''; return; }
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
        ? { id: 'wujiayi', name: '吴迦宜', hp: 135, maxHp: 135, atk: 25, def: 9, skill: '力大无穷·碎地' }
        : { id: 'baoshixu', name: '鲍诗序', hp: 130, maxHp: 130, atk: 24, def: 8, skill: '精准点杀' };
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
      boss: isSovereign, phase: isSovereign ? 1 : 0, phase2: isSovereign ? ENEMIES.sovereign2 : null, bossTurns: 0,
      truthAlly: isSovereign && !!state.hasTruth, truthAllyUsed: false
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
    if (isSovereign) log('团委书记罗霆挡在出口前——她要以「思想教育」之名，裁决你是否还配得上「人」这个字。', 'hit');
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
      if (state.battle.truthAlly && !state.battle.truthAllyUsed) {
        var allyBtn = addBattleBtn(box, '湖心故人 · 合力', function () { truthAllyStrike(); });
        allyBtn.className = 'btn primary';
      }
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
    if (sk === state.skill) g += (state.skillEnhance || 0);
    else if (sk === state.skill2) g += (state.skill2Enhance || 0);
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
      if (id === gymVictim() && gymVictimDead()) return;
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

  // 湖心故人（集齐真相后现身）终局合力一击
  function truthAllyStrike() {
    var b = state.battle;
    if (b.over || b.truthAllyUsed) return;
    b.truthAllyUsed = true;
    playSound('scare');
    var dmg = 60;
    b.enemy.hp -= dmg;
    log('「湖心故人」裹着湖底的寒气扑向罗霆，狠狠撕下 ' + dmg + ' 点伤害！', 'gold');
    if (b.enemy.hp < 0) b.enemy.hp = 0;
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
    log('罗霆的身体扭曲、膨胀，化作一团漆黑的阴影——她的真身，终于显露！', 'hit');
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
        log('你击溃了罗霆的黑化真身——试炼的幕后组织者，终于倒下了。', 'gold');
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
        '你拼出了完整的真相：所谓「幸存者试炼」，不过是同一场冥婚的轮回。团委书记罗霆把十七名觉醒者摆进喜堂当活供，用你们的执念喂养黑化——而黑化，正是她维持结界的力量。你带着这份真相走到了终点，没有变成怪物，也亲手撕碎了这场轮回。校门在你身后，第一次真正地打开了。', false);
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
    $('topbar').style.display = 'none';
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

  function newGamePlus() {
    save.cycles += 1;
    persistSave();
    $('overlay-ending').classList.remove('show');
    $('overlay-status').classList.remove('show');
    $('overlay-gallery').classList.remove('show');
    showScreen('screen-select');
    renderSelect();
    playBgm('title');
    toast('进入第 ' + save.cycles + ' 周目：敌人将更加强大');
  }

  // ---------- 通讯录（整合进角色状态页）----------
  function callsToday() {
    if (state.callDay !== state.day) return 0;
    return state.callCount || 0;
  }
  function canCall(id) {
    if (state.callLog[id] === state.day) return false;          // 每人每天一次
    if (callsToday() >= DAILY_CALL_LIMIT) return false;         // 每日总通话次数上限
    return true;
  }
  function markCalled(id) {
    state.callLog[id] = state.day;
    if (state.callDay !== state.day) { state.callDay = state.day; state.callCount = 0; }
    state.callCount = (state.callCount || 0) + 1;
  }
  function infoHint(id) {
    return { doctor: '前往「医院」可结识', officer: '前往「警察局」可结识', fire: '前往「消防局」可结识',
      nurse: '前往校内「医务室」可结识', archivist: '前往校内「行政楼」可结识' }[id] || '尚未结识';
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

    html += '<div class="contact-sec-title">同伴 · 首次对话后加入 · 今日通话 ' + callsToday() + '/' + DAILY_CALL_LIMIT + ' · 赠礼可提升好感</div>';
    CHARACTERS.forEach(function (ch) {
      if (ch.id === state.char.id) return;
      var met = !!state.met[ch.id];
      if (ch.id === gymVictim() && gymVictimDead()) {
        html += '<div class="contact-row locked">' +
          '<img class="contact-avatar" src="' + ch.portrait + '" alt="">' +
          '<div class="contact-info"><div class="contact-name">' + ch.name + '</div>' +
          '<div class="contact-role">' + ch.tag + '</div>' +
          '<div class="contact-desc">已在体育馆出局 · 你的选择，由你承担</div></div>' +
          '<div class="contact-act"><span class="lock-hint">已出局</span></div></div>';
        return;
      }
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
    openProfile('bag', true);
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
    openProfile('contacts', true);
    saveProgress(true);
  }

  function callContact(id) {
    if (!canCall(id)) {
      if (callsToday() >= DAILY_CALL_LIMIT) { toast('今天的通话次数已经用完，改天再联系吧。'); }
      else { toast('对方今天已经通过话了，改天再联系吧。'); }
      return;
    }
    var svc = SERVICES[id];
    if (svc) {
      markCalled(id);
      playSound('phone');
      if (svc.help === 'heal') {
        state.hp = Math.min(state.maxHp, state.hp + svc.val);
        syncTopbar();
        toast('「' + svc.name + '」为你现场急救，HP +' + svc.val);
      } else if (svc.help === 'health') {
        state.health = Math.min(100, state.health + svc.val);
        if (state.sick) toast('「' + svc.name + '」叮嘱你按时吃药（健康 +' + svc.val + '），并催你尽快去医务室就诊。');
        else toast('「' + svc.name + '」给了你几条用药叮嘱（健康 +' + svc.val + '）。');
        syncTopbar();
      } else if (svc.help === 'appt') {
        // 档案管理员：电话预约，下次前往行政楼可直接会面
        if (state.adminMet) {
          var ok = Math.random() < 0.65;
          if (ok) {
            state.adminAppt = state.day;
            toast('「' + svc.name + '」在电话里翻了翻日程：今天可以，来吧。我等你。（今日前往行政楼可直接会面）');
          } else {
            state.adminAppt = null;
            var busy = ['抱歉，今天有上级来查档案，实在腾不出手。', '馆里正在除虫熏蒸，纸质档案不能见人。改日再约。', '我答应了要给校史馆做备份，今天走不开。'];
            toast('「' + svc.name + '」：' + busy[Math.floor(Math.random() * busy.length)]);
          }
        } else {
          toast('电话响了很久——温故先生还没有你的号码。先去【行政楼】与他见上一面。');
        }
      } else {
        gainExp(svc.val);
        toast('「' + svc.name + '」分享了一份情报（经验 +' + svc.val + '）');
      }
      renderStatus();
      renderContactsView();
      saveProgress(true);
    } else {
      openChat(id);
    }
  }

  // ---------- 聊天剧情 ----------
  var chatState = null;
  function openChat(id) {
    var ch = charById(id);
    if (!ch) return;
    markCalled(id);
    playSound('phone');
    var lines = CHAT_LINES[id] || [['嗯，是我。','嗯，我在。']];
    chatState = { id: id, step: 0, pair: lines[Math.floor(Math.random() * lines.length)] };
    renderChat();
    restoreTopbar();
    $('overlay-chat').classList.add('show');
  }
  function renderChat() {
    var ch = charById(chatState.id);
    $('chat-avatar').src = ch.portrait;
    $('chat-name').textContent = ch.name;
    $('chat-role').textContent = ch.tag;
    var bubble = $('chat-bubble');
    var acts = $('chat-actions');
    if (chatState.step === 0) {
      bubble.innerHTML = '<span class="cb-who">' + ch.name + '</span>' + chatState.pair[0];
      acts.innerHTML = '<button class="btn primary" id="chat-reply">回应</button>';
      $('chat-reply').addEventListener('click', function () { chatState.step = 1; renderChat(); });
    } else {
      bubble.innerHTML = '<span class="cb-who">你</span>' + chatState.pair[1];
      acts.innerHTML = '<button class="btn primary" id="chat-done">结束通话</button>';
      $('chat-done').addEventListener('click', finishChat);
    }
  }
  function finishChat() {
    var ch = charById(chatState.id);
    $('overlay-chat').classList.remove('show');
    if ($('overlay-status').classList.contains('show')) $('topbar').style.display = 'none';
    var before = state.bonds[chatState.id] || 0;
    updateBond(chatState.id, 1);
    var after = state.bonds[chatState.id] || 0;
    state.affinity[chatState.id] = Math.min(100, (state.affinity[chatState.id] || 0) + 5);
    gainExp(12);
    toast('与「' + ch.name + '」聊了几句，心头安定了些（经验 +12，好感 +5' + (after > before ? '，羁绊提升' : '') + '）');
    chatState = null;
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
    var ps = $('player-status');
    if (ps) ps.addEventListener('click', function () { playSound('click'); openStatus(); });
    $('btn-map').addEventListener('click', function () { openMap(true); });
    $('btn-mute').addEventListener('click', toggleMute);
    $('volume-slider').addEventListener('input', function () { setSoundVolume(parseFloat(this.value)); });
    $('btn-profile-close').addEventListener('click', closeProfile);
    var pTabs = document.querySelectorAll('.ptab');
    for (var t = 0; t < pTabs.length; t++) {
      (function (tab) {
        tab.addEventListener('click', function () {
          var v = tab.getAttribute('data-view');
          if (v === 'bag') renderBag();
          setProfileView(v);
        });
      })(pTabs[t]);
    }
    $('btn-outside-back').addEventListener('click', closeOutsideMenu);
    $('btn-teaching-back').addEventListener('click', closeTeachingMenu);
    $('btn-campus-back').addEventListener('click', closeCampusMenu);
    $('btn-mall-back').addEventListener('click', closeMallMenu);
    $('btn-wait').addEventListener('click', function () {
      advanceTime(1);
      decayNeeds(1);
      decayStamina();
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
    $('btn-ngplus').addEventListener('click', newGamePlus);
    $('overlay-scare').addEventListener('click', function () {
      $('overlay-scare').classList.remove('show');
      $('topbar').style.display = '';
      $('dialog').style.display = 'flex';
      advanceStep();
    });

    window.addEventListener('keydown', function (e) {
      if (!$('screen-game').classList.contains('active')) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      var k = e.key;
      if (k === 'Enter') {
        if ($('overlay-status').classList.contains('show') || $('overlay-ending').classList.contains('show')) return;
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