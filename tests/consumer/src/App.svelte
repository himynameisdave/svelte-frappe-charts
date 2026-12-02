<script lang="ts">
  import Chart, { type AxisChartData, type DataPoint } from 'svelte-frappe-charts';

  const data: AxisChartData = { labels: ['Mon', 'Tue'], datasets: [{ values: [1, 2] }] };

  let chart: ReturnType<typeof Chart> | undefined = $state();
  let selected: DataPoint | undefined = $state();
</script>

<Chart
  bind:this={chart}
  {data}
  type="bar"
  isNavigable
  ondataselect={(point) => (selected = point)}
/>
<Chart
  data={{ labels: ['a'], datasets: [{ values: [1] }] }}
  type="donut"
  center={{ label: 'Total' }}
/>
<button onclick={() => chart?.exportChart()}>Export {selected?.label}</button>
