// Uses the published package the way an app would, through its package name.
import { mount } from 'svelte';
import Chart, {
  type AxisChartData,
  type ChartOptions,
  type ChartProps,
  type DataPoint,
  type FrappeChart,
} from 'svelte-frappe-charts';

const data: AxisChartData = {
  labels: ['Mon', 'Tue'],
  datasets: [{ name: 'Visits', values: [1, 2] }],
};

const props: ChartProps = {
  data,
  type: 'bar',
  isNavigable: true,
  ondataselect: (point: DataPoint) => {
    console.log(point.index, point.label, point.values);
  },
};

const chart = mount(Chart, { target: document.body, props });
chart.addDataPoint('Wed', [3]);
const instance: FrappeChart | undefined = chart.getChart();
const point: DataPoint | undefined = chart.getDataPoint(0);

const donut: ChartOptions = { type: 'donut', data: { labels: ['a'], datasets: [{ values: [1] }] } };

// @ts-expect-error -- line options do not exist on a pie chart
const wrong: ChartProps = { type: 'pie', data: { labels: [], datasets: [] }, lineOptions: {} };

export { donut, instance, point, wrong };
