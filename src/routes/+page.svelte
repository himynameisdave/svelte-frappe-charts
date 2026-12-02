<!--
  Local playground: one chart of every kind, plus the interactive bits (live data, navigation,
  export, a prop change that rebuilds the chart). Run it with `bun run dev`. It is not published.
-->
<script lang="ts">
  import Chart, {
    type AggregationChartData,
    type AxisChartData,
    type DataPoint,
    type HeatmapData,
    type SlicePoint,
  } from '../lib/index.js';

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

  let visits: AxisChartData = $state({
    labels: [...months],
    datasets: [
      { name: 'Visits', values: [18, 40, 30, 35, 8, 52, 17, 24] },
      { name: 'Signups', values: [6, 12, 9, 15, 3, 21, 8, 11] },
    ],
  });
  let spline = $state(true);
  let lineChart: ReturnType<typeof Chart> | undefined = $state();

  const mixed: AxisChartData = {
    labels: months,
    datasets: [
      { name: 'Online', chartType: 'bar', values: [42, 48, 39, 55, 61, 58, 66, 70] },
      { name: 'Retail', chartType: 'bar', values: [30, 28, 35, 31, 40, 38, 36, 44] },
      { name: 'Target', chartType: 'line', values: [60, 62, 64, 68, 72, 76, 80, 84] },
    ],
    yMarkers: [{ label: 'Goal', value: 75, options: { labelPos: 'left' } }],
    xRegions: [{ label: 'Campaign', start: 'May', end: 'Jun' }],
  };

  const fruit: AggregationChartData = {
    labels: ['Apples', 'Pears', 'Plums', 'Cherries', 'Figs'],
    datasets: [{ values: [42, 27, 18, 9, 4] }],
  };

  const year = new Date().getFullYear();
  const activity: HeatmapData = {
    start: new Date(year, 0, 1),
    end: new Date(year, 5, 30),
    dataPoints: Object.fromEntries(
      Array.from({ length: 181 }, (_, day) => [
        `${year}-${String(new Date(year, 0, day + 1).getMonth() + 1).padStart(2, '0')}-${String(
          new Date(year, 0, day + 1).getDate(),
        ).padStart(2, '0')}`,
        (day * 7) % 11,
      ]),
    ),
  };

  let selected: DataPoint | undefined = $state();
  let clicked: SlicePoint | undefined = $state();

  function addPoint() {
    const next = visits.labels.length + 1;
    visits.labels.push(`P${next}`);
    visits.datasets[0]?.values.push(10 + ((next * 13) % 45));
    visits.datasets[1]?.values.push(2 + ((next * 5) % 20));
  }

  function removePoint() {
    if (visits.labels.length > 2) {
      visits.labels.pop();
      for (const dataset of visits.datasets) {
        dataset.values.pop();
      }
    }
  }
</script>

<svelte:head>
  <title>svelte-frappe-charts playground</title>
</svelte:head>

<main>
  <h1>svelte-frappe-charts</h1>

  <section>
    <h2>Line</h2>
    <p>
      <button onclick={addPoint}>Add point</button>
      <button onclick={removePoint}>Remove point</button>
      <button onclick={() => (spline = !spline)}>Toggle spline (rebuilds)</button>
      <button onclick={() => lineChart?.exportChart()}>Export SVG</button>
    </p>
    <Chart
      bind:this={lineChart}
      data={visits}
      type="line"
      title="Visits and signups"
      colors={['#318ad8', '#30a66d']}
      lineOptions={{ spline, regionFill: true, showDots: true }}
      axisOptions={{ xAxisTitle: 'Month', yAxisTitle: 'People', xIsSeries: true }}
      tooltipOptions={{ formatTooltipY: (value) => `${value} people` }}
    />
  </section>

  <section>
    <h2>Bar, navigable</h2>
    <p data-testid="selected">
      {selected
        ? `Selected ${selected.label}: ${selected.values.join(', ')}`
        : 'Click a bar or use the arrow keys'}
    </p>
    <Chart
      data={visits}
      type="bar"
      isNavigable
      valuesOverPoints
      ondataselect={(point) => (selected = point)}
    />
  </section>

  <section>
    <h2>Stacked bar</h2>
    <Chart
      data={visits}
      type="bar"
      barOptions={{ stacked: true }}
    />
  </section>

  <section>
    <h2>Horizontal bar</h2>
    <Chart
      data={visits}
      type="bar"
      barOptions={{ horizontal: true }}
    />
  </section>

  <section>
    <h2>Mixed axis</h2>
    <Chart
      data={mixed}
      type="axis-mixed"
      title="Sales by channel"
      height={300}
    />
  </section>

  <div class="row">
    <section>
      <h2>Donut</h2>
      <p data-testid="clicked">{clicked ? `Clicked ${clicked.label}: ${clicked.value}` : 'Click a slice'}</p>
      <Chart
        data={fruit}
        type="donut"
        center={{ label: 'Crates' }}
        legendPosition="right"
        onClick={(slice) => (clicked = slice)}
      />
    </section>

    <section>
      <h2>Pie</h2>
      <Chart
        data={fruit}
        type="pie"
        maxSlices={4}
      />
    </section>
  </div>

  <section>
    <h2>Percentage</h2>
    <Chart
      data={fruit}
      type="percentage"
      barOptions={{ height: 20 }}
    />
  </section>

  <section>
    <h2>Heatmap</h2>
    <Chart
      data={activity}
      type="heatmap"
      countLabel="commits"
      startSubDomain="Monday"
      radius={2}
    />
  </section>
</main>

<style>
  main {
    max-width: 880px;
    margin: 0 auto;
    padding: 1rem;
    font-family: system-ui, sans-serif;
  }

  section {
    margin-block: 2rem;
  }

  .row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    gap: 1rem;
  }
</style>
