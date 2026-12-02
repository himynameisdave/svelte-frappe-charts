<script lang="ts">
  import { Chart as FrappeChartConstructor } from 'frappe-charts';
  import { untrack } from 'svelte';

  import { isEqual, padDatasets, toFrappeOptions } from './options.js';

  import type { ChartOptions, ChartProps, DataPoint, FrappeChart } from './types.js';

  let { ondataselect, class: className, style, data, ...options }: ChartProps = $props();

  let chart: FrappeChart | undefined;

  // Props can all be invalidated at once, for example by `<Chart {...config} />`. Handing back the
  // previous object when nothing really changed keeps that from rebuilding the chart.
  let previous: ChartOptions | undefined;
  const frappeOptions = $derived.by(() => {
    const next = toFrappeOptions({ ...options, data: untrack(() => data) } as ChartProps);
    if (previous !== undefined && isEqual({ ...previous, data: undefined }, { ...next, data: undefined })) {
      return previous;
    }
    previous = next;
    return next;
  });

  // frappe copies `index`, `label` and `values` straight onto the DOM event it fires.
  function onDataSelect(event: Event) {
    const { index, label, values } = event as Event & DataPoint;
    // An arrow key pressed before anything is selected makes frappe report index NaN.
    if (Number.isInteger(index)) {
      ondataselect?.({ index, label, values });
    }
  }

  /**
   * Draws the chart into `node`. Runs again, destroying the previous chart, whenever a prop other
   * than `data` changes: frappe-charts reads its options once, in the constructor.
   */
  function draw(node: HTMLElement) {
    let drawn = untrack(() => padDatasets($state.snapshot(data)));
    const instance = new FrappeChartConstructor(node, { ...frappeOptions, data: drawn } as ChartOptions);
    chart = instance;
    node.addEventListener('data-select', onDataSelect);

    // `data` alone can change without a rebuild, so it gets its own effect and an animated update.
    $effect(() => {
      const next = padDatasets($state.snapshot(data));
      if (!isEqual(next, drawn)) {
        drawn = next;
        instance.update(next);
      }
    });

    return () => {
      node.removeEventListener('data-select', onDataSelect);
      instance.destroy();
      // destroy() leaves frappe's document-level keydown listener behind. Emptying its key map
      // stops a replaced chart from answering arrow keys on behalf of the new one.
      instance.keyActions = {};
      node.replaceChildren();
      if (chart === instance) {
        chart = undefined;
      }
    };
  }

  /**
   * Insert a point into a line, bar or mixed chart.
   *
   * @param label The x label of the new point.
   * @param values One value per dataset.
   * @param index Where to insert the point. Defaults to the end.
   */
  export function addDataPoint(label: string, values: readonly (number | null)[], index?: number) {
    chart?.addDataPoint(label, values, index);
  }

  /**
   * Remove a point from a line, bar or mixed chart.
   *
   * @param index The point to remove. Defaults to the last one.
   */
  export function removeDataPoint(index?: number) {
    chart?.removeDataPoint(index);
  }

  /**
   * Replace the values of one dataset of a line, bar or mixed chart.
   *
   * @param values One value per label.
   * @param index The dataset to replace. Defaults to the first one.
   */
  export function updateDataset(values: readonly (number | null)[], index?: number) {
    chart?.updateDataset(values, index);
  }

  /**
   * Replace the values of every dataset of a line, bar or mixed chart.
   *
   * @param datasets One list of values per dataset.
   */
  export function updateDatasets(datasets: readonly (readonly (number | null)[])[]) {
    chart?.updateDatasets(datasets);
  }

  /**
   * Read a point of a line, bar or mixed chart.
   *
   * @param index The point to read. Defaults to the selected one.
   *
   * @returns The point, or `undefined` before the chart is drawn and on other chart types.
   */
  export function getDataPoint(index?: number): DataPoint | undefined {
    return chart?.getDataPoint(index);
  }

  /**
   * Select a point on a chart with `isNavigable`, which fires `ondataselect`.
   *
   * @param index The point to select.
   */
  export function setCurrentDataPoint(index: number) {
    chart?.setCurrentDataPoint(index);
  }

  /** Download the chart as an SVG file. */
  export function exportChart() {
    chart?.export();
  }

  /**
   * The frappe-charts instance, for anything this component does not wrap.
   *
   * @returns The instance, or `undefined` before the chart is drawn. It is replaced whenever a prop
   *   other than `data` changes, so do not hold on to it.
   */
  export function getChart(): FrappeChart | undefined {
    return chart;
  }
</script>

<div
  class={className}
  {style}
  {@attach draw}
></div>
