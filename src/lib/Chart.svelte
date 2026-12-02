<script lang="ts">
  import { Chart as FrappeChartConstructor } from 'frappe-charts';
  import { untrack } from 'svelte';

  import {
    getAxisLayout,
    isEqual,
    prepareData,
    toDataPoint,
    toFrappeOptions,
    usesAxisChart,
  } from './options.js';

  import type { ChartOptions, ChartProps, DataPoint, FrappeChart, FrappeDataPoint } from './types.js';

  let { ondataselect, class: className, style, data, ...options }: ChartProps = $props();

  let chart: FrappeChart | undefined;

  // Props can all be invalidated at once, for example by `<Chart {...config} />`. Handing back the
  // previous object when nothing really changed keeps that from rebuilding the chart.
  let previous: ChartOptions | undefined;
  let previousAxisLayout: ReturnType<typeof getAxisLayout>;
  const frappeOptions = $derived.by(() => {
    const next = toFrappeOptions({ ...options, data } as ChartProps);
    const layout = getAxisLayout(next);
    // Frappe redraws when the dataset count changes, but misses renames and new/removed y guides.
    const layoutChanged =
      previousAxisLayout
      && layout
      && (previousAxisLayout.hasMarkers !== layout.hasMarkers
        || previousAxisLayout.hasRegions !== layout.hasRegions
        || (previousAxisLayout.names.length === layout.names.length
          && !isEqual(previousAxisLayout.names, layout.names)));
    previousAxisLayout = layout;
    if (
      !layoutChanged
      && previous !== undefined
      && isEqual({ ...previous, data: undefined }, { ...next, data: undefined })
    ) {
      return previous;
    }
    previous = next;
    return next;
  });

  /**
   * Draws the chart into `node`. Runs again, destroying the previous chart, whenever a prop other
   * than `data` changes, or when Frappe cannot apply an axis layout change in place.
   */
  function draw(node: HTMLElement) {
    let drawn = untrack(() => prepareData($state.snapshot(data)));
    const config = frappeOptions;
    const instance = new FrappeChartConstructor(node, {
      ...config,
      data: drawn,
      isNavigable: false,
    } as ChartOptions);
    chart = instance;

    // Frappe's constructor would add anonymous document and parent listeners that destroy() leaves
    // behind. Keep its units and overlays, but give both listeners the attachment's lifetime.
    const navigable = usesAxisChart(config) && Boolean(config.isNavigable);
    if (navigable) {
      instance.config.isNavigable = true;
      instance.overlays = [];
      instance.updateNav();
    }
    const owner = node.ownerDocument;
    const view = owner.defaultView;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
        return;
      }
      const { top, right, bottom, left } = instance.container.getBoundingClientRect();
      if (view && top >= 0 && left >= 0 && right <= view.innerWidth && bottom <= view.innerHeight) {
        if (event.key === 'ArrowLeft') {
          instance.onLeftArrow();
        } else {
          instance.onRightArrow();
        }
      }
    };
    const onDataSelect = (event: Event) => {
      // Frappe copies the point straight onto the DOM event.
      const point = toDataPoint(event as Event & FrappeDataPoint);
      if (point) {
        if (navigable) {
          instance.updateOverlay();
        }
        ondataselect?.(point);
      }
    };
    if (navigable) {
      owner.addEventListener('keydown', onKeyDown);
    }
    node.addEventListener('data-select', onDataSelect);

    // `data` alone can change without a rebuild, so it gets its own effect and an animated update.
    $effect(() => {
      const next = prepareData($state.snapshot(data));
      if (!isEqual(next, drawn)) {
        drawn = next;
        instance.update(next);
      }
    });

    return () => {
      node.removeEventListener('data-select', onDataSelect);
      if (navigable) {
        owner.removeEventListener('keydown', onKeyDown);
        instance.config.isNavigable = false;
      }
      instance.destroy();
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
    chart?.updateDatasets?.(datasets);
  }

  /**
   * Read a point of a line, bar or mixed chart.
   *
   * @param index The point to read. Defaults to the selected one.
   *
   * @returns The point, or `undefined` when there is no point at the requested or selected index.
   */
  export function getDataPoint(index?: number): DataPoint | undefined {
    return toDataPoint(chart?.getDataPoint(index));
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
