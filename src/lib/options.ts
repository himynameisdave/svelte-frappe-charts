import type {
  AxisChartOptions,
  ChartData,
  ChartOptions,
  ChartProps,
  ChartWrapperProps,
  DataPoint,
  DeepReadonly,
  FrappeDataPoint,
} from './types.js';

type WrapperKey = keyof ChartWrapperProps;

const WRAPPER_KEYS = new Set<string>(['ondataselect', 'class', 'style'] satisfies WrapperKey[]);

/**
 * Turns the props of `<Chart>` into the options object frappe-charts expects.
 *
 * Drops the props only the wrapper reads, leaves out `undefined` values so frappe's own defaults
 * apply, defaults `type` to `'line'`, and fixes the one switch frappe compares strictly.
 *
 * @param props The component props, in any order.
 *
 * @returns A new options object. `props` is not modified.
 */
export function toFrappeOptions(props: DeepReadonly<ChartProps>): ChartOptions {
  // frappe only falls back to a line chart, not to the line chart's color palette, when `type` is missing.
  const options: Record<string, unknown> = { type: 'line' };
  for (const [key, value] of Object.entries(props)) {
    if (!WRAPPER_KEYS.has(key) && value !== undefined) {
      options[key] = value;
    }
  }
  // frappe checks `discreteDomains === 0`, so `false` would otherwise read as "on".
  if (options.discreteDomains === false) {
    options.discreteDomains = 0;
  }
  return options as unknown as ChartOptions;
}

/** Horizontal bars use a separate Frappe class with different layout and navigation. */
export function usesAxisChart(
  options: DeepReadonly<ChartOptions>,
): options is DeepReadonly<AxisChartOptions> {
  return (
    options.type === undefined
    || options.type === 'line'
    || options.type === 'axis-mixed'
    || (options.type === 'bar' && !options.barOptions?.horizontal)
  );
}

/** Data fields that require drawing the axis chart's layout again. */
export function getAxisLayout(options: DeepReadonly<ChartOptions>) {
  if (!usesAxisChart(options)) {
    return;
  }
  const { datasets, yMarkers, yRegions } = options.data;
  return {
    // An empty list counts as none: `prepareData` leaves it out before frappe sees it.
    hasMarkers: yMarkers !== undefined && yMarkers.length > 0,
    hasRegions: yRegions !== undefined && yRegions.length > 0,
    names:
      options.showLegend === false || options.showLegend === 0 || datasets.length < 2
        ? []
        : datasets.map(({ name }) => name),
  };
}

/** Frappe can return a point with no index or label when there is no selection. */
export function toDataPoint(point: FrappeDataPoint | undefined): DataPoint | undefined {
  if (!point) {
    return undefined;
  }
  const { index, label, values } = point;
  if (
    typeof index !== 'number'
    || !Number.isInteger(index)
    || index < 0
    || typeof label !== 'string'
    || !Array.isArray(values)
  ) {
    return undefined;
  }
  return { index, label, values: Array.from(values, (value) => value ?? null) };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/**
 * Compares two option or data values by content rather than identity.
 *
 * Plain objects, arrays and dates are compared deeply. Everything else, functions included, is equal
 * only to itself, so a new formatter function counts as a change.
 *
 * @param a The first value.
 * @param b The second value.
 *
 * @returns Whether frappe-charts would draw the same thing for both.
 */
export function isEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => isEqual(item, b[index]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => key in b && isEqual(a[key], b[key]));
  }
  return false;
}

/**
 * Fills datasets that are shorter than `labels` with zeros.
 *
 * Frappe-charts means to do this itself, but its fill helper reads `0` as "no fill value given" and
 * repeats the last value instead. Pie, donut and percentage charts sum the gaps to `NaN`.
 *
 * @param data The `data` prop of any chart type. Heatmap data is returned as it is.
 *
 * @returns `data`, or a copy with the short datasets padded. `data` is not modified.
 */
export function padDatasets(data: DeepReadonly<ChartData>): DeepReadonly<ChartData> {
  if (!('labels' in data) || !Array.isArray(data.labels) || !Array.isArray(data.datasets)) {
    return data;
  }
  const { length } = data.labels;
  if (data.datasets.every((dataset) => !Array.isArray(dataset.values) || dataset.values.length >= length)) {
    return data;
  }
  return {
    ...data,
    datasets: data.datasets.map((dataset) => {
      if (!Array.isArray(dataset.values) || dataset.values.length >= length) {
        return dataset;
      }
      const padding = Array.from({ length: length - dataset.values.length }, () => 0);
      return { ...dataset, values: [...dataset.values, ...padding] };
    }),
  };
}

const Y_GUIDES = ['yMarkers', 'yRegions'] as const;

/**
 * Leaves out `yMarkers` and `yRegions` when they are empty arrays.
 *
 * Frappe-charts animates a placeholder marker or region in whenever the key exists. With an empty
 * array nothing ever replaces the placeholder, and the entry animation throws on it.
 *
 * @param data The `data` prop of any chart type.
 *
 * @returns `data`, or a copy without the empty keys. `data` is not modified.
 */
export function dropEmptyGuides(data: DeepReadonly<ChartData>): DeepReadonly<ChartData> {
  const source: Readonly<Record<string, unknown>> = data;
  const empty = Y_GUIDES.filter((key) => Array.isArray(source[key]) && source[key].length === 0);
  if (empty.length === 0) {
    return data;
  }
  const kept = Object.entries(source).filter(([key]) => !empty.some((guide) => guide === key));
  return Object.fromEntries(kept) as DeepReadonly<ChartData>;
}

/**
 * Applies every fix `data` needs before frappe-charts sees it.
 *
 * @param data The `data` prop of any chart type.
 *
 * @returns `data`, or a corrected copy. `data` is not modified.
 */
export function prepareData(data: DeepReadonly<ChartData>): DeepReadonly<ChartData> {
  return dropEmptyGuides(padDatasets(data));
}
