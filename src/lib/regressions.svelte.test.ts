// One test per bug report in the issue tracker, named after the issue it guards.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { count, draw, ENTRY_ANIMATION_MS, settle, texts, watchAttributes, watchErrors } from './testUtils.js';

import type { AxisChartData, DataPoint } from './types.js';

function shownLabels(root: Element): number {
  return texts(root, 'g.x.axis text').filter(Boolean).length;
}

describe('reported issues', () => {
  const consoleError = vi.spyOn(console, 'error');
  let uncaught = watchErrors();

  beforeEach(() => {
    consoleError.mockClear();
    uncaught = watchErrors();
  });

  afterEach(() => {
    uncaught.stop();
    // oxlint-disable-next-line vitest/no-standalone-expect -- every test in this block must also finish without an uncaught error
    expect(uncaught.errors).toStrictEqual([]);
    // oxlint-disable-next-line vitest/no-standalone-expect -- frappe reports some failures through console.error instead of throwing
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('#40 keeps a single chart when data and type are updated repeatedly', async () => {
    const { container, rerender } = await draw({
      type: 'line',
      data: { labels: ['a', 'b'], datasets: [{ values: [1, 2] }] },
    });

    await rerender({ data: { labels: ['c', 'd', 'e'], datasets: [{ values: [3, 4, 5] }] } });
    await rerender({ type: 'bar' });
    await rerender({ data: { labels: ['a', 'b'], datasets: [{ values: [1, 2] }] } });
    await rerender({ data: { labels: ['a', 'b'], datasets: [{ values: [1, 2] }] } });

    expect(count(container, '.chart-container')).toBe(1);
    expect(count(container, 'svg')).toBe(1);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['a', 'b']);
  });

  it('#47 navigates the README bar chart without throwing', async () => {
    const ondataselect = vi.fn<(point: DataPoint) => void>();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const data: AxisChartData = {
      labels: [...days, ...days, 'Sun', 'Mon'],
      datasets: [{ values: [300, 250, 720, 560, 370, 610, 690, 410, 370, 480, 620, 260, 170, 510, 630, 710] }],
    };
    const { container } = await draw({ data, type: 'bar', isNavigable: true, animate: true, ondataselect });
    await settle(ENTRY_ANIMATION_MS);

    container.querySelectorAll('path.bar')[2]!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowLeft}');
    await userEvent.keyboard('{ArrowLeft}');

    expect(ondataselect.mock.calls.map(([point]) => [point.index, point.label, point.values])).toStrictEqual([
      [2, 'Tue', [720]],
      [3, 'Wed', [560]],
      [2, 'Tue', [720]],
      [1, 'Mon', [250]],
    ]);
  });

  it('#52 applies axisOptions and lineOptions together', async () => {
    const labels = Array.from({ length: 12 }, (_, index) => `Label number ${index}`);
    const data: AxisChartData = { labels, datasets: [{ values: labels.map((_, index) => index % 7) }] };

    const plain = await draw({ data, style: 'width: 600px' });
    const series = await draw({
      data,
      style: 'width: 600px',
      axisOptions: { xIsSeries: true, xAxisMode: 'tick' },
      lineOptions: { spline: true, showDots: true },
    });

    // xIsSeries drops the labels that would overlap; without it every label is kept, cut short.
    expect(shownLabels(plain.container)).toBe(12);
    expect(shownLabels(series.container)).toBeLessThan(12);
    // A spline is drawn with cubic curves, a plain line with straight segments.
    expect(plain.container.querySelector('path.line-graph-path')?.getAttribute('d')).not.toContain('C');
    expect(series.container.querySelector('path.line-graph-path')?.getAttribute('d')).toContain('C');
    expect(count(series.container, 'g.dataset-line circle')).toBe(12);
  });

  it('#58 fills values missing from the end of a dataset with zero', async () => {
    const { container, component } = await draw({
      type: 'bar',
      data: {
        labels: ['MO', 'DI', 'MI', 'DO', 'FR'],
        datasets: [
          { name: 'Closed', values: [4, 2, 6] },
          { name: 'Worked', values: [5, 3, 7] },
          { name: 'Minutes', values: [90, 30, 120] },
        ],
      },
    });

    expect(component.getDataPoint(2)).toStrictEqual({ index: 2, label: 'MI', values: [6, 7, 120] });
    expect(component.getDataPoint(3)).toStrictEqual({ index: 3, label: 'DO', values: [0, 0, 0] });
    expect(component.getDataPoint(4)).toStrictEqual({ index: 4, label: 'FR', values: [0, 0, 0] });
    expect(count(container, 'path.bar')).toBe(15);
    expect(texts(container, 'g.x.axis text')).toStrictEqual(['MO', 'DI', 'MI', 'DO', 'FR']);
  });

  it('#58 fills missing values with zero on updates and on slice charts too', async () => {
    const { container, component, rerender } = await draw({
      data: { labels: ['a', 'b', 'c'], datasets: [{ values: [1, 2, 3] }] },
    });
    await rerender({ data: { labels: ['a', 'b', 'c', 'd'], datasets: [{ values: [9] }] } });
    expect(component.getDataPoint(3)).toStrictEqual({ index: 3, label: 'd', values: [0] });

    const pie = await draw({
      type: 'donut',
      data: { labels: ['a', 'b', 'c'], datasets: [{ values: [10, 30] }, { values: [5] }] },
    });
    expect(texts(pie.container, 'text.donut-center-value')).toStrictEqual(['45']);
    expect(count(container, 'svg')).toBe(1);
  });

  it('#59 adds a dataset to a chart that started with one', async () => {
    const labels = ['a', 'b', 'c'];
    const { container, rerender } = await draw({
      animate: true,
      data: { labels, datasets: [{ name: 'First', values: [1, 2, 3] }] },
    });
    await settle(ENTRY_ANIMATION_MS);

    await rerender({
      data: {
        labels,
        datasets: [
          { name: 'First', values: [1, 2, 3] },
          { name: 'Second', values: [3, 2, 1] },
        ],
      },
    });
    await settle(ENTRY_ANIMATION_MS);

    expect(count(container, 'path.line-graph-path')).toBe(2);
    expect(texts(container, 'text.legend-dataset-label')).toStrictEqual(['First', 'Second']);
  });

  it('#59 adds a dataset to a chart that started with none', async () => {
    const labels = ['a', 'b', 'c'];
    const { container, rerender } = await draw({ data: { labels, datasets: [] } });

    await rerender({ data: { labels, datasets: [{ name: 'First', values: [1, 2, 3] }] } });

    expect(count(container, 'path.line-graph-path')).toBe(1);
  });

  it('#68 animates a filled spline over flat values without NaN in a path', async () => {
    // The NaN only ever showed up in the values frappe-charts v1 animated through, so the paths
    // have to be watched while the entry animation runs, not just checked once it is over.
    const broken = watchAttributes(document.body, 'NaN');

    const { container } = await draw({
      animate: true,
      height: 200,
      data: {
        labels: ['a', 'b', 'c', 'd', 'e', 'f'],
        datasets: [{ values: [0, 0, 0, 0.5, 0.5, 0] }],
        yMarkers: [{ label: 'Threshold', value: 0.4, options: { labelPos: 'left' } }],
        yRegions: [{ label: 'Optimum Range', start: 0.2, end: 0.6 }],
      },
      lineOptions: { dotSize: 3, spline: true, regionFill: true },
      axisOptions: { xAxisMode: 'tick' },
    });
    await settle(ENTRY_ANIMATION_MS);

    broken.stop();
    expect(broken.seen).toStrictEqual([]);
    expect(count(container, 'path.region-fill')).toBe(1);
  });
});
