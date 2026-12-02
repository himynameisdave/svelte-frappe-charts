<!--
  Compile-time checks of the public prop types. `bun run check` fails if a line marked
  `@ts-expect-error` stops being an error, or if any other line becomes one.
  The rejected cases live in the script because svelte-check ignores the directive in markup.
  This file is never rendered.
-->
<script lang="ts">
  import Chart, {
    type AxisChartData,
    type ChartProps,
    type DataPoint,
    type FrappeChart,
    type SlicePoint,
  } from '../../src/lib/index.js';

  import type { ComponentProps } from 'svelte';

  const axis: AxisChartData = { labels: ['a'], datasets: [{ values: [1] }] };
  const slices = { labels: ['a'], datasets: [{ values: [1] }] };
  const heat = { dataPoints: { '2026-01-01': 1 } };

  let chart: ReturnType<typeof Chart> | undefined = $state();

  function methods() {
    chart?.addDataPoint('b', [2]);
    chart?.addDataPoint('b', [2], 0);
    chart?.removeDataPoint();
    chart?.updateDataset([1, null], 0);
    chart?.updateDatasets([[1], [2]]);
    chart?.setCurrentDataPoint(0);
    chart?.exportChart();
    const point: DataPoint | undefined = chart?.getDataPoint(0);
    const instance: FrappeChart | undefined = chart?.getChart();
    // @ts-expect-error -- values are numbers or null
    chart?.addDataPoint('b', ['2']);
    return [point, instance];
  }

  // The props type can be used on its own, for example to build a config object.
  const config: ChartProps = { type: 'donut', data: slices, center: { label: 'Total' } };

  // The component's own props type is the exported one, so the checks below hold for markup too.
  type Props = ComponentProps<typeof Chart>;
  const same: ChartProps extends Props ? (Props extends ChartProps ? true : never) : never = true;

  const rejected: Props[] = [
    // @ts-expect-error -- data is required
    { type: 'line' },
    // @ts-expect-error -- unknown chart type
    { data: axis, type: 'scatter' },
    // @ts-expect-error -- line options do not exist on a pie chart
    { data: slices, type: 'pie', lineOptions: { spline: true } },
    // @ts-expect-error -- center only exists on a donut chart
    { data: slices, type: 'pie', center: { label: 'Total' } },
    // @ts-expect-error -- a heatmap takes dataPoints, not labels and datasets
    { data: axis, type: 'heatmap' },
    // @ts-expect-error -- heatmap options do not exist on a line chart
    { data: axis, countLabel: 'commits' },
    // @ts-expect-error -- frappe-charts v1's hideDots is gone, v2 has showDots
    { data: axis, lineOptions: { hideDots: true } },
    // @ts-expect-error -- height is a number or '100%'
    { data: axis, height: '300px' },
    // @ts-expect-error -- legend labels are a pair
    { data: heat, type: 'heatmap', legendLabels: ['Less'] },
    // @ts-expect-error -- ondataselect receives a data point, not a DOM event
    { data: axis, ondataselect: (event: Event) => void event },
    // @ts-expect-error -- a line formatter must handle null gaps
    { data: axis, tooltipOptions: { formatTooltipY: (value: number) => value.toFixed(2) } },
  ];

  void [methods, config, same, rejected];
</script>

<!-- `type` is optional and defaults to a line chart. -->
<Chart
  data={axis}
  bind:this={chart}
/>
<Chart
  data={axis}
  lineOptions={{ spline: true, showDots: 1 }}
  axisOptions={{ xIsSeries: true }}
/>
<Chart
  data={axis}
  type="bar"
  barOptions={{ horizontal: true, stacked: true }}
  isNavigable
  ondataselect={(point) => {
    const index: number = point.index;
    const values: readonly (number | null)[] = point.values;
    void [index, values];
  }}
  onClick={(point: DataPoint) => void point}
  tooltipOptions={{
    formatTooltipX: (label, index) => `${label} ${index}`,
    formatTooltipY: (value) => value?.toFixed(2) ?? 'No value',
  }}
/>
<Chart
  data={axis}
  type="axis-mixed"
  height="100%"
  class="tall"
  style="height: 100vh"
/>
<Chart
  data={slices}
  type="pie"
  maxSlices={5}
  hoverRadio={0.2}
  tooltipOptions={{ formatTooltipY: (value) => value.toFixed(2) }}
  onClick={(slice: SlicePoint) => void slice}
/>
<Chart
  data={slices}
  type="donut"
  center={{ value: 3, label: 'Total' }}
  legendPosition="right"
/>
<Chart
  data={slices}
  type="percentage"
  barOptions={{ height: 20 }}
/>
<Chart
  data={heat}
  type="heatmap"
  startSubDomain="Monday"
  discreteDomains={false}
  legendLabels={['Less', 'More']}
/>
<Chart {...config} />
