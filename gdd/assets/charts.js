(function () {
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();
  var accent2 = style.getPropertyValue('--accent2').trim();
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();

  var attributes = ['攻击', '防御', '速度', '异能', '洞察', '社交'];

  var characters = [
    '李浩宇', '李瑞丹', '邱国柱', '刘瀚艇', '蒋驭东',
    '苏嘉伟', '吴佳怡', '马爽', '周子健', '李昌兴',
    '高雨禾', '赵曼诗', '刘伊静', '闫百慧', '鲍施序'
  ];

  var stats = [
    [6, 5, 6, 7, 7, 8],
    [3, 3, 4, 9, 8, 5],
    [3, 4, 4, 1, 9, 9],
    [10, 10, 8, 10, 9, 6],
    [7, 9, 5, 8, 6, 5],
    [4, 5, 3, 5, 7, 7],
    [9, 7, 6, 3, 5, 6],
    [8, 5, 7, 4, 3, 4],
    [8, 7, 5, 3, 5, 6],
    [8, 6, 6, 3, 4, 6],
    [3, 4, 4, 6, 6, 9],
    [6, 5, 7, 8, 7, 6],
    [5, 6, 6, 8, 8, 6],
    [7, 3, 9, 7, 7, 4],
    [9, 4, 8, 2, 6, 5]
  ];

  var data = [];
  for (var y = 0; y < characters.length; y++) {
    for (var x = 0; x < attributes.length; x++) {
      data.push([x, y, stats[y][x]]);
    }
  }

  var chart = echarts.init(document.getElementById('chart-heatmap'), null, { renderer: 'svg' });
  chart.setOption({
    animation: false,
    tooltip: {
      appendToBody: true,
      formatter: function (p) {
        return characters[p.value[1]] + ' · ' + attributes[p.value[0]] + '<br>数值：' + p.value[2] + ' / 10';
      }
    },
    grid: { top: 30, left: 90, right: 90, bottom: 60 },
    xAxis: {
      type: 'category',
      data: attributes,
      splitArea: { show: false },
      axisLabel: { color: ink, fontSize: 13, fontWeight: 700 },
      axisLine: { lineStyle: { color: rule } }
    },
    yAxis: {
      type: 'category',
      data: characters,
      inverse: true,
      splitArea: { show: false },
      axisLabel: { color: ink, fontSize: 12 },
      axisLine: { lineStyle: { color: rule } }
    },
    visualMap: {
      min: 0,
      max: 10,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemWidth: 12,
      itemHeight: 140,
      textStyle: { color: muted },
      inRange: { color: [bg2, muted, accent] }
    },
    series: [{
      type: 'heatmap',
      data: data,
      label: { show: true, color: ink, fontSize: 11 },
      itemStyle: { borderColor: bg2, borderWidth: 2 },
      emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(0,0,0,0.25)' } }
    }]
  });

  window.addEventListener('resize', function () { chart.resize(); });
})();