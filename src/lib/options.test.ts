import { describe, expect, it } from 'vitest';

import { dropEmptyGuides, isEqual, padDatasets, prepareData, toFrappeOptions } from './options.js';

import type { AxisChartData, ChartProps, HeatmapData } from './types.js';

const data: AxisChartData = { labels: ['a', 'b', 'c'], datasets: [{ values: [1, 2, 3] }] };

function format(value: number): string {
  return `${value}`;
}

describe(toFrappeOptions, () => {
  it('defaults the chart type to line', () => {
    expect(toFrappeOptions({ data })).toStrictEqual({ type: 'line', data });
  });

  it('keeps the given chart type and options', () => {
    const props: ChartProps = { data, type: 'bar', title: 'Sales', barOptions: { stacked: true } };

    expect(toFrappeOptions(props)).toStrictEqual(props);
  });

  it('drops the props only the wrapper reads', () => {
    const options = toFrappeOptions({ data, class: 'chart', style: 'height: 1px', ondataselect: () => {} });

    expect(options).toStrictEqual({ type: 'line', data });
  });

  it('leaves out undefined values so that frappe-charts applies its own defaults', () => {
    const options = toFrappeOptions({ data, title: undefined, height: undefined });

    expect(Object.keys(options)).toStrictEqual(['type', 'data']);
  });

  it('turns discreteDomains false into the 0 that frappe-charts compares against', () => {
    const heatmap: HeatmapData = { dataPoints: {} };

    expect(toFrappeOptions({ type: 'heatmap', data: heatmap, discreteDomains: false })).toMatchObject({
      discreteDomains: 0,
    });
    expect(toFrappeOptions({ type: 'heatmap', data: heatmap, discreteDomains: true })).toMatchObject({
      discreteDomains: true,
    });
  });

  it('does not modify the props it is given', () => {
    const props = Object.freeze<ChartProps>({ data, type: 'heatmap', discreteDomains: false } as never);

    expect(() => toFrappeOptions(props)).not.toThrow();
    expect(props).toMatchObject({ discreteDomains: false });
  });
});

describe(isEqual, () => {
  it.each([
    ['primitives', 1, 1],
    ['NaN', Number.NaN, Number.NaN],
    ['nested objects', { a: { b: [1, { c: 2 }] } }, { a: { b: [1, { c: 2 }] } }],
    ['dates', new Date(2026, 0, 1), new Date(2026, 0, 1)],
    ['key order', { a: 1, b: 2 }, { b: 2, a: 1 }],
  ])('treats equal %s as equal', (_, a, b) => {
    expect(isEqual(a, b)).toBe(true);
  });

  it.each([
    ['primitives', 1, 2],
    ['array lengths', [1, 2], [1, 2, 3]],
    ['nested values', { a: { b: [1, 2] } }, { a: { b: [1, 3] } }],
    ['missing keys', { a: 1, b: undefined }, { a: 1, c: undefined }],
    ['dates', new Date(2026, 0, 1), new Date(2026, 0, 2)],
    ['an array and an object', [], {}],
    ['null and an object', null, {}],
  ])('treats different %s as different', (_, a, b) => {
    expect(isEqual(a, b)).toBe(false);
  });

  it('compares functions by identity, so a new formatter counts as a change', () => {
    expect(isEqual({ format }, { format })).toBe(true);
    expect(isEqual({ format }, { format: (value: number) => `${value}` })).toBe(false);
  });
});

describe(padDatasets, () => {
  it('fills short datasets with zeros up to the number of labels', () => {
    const short: AxisChartData = {
      labels: ['a', 'b', 'c'],
      datasets: [{ name: 'short', values: [1] }, { values: [1, 2, 3] }, { values: [] }],
    };

    expect(padDatasets(short)).toStrictEqual({
      labels: ['a', 'b', 'c'],
      datasets: [{ name: 'short', values: [1, 0, 0] }, { values: [1, 2, 3] }, { values: [0, 0, 0] }],
    });
    expect(short.datasets[0]?.values).toStrictEqual([1]);
  });

  it('returns complete data as it is', () => {
    expect(padDatasets(data)).toBe(data);
  });

  it('keeps values that go past the labels for frappe-charts to trim', () => {
    const long: AxisChartData = { labels: ['a'], datasets: [{ values: [1, 2] }] };

    expect(padDatasets(long)).toBe(long);
  });

  it('returns heatmap data as it is', () => {
    const heatmap: HeatmapData = { dataPoints: { '2026-01-01': 1 } };

    expect(padDatasets(heatmap)).toBe(heatmap);
  });
});

describe(dropEmptyGuides, () => {
  it('leaves out empty yMarkers and yRegions', () => {
    const withEmpty: AxisChartData = { ...data, yMarkers: [], yRegions: [] };

    expect(dropEmptyGuides(withEmpty)).toStrictEqual(data);
    expect(withEmpty).toHaveProperty('yMarkers', []);
  });

  it('keeps lists that have entries, and every other key', () => {
    const marked: AxisChartData = {
      ...data,
      yMarkers: [{ label: 'Goal', value: 2 }],
      yRegions: [],
      xMarkers: [],
      xRegions: [],
    };

    expect(dropEmptyGuides(marked)).toStrictEqual({
      ...data,
      yMarkers: [{ label: 'Goal', value: 2 }],
      xMarkers: [],
      xRegions: [],
    });
  });

  it('returns data without empty lists as it is', () => {
    expect(dropEmptyGuides(data)).toBe(data);
  });
});

describe(prepareData, () => {
  it('pads short datasets and drops empty lists in one go', () => {
    const rough: AxisChartData = { labels: ['a', 'b'], datasets: [{ values: [1] }], yMarkers: [] };

    expect(prepareData(rough)).toStrictEqual({ labels: ['a', 'b'], datasets: [{ values: [1, 0] }] });
  });

  it('returns clean data as it is', () => {
    expect(prepareData(data)).toBe(data);
  });
});
