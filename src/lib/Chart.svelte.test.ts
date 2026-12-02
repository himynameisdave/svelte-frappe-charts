import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import {
  AXIS_DATA,
  clickCenter,
  count,
  draw,
  ENTRY_ANIMATION_MS,
  HEATMAP_DATA,
  settle,
  SINGLE_DATA,
  SLICE_DATA,
  texts,
  watchErrors,
} from './testUtils.js';

import type { AxisChartData, DataPoint, FrappeChart, SlicePoint } from './types.js';

function highestTick(root: Element): number {
  return Math.max(...texts(root, 'g.y.axis text').map(Number));
}

function firstWeekdayRow(root: Element): number {
  return Number(root.querySelector('text.subdomain-name')?.getAttribute('y'));
}

describe('chart types', () => {
  it('defaults to a line chart with one path per dataset', async () => {
    const { container } = await draw({ data: AXIS_DATA });

    expect(count(container, 'svg.frappe-chart')).toBe(1);
    expect(count(container, 'g.line-chart')).toBe(1);
    expect(count(container, 'path.line-graph-path')).toBe(2);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(AXIS_DATA.labels);
  });

  it('draws one bar per value on a bar chart', async () => {
    const { container } = await draw({ data: AXIS_DATA, type: 'bar' });

    expect(count(container, 'g.bar-chart')).toBe(1);
    expect(count(container, 'path.bar')).toBe(8);
    expect(count(container, 'path.line-graph-path')).toBe(0);
  });

  it('stacks bars when barOptions.stacked is set', async () => {
    const grouped = await draw({ data: AXIS_DATA, type: 'bar' });
    const stacked = await draw({ data: AXIS_DATA, type: 'bar', barOptions: { stacked: true } });

    // Stacked bars reach the sum of both datasets, so the y axis has to grow past the tallest value.
    expect(highestTick(grouped.container)).toBe(40);
    expect(highestTick(stacked.container)).toBeGreaterThan(40);
  });

  it('draws a horizontal bar chart when barOptions.horizontal is set', async () => {
    const { container } = await draw({ data: AXIS_DATA, type: 'bar', barOptions: { horizontal: true } });

    expect(count(container, 'g.horizontal-bar-chart')).toBe(1);
    expect(count(container, 'g.horizontal-bar-row')).toBe(4);
    expect(count(container, 'path.bar')).toBe(8);
  });

  it('mixes bars and lines per dataset on an axis-mixed chart', async () => {
    const data: AxisChartData = {
      labels: AXIS_DATA.labels,
      datasets: [
        { name: 'Visits', chartType: 'bar', values: [10, 20, 30, 40] },
        { name: 'Target', chartType: 'line', values: [15, 25, 35, 45] },
      ],
    };
    const { container } = await draw({ data, type: 'axis-mixed' });

    expect(count(container, 'path.bar')).toBe(4);
    expect(count(container, 'path.line-graph-path')).toBe(1);
  });

  it('draws one slice per label on a pie chart', async () => {
    const { container } = await draw({ data: SLICE_DATA, type: 'pie' });

    expect(count(container, 'path.pie-path')).toBe(3);
    expect(texts(container, 'text.legend-dataset-label')).toStrictEqual(SLICE_DATA.labels);
  });

  it('draws a donut with the total in the middle', async () => {
    const { container } = await draw({ data: SLICE_DATA, type: 'donut', center: { label: 'Fruit' } });

    expect(count(container, 'path.donut-path')).toBe(3);
    expect(texts(container, 'text.donut-center-value')).toStrictEqual(['60']);
    expect(texts(container, 'text.donut-center-label')).toStrictEqual(['Fruit']);
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe('Apples: 10 (17%), Pears: 20 (33%), Plums: 30 (50%)');
  });

  it('draws one segment per label on a percentage chart', async () => {
    const { container } = await draw({ data: SLICE_DATA, type: 'percentage' });

    expect(count(container, 'g.percentage-chart')).toBe(1);
    expect(count(container, '.percentage-bar')).toBe(3);
  });

  it('draws one square per day on a heatmap', async () => {
    const { container } = await draw({ data: HEATMAP_DATA, type: 'heatmap', discreteDomains: false });

    expect(count(container, 'g.heatmap-chart')).toBe(1);
    expect(count(container, 'rect.day[data-value]')).toBe(31);
    expect(count(container, 'rect.day[data-value="9"]')).toBe(1);
    expect(texts(container, 'text.domain-name')).toStrictEqual(['JAN']);
  });
});

describe('options', () => {
  it('passes title, colors and height through to frappe-charts', async () => {
    const { container } = await draw({
      data: SINGLE_DATA,
      title: 'Weekly visits',
      colors: ['#ff0000'],
      height: 420,
    });

    expect(texts(container, 'text.title')).toStrictEqual(['Weekly visits']);
    expect(container.querySelector<SVGPathElement>('path.line-graph-path')?.style.stroke).toBe('rgb(255, 0, 0)');
    expect(container.querySelector('svg')?.getAttribute('height')).toBe('420');
  });

  it('fills the wrapper element when height is 100%', async () => {
    const { container } = await draw({ data: SINGLE_DATA, height: '100%', style: 'height: 333px' });

    expect(container.querySelector('svg')?.getAttribute('height')).toBe('333');
  });

  it('puts class and style on the wrapper element, not into the frappe options', async () => {
    const { container } = await draw({ data: SINGLE_DATA, class: 'sales', style: 'max-width: 500px' });

    const wrapper = container.querySelector<HTMLElement>('.sales');
    expect(wrapper?.style.maxWidth).toBe('500px');
    expect(wrapper?.querySelector(':scope > .chart-container')).not.toBeNull();
  });

  it('draws markers, regions and axis titles', async () => {
    const { container } = await draw({
      type: 'bar',
      data: {
        ...AXIS_DATA,
        yMarkers: [{ label: 'Goal', value: 35 }],
        xMarkers: [{ label: 'Launch', value: 'Tue' }],
        yRegions: [{ label: 'Healthy', start: 10, end: 20 }],
        xRegions: [{ label: 'Sprint', start: 'Tue', end: 'Wed' }],
      },
      axisOptions: { xAxisTitle: 'Day', yAxisTitle: 'Count' },
    });

    expect(texts(container, 'g.y-markers .chart-label')).toStrictEqual(['Goal']);
    expect(texts(container, 'g.x-markers text')).toStrictEqual(['Launch']);
    expect(texts(container, 'g.y-regions text')).toStrictEqual(['Healthy']);
    expect(texts(container, 'g.x-regions text')).toStrictEqual(['Sprint']);
    expect(texts(container, 'text.axis-title')).toStrictEqual(['Day', 'Count']);
  });

  it('formats axis labels and values over points with numberFormatter', async () => {
    const { container } = await draw({
      data: SINGLE_DATA,
      type: 'bar',
      valuesOverPoints: true,
      axisOptions: { numberFormatter: (value) => `$${value}` },
    });

    expect(texts(container, 'text.data-point-value')).toStrictEqual(['$10', '$20', '$30']);
    expect(texts(container, 'g.y.axis text').every((label) => label.startsWith('$'))).toBe(true);
  });

  it('applies line options: dots, region fill and a dashed line', async () => {
    const { container } = await draw({
      data: SINGLE_DATA,
      lineOptions: { showDots: true, regionFill: true, dashed: true },
    });

    expect(count(container, 'g.dataset-line circle')).toBe(3);
    expect(count(container, 'path.region-fill')).toBe(1);
    expect(count(container, 'path.line-graph-path.dashed')).toBe(1);
  });

  it('lets a dataset override the chart-level line options', async () => {
    const data: AxisChartData = {
      labels: AXIS_DATA.labels,
      datasets: [
        { name: 'Solid', values: [1, 2, 3, 4] },
        { name: 'Dashed', values: [4, 3, 2, 1], lineOptions: { dashed: true } },
      ],
    };
    const { container } = await draw({ data });

    expect(count(container, 'path.line-graph-path')).toBe(2);
    expect(count(container, 'path.line-graph-path.dashed')).toBe(1);
  });

  it('hides the legend when showLegend is off', async () => {
    const shown = await draw({ data: AXIS_DATA });
    const hidden = await draw({ data: AXIS_DATA, showLegend: false });

    expect(texts(shown.container, 'text.legend-dataset-label')).toStrictEqual(['Visits', 'Signups']);
    expect(count(hidden.container, 'g.chart-legend')).toBe(0);
  });

  it('formats slice values with tooltipOptions.formatTooltipY', async () => {
    const { container } = await draw({
      data: SLICE_DATA,
      type: 'pie',
      tooltipOptions: { formatTooltipY: (value) => `${value} kg` },
    });

    expect(texts(container, 'text.legend-dataset-value')).toStrictEqual(['10 kg', '20 kg', '30 kg']);
  });

  it('passes null to a y formatter for a gap in a line', async () => {
    const formatTooltipY = vi.fn<(value: number | null) => string>((value) => value?.toFixed(2) ?? 'No value');
    await draw({
      data: { labels: ['Mon', 'Tue'], datasets: [{ values: [1, null] }] },
      lineOptions: { showGaps: true },
      tooltipOptions: { formatTooltipY },
    });

    expect(formatTooltipY).toHaveBeenCalledWith(null, expect.objectContaining({ index: 0 }));
  });

  it('merges slices past maxSlices into one', async () => {
    const { container } = await draw({ data: SLICE_DATA, type: 'pie', maxSlices: 2 });

    expect(count(container, 'path.pie-path')).toBe(2);
    expect(texts(container, 'text.legend-dataset-label')).toStrictEqual(['Plums', 'Rest']);
  });

  it('starts heatmap weeks on Monday when asked', async () => {
    const sunday = await draw({ type: 'heatmap', data: HEATMAP_DATA });
    const monday = await draw({ type: 'heatmap', data: HEATMAP_DATA, startSubDomain: 'Monday' });

    // The weekday labels stay Mon/Wed/Fri. What moves is the row Monday sits on: second, then first.
    expect(firstWeekdayRow(sunday.container)).toBeGreaterThan(0);
    expect(firstWeekdayRow(monday.container)).toBe(0);
  });

  it('applies the heatmap legend labels, month gaps and square radius', async () => {
    const { container } = await draw({
      type: 'heatmap',
      data: { ...HEATMAP_DATA, end: new Date(2026, 1, 28) },
      legendLabels: ['Few', 'Many'],
      radius: 3,
    });

    expect(texts(container, 'text.domain-name')).toStrictEqual(['JAN', 'FEB']);
    expect(texts(container, 'g.chart-legend text')).toStrictEqual(['Few', 'Many']);
    expect(container.querySelector('rect.day')?.getAttribute('rx')).toBe('3');
  });
});

describe('clicks', () => {
  it('reports the clicked point of an axis chart through onClick', async () => {
    const onClick = vi.fn<(point: DataPoint) => void>();
    const { container } = await draw({ data: SINGLE_DATA, type: 'bar', onClick });

    const bars = container.querySelectorAll('path.bar');
    clickCenter(bars[1]!);

    expect(onClick).toHaveBeenCalledExactlyOnceWith({ index: 1, label: 'Tue', values: [20] });
  });

  it('reports the clicked slice of a donut through onClick', async () => {
    const onClick = vi.fn<(slice: SlicePoint) => void>();
    const { container } = await draw({ data: SLICE_DATA, type: 'donut', onClick });

    clickCenter(container.querySelectorAll('path.donut-path')[2]!);

    expect(onClick).toHaveBeenCalledExactlyOnceWith({ index: 2, label: 'Plums', value: 30 });
  });

  it('reports the clicked slice of a pie through onClick', async () => {
    const onClick = vi.fn<(slice: SlicePoint) => void>();
    const { container } = await draw({ data: SLICE_DATA, type: 'pie', onClick });

    clickCenter(container.querySelectorAll('path.pie-path')[0]!);

    expect(onClick).toHaveBeenCalledExactlyOnceWith({ index: 0, label: 'Apples', value: 10 });
  });
});

describe('reactivity', () => {
  it('updates the same chart when only data changes', async () => {
    const { container, component, rerender } = await draw({ data: SINGLE_DATA });
    const chart = component.getChart();

    await rerender({ data: { labels: ['Sat', 'Sun'], datasets: [{ values: [5, 6] }] } });

    expect(component.getChart()).toBe(chart);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['Sat', 'Sun']);
    expect(count(container, 'svg.frappe-chart')).toBe(1);
  });

  it('adds and removes y markers and regions after the chart has drawn', async () => {
    const { container, rerender } = await draw({ data: SINGLE_DATA });
    const labels = () => texts(container, 'svg text');

    await rerender({
      data: {
        ...SINGLE_DATA,
        yMarkers: [{ label: 'Target', value: 15 }],
        yRegions: [{ label: 'Forecast', start: 20, end: 25 }],
      },
    });
    expect(labels()).toContain('Target');
    expect(labels()).toContain('Forecast');

    await rerender({ data: SINGLE_DATA });
    expect(labels()).not.toContain('Target');
    expect(labels()).not.toContain('Forecast');
  });

  it('treats an empty list of y markers or regions like none at all', async () => {
    const uncaught = watchErrors();
    const empty = { ...AXIS_DATA, yMarkers: [], yRegions: [] };
    const { container, rerender } = await draw({ data: empty, animate: true });
    await settle(ENTRY_ANIMATION_MS);
    // frappe-charts animates a placeholder in for each list, and an empty list never replaces it.
    expect(count(container, 'g.y-markers')).toBe(0);
    expect(count(container, 'g.y-regions')).toBe(0);

    await rerender({ data: { ...empty, yMarkers: [{ label: 'Target', value: 15 }] } });
    await settle(ENTRY_ANIMATION_MS);
    expect(texts(container, 'g.y-markers .chart-label')).toStrictEqual(['Target']);

    await rerender({ data: empty });
    await settle(ENTRY_ANIMATION_MS);
    expect(texts(container, 'g.y-markers .chart-label')).toStrictEqual([]);

    uncaught.stop();
    expect(uncaught.errors).toStrictEqual([]);
  });

  it('redraws the legend when a dataset name changes', async () => {
    const { container, rerender } = await draw({ data: AXIS_DATA });

    await rerender({
      data: {
        ...AXIS_DATA,
        datasets: AXIS_DATA.datasets.map((dataset) => ({ ...dataset, name: dataset.name?.toUpperCase() })),
      },
    });

    expect(texts(container, '.chart-legend text')).toStrictEqual(['VISITS', 'SIGNUPS']);
  });

  it('updates when $state data is mutated in place', async () => {
    const data: AxisChartData = $state({ labels: ['Mon', 'Tue'], datasets: [{ values: [1, 2] }] });
    const { container, component } = await draw({ data });
    const chart = component.getChart();

    data.labels.push('Wed');
    data.datasets[0]!.values.push(3);
    flushSync();

    expect(component.getChart()).toBe(chart);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['Mon', 'Tue', 'Wed']);
    expect(component.getDataPoint(2)).toStrictEqual({ index: 2, label: 'Wed', values: [3] });
  });

  it('animates to new data by default', async () => {
    const { container, rerender } = await draw({ data: SINGLE_DATA, type: 'bar', animate: true });

    await rerender({ data: { labels: ['Sat', 'Sun'], datasets: [{ values: [5, 6] }] } });

    await expect.poll(() => texts(container, 'g.x.axis text')).toStrictEqual(['Sat', 'Sun']);
    await expect.poll(() => count(container, 'path.bar')).toBe(2);
  });

  it('rebuilds the chart when any other prop changes', async () => {
    const { container, component, rerender } = await draw({ data: SINGLE_DATA, type: 'line' });
    const first = component.getChart()!;
    const destroy = vi.spyOn(first, 'destroy');

    await rerender({ type: 'bar' });

    expect(destroy).toHaveBeenCalledOnce();
    expect(component.getChart()).not.toBe(first);
    expect(count(container, 'svg.frappe-chart')).toBe(1);
    expect(count(container, '.chart-container')).toBe(1);
    expect(count(container, 'path.bar')).toBe(3);
    expect(count(container, 'path.line-graph-path')).toBe(0);
  });

  it('rebuilds with the latest data when data and another prop change together', async () => {
    const { container, rerender } = await draw({ data: SINGLE_DATA });

    await rerender({ title: 'Weekend', data: { labels: ['Sat', 'Sun'], datasets: [{ values: [5, 6] }] } });

    expect(texts(container, 'text.title')).toStrictEqual(['Weekend']);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['Sat', 'Sun']);
  });

  it('does not rebuild when a prop is set to the value it already has', async () => {
    const { component, rerender } = await draw({ data: SINGLE_DATA, title: 'Same' });
    const chart = component.getChart();

    await rerender({ title: 'Same' });

    expect(component.getChart()).toBe(chart);
  });

  it('destroys the chart and empties the element on unmount', async () => {
    const { container, component, unmount } = await draw({ data: SINGLE_DATA });
    const chart = component.getChart()!;
    const destroy = vi.spyOn(chart, 'destroy');

    await unmount();

    expect(destroy).toHaveBeenCalledOnce();
    expect(count(container, 'svg')).toBe(0);
    expect(component.getChart()).toBeUndefined();
  });

  it('survives being unmounted while the entry animation is still running', async () => {
    const uncaught = watchErrors();

    const { unmount } = await draw({ data: AXIS_DATA, type: 'bar', animate: true, isNavigable: true });
    await unmount();
    await settle(ENTRY_ANIMATION_MS);

    uncaught.stop();
    expect(uncaught.errors).toStrictEqual([]);
  });
});

describe('methods', () => {
  it('adds and removes data points', async () => {
    const { container, component } = await draw({ data: SINGLE_DATA });

    component.addDataPoint('Thu', [40]);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['Mon', 'Tue', 'Wed', 'Thu']);

    component.addDataPoint('Sun', [5], 0);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu']);

    component.removeDataPoint(0);
    component.removeDataPoint();
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['Mon', 'Tue', 'Wed']);
  });

  it('replaces the values of one dataset or all of them', async () => {
    const { component } = await draw({ data: AXIS_DATA });

    component.updateDataset([9, 9, 9, 9], 1);
    expect(component.getDataPoint(0)).toStrictEqual({ index: 0, label: 'Mon', values: [10, 9] });

    component.updateDatasets([
      [1, 1, 1, 1],
      [2, 2, 2, 2],
    ]);
    expect(component.getDataPoint(3)).toStrictEqual({ index: 3, label: 'Thu', values: [1, 2] });
  });

  it('ignores updateDatasets on a pie chart', async () => {
    const { component } = await draw({ data: SLICE_DATA, type: 'pie' });

    expect(() => component.updateDatasets([[1, 2, 3]])).not.toThrow();
  });

  it('returns no data point when there is no selection or the index is out of range', async () => {
    const { component } = await draw({ data: SINGLE_DATA });

    expect(component.getDataPoint()).toBeUndefined();
    expect(component.getDataPoint(SINGLE_DATA.labels.length)).toBeUndefined();
  });

  it('downloads the chart as an SVG file', async () => {
    const { component } = await draw({ data: SINGLE_DATA, title: 'Visits' });
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();

    component.exportChart();

    const file = createObjectURL.mock.calls[0]?.[0] as Blob;
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('Visits');
    expect(link.href).toBe('blob:test');
    expect(file).toBeInstanceOf(Blob);
    expect(file.type).toBe('image/svg+xml; charset=utf-8');
    await expect(file.text()).resolves.toContain('<svg');

    createObjectURL.mockRestore();
    click.mockRestore();
  });

  it('exposes the frappe-charts instance', async () => {
    const { component } = await draw({ data: SINGLE_DATA });

    expect(component.getChart()).toStrictEqual(expect.objectContaining({ title: '', type: 'line' }));
  });

  it('does nothing once the chart is gone', async () => {
    const { component, unmount } = await draw({ data: SINGLE_DATA });
    await unmount();

    expect(() => {
      component.addDataPoint('Thu', [40]);
      component.removeDataPoint();
      component.updateDataset([1, 2, 3]);
      component.updateDatasets([[1, 2, 3]]);
      component.setCurrentDataPoint(0);
      component.exportChart();
    }).not.toThrow();
    expect(component.getDataPoint(0)).toBeUndefined();
  });
});

describe('navigation', () => {
  it('reports the clicked point through ondataselect', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const { container } = await draw({ data: SINGLE_DATA, type: 'bar', isNavigable: true, ondataselect });

    container.querySelectorAll('path.bar')[1]!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(ondataselect).toHaveBeenCalledExactlyOnceWith({ index: 1, label: 'Tue', values: [20] });
  });

  it('selects a point through setCurrentDataPoint', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const { component } = await draw({ data: SINGLE_DATA, type: 'bar', isNavigable: true, ondataselect });

    component.setCurrentDataPoint(2);

    expect(ondataselect).toHaveBeenCalledExactlyOnceWith({ index: 2, label: 'Wed', values: [30] });
  });

  it('moves the selection with the arrow keys', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const { component } = await draw({ data: SINGLE_DATA, type: 'bar', isNavigable: true, ondataselect });
    component.setCurrentDataPoint(2);
    ondataselect.mockClear();

    await userEvent.keyboard('{ArrowLeft}');
    await userEvent.keyboard('{ArrowLeft}');
    await userEvent.keyboard('{ArrowRight}');

    expect(ondataselect.mock.calls.map(([point]) => point.index)).toStrictEqual([1, 0, 1]);
  });

  // A few milliseconds after a chart mounts, frappe-charts redraws for its resize observer and, as
  // a side effect, selects the last point. An arrow key therefore means two different things
  // depending on which side of that redraw it lands. Each test below pins one side down, instead
  // of leaving it to how fast the key press travels.
  it('ignores an arrow key while frappe has no point selected', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const { component } = await draw({ data: SINGLE_DATA, type: 'bar', isNavigable: true, ondataselect });
    const chart = component.getChart() as unknown as { state: { currentIndex?: number } };

    // The state before that first redraw, whether or not it has already happened.
    chart.state.currentIndex = undefined;
    // Dispatched directly, so the handler has run by the time this line returns.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));

    // frappe answers with index NaN here, which is not a point.
    expect(chart.state.currentIndex).toBeNaN();
    expect(ondataselect).not.toHaveBeenCalled();
  });

  it('moves from the last point once frappe has selected it after mounting', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const { component } = await draw({ data: SINGLE_DATA, type: 'bar', isNavigable: true, ondataselect });
    const chart = component.getChart() as unknown as { state: { currentIndex?: number } };
    await expect.poll(() => chart.state.currentIndex).toBe(2);
    expect(ondataselect).not.toHaveBeenCalled();

    await userEvent.keyboard('{ArrowLeft}');

    expect(ondataselect).toHaveBeenCalledExactlyOnceWith({ index: 1, label: 'Tue', values: [20] });
  });

  it('ignores selection on an empty chart', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const { component } = await draw({ data: { labels: [], datasets: [] }, isNavigable: true, ondataselect });

    component.setCurrentDataPoint(0);

    expect(ondataselect).not.toHaveBeenCalled();
    expect(component.getDataPoint()).toBeUndefined();
  });

  it('answers the arrow keys once after the chart was rebuilt', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const { component, rerender } = await draw({
      data: SINGLE_DATA,
      type: 'bar',
      isNavigable: true,
      ondataselect,
    });
    // Give the first chart a selection, so that it would answer the key press too if it still listened.
    component.setCurrentDataPoint(2);
    await rerender({ title: 'Rebuilt' });
    component.setCurrentDataPoint(2);
    ondataselect.mockClear();

    await userEvent.keyboard('{ArrowLeft}');

    expect(ondataselect).toHaveBeenCalledExactlyOnceWith({ index: 1, label: 'Tue', values: [20] });
  });

  it('removes navigation listeners from replaced and unmounted charts', async () => {
    const { component, container, rerender, unmount } = await draw({ data: SINGLE_DATA, isNavigable: true });
    const first = component.getChart() as FrappeChart & { updateOverlay: () => void };
    const updateOverlay = vi.spyOn(first, 'updateOverlay');
    const firstMeasure = vi.spyOn(container.querySelector('.chart-container')!, 'getBoundingClientRect');

    await rerender({ title: 'Rebuilt' });
    component.setCurrentDataPoint(0);
    await userEvent.keyboard('{ArrowRight}');

    expect(updateOverlay).not.toHaveBeenCalled();
    expect(firstMeasure).not.toHaveBeenCalled();

    const secondMeasure = vi.spyOn(container.querySelector('.chart-container')!, 'getBoundingClientRect');
    await unmount();
    await userEvent.keyboard('{ArrowLeft}');

    expect(secondMeasure).not.toHaveBeenCalled();
  });

  it('always calls the latest ondataselect handler without rebuilding', async () => {
    const first = vi.fn<(point: DataPoint) => void>();
    const second = vi.fn<(point: DataPoint) => void>();
    const { component, rerender } = await draw({
      data: SINGLE_DATA,
      type: 'bar',
      isNavigable: true,
      ondataselect: first,
    });
    const chart = component.getChart();

    await rerender({ ondataselect: second });
    component.setCurrentDataPoint(0);

    expect(component.getChart()).toBe(chart);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });
});
