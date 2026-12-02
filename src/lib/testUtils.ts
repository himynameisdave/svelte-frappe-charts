import { render } from 'vitest-browser-svelte';

import Chart from './Chart.svelte';

import type { AggregationChartData, AxisChartData, ChartProps, DeepReadonly, HeatmapData } from './types.js';

/** Two datasets over four labels. */
export const AXIS_DATA: AxisChartData = {
  labels: ['Mon', 'Tue', 'Wed', 'Thu'],
  datasets: [
    { name: 'Visits', values: [10, 20, 30, 40] },
    { name: 'Signups', values: [4, 3, 2, 1] },
  ],
};

/** One dataset over three labels. */
export const SINGLE_DATA: AxisChartData = {
  labels: ['Mon', 'Tue', 'Wed'],
  datasets: [{ name: 'Visits', values: [10, 20, 30] }],
};

/** Three slices. */
export const SLICE_DATA: AggregationChartData = {
  labels: ['Apples', 'Pears', 'Plums'],
  datasets: [{ values: [10, 20, 30] }],
};

/** The 31 days of January 2026, two of them with a count. */
export const HEATMAP_DATA: HeatmapData = {
  dataPoints: { '2026-01-05': 3, '2026-01-20': 9 },
  start: new Date(2026, 0, 1),
  end: new Date(2026, 0, 31),
};

/**
 * Renders a `<Chart>` with animations off, so the SVG is final as soon as this resolves.
 *
 * @param props Props for the chart. Pass `animate` to turn animations back on.
 *
 * @returns The vitest-browser-svelte render result.
 */
export async function draw(props: DeepReadonly<ChartProps>) {
  // The spread widens the union, so say which member it still is.
  return render(Chart, { animate: false, ...props } as ChartProps);
}

/**
 * Counts the elements inside `root` that match `selector`.
 *
 * @param root The element to search in.
 * @param selector A CSS selector.
 *
 * @returns How many elements match.
 */
export function count(root: Element, selector: string): number {
  return root.querySelectorAll(selector).length;
}

/**
 * Reads the text of every element inside `root` that matches `selector`.
 *
 * @param root The element to search in.
 * @param selector A CSS selector.
 *
 * @returns The text contents, in document order.
 */
export function texts(root: Element, selector: string): string[] {
  return [...root.querySelectorAll(selector)].map((element) => element.textContent);
}

/**
 * Dispatches a bubbling click at the middle of `target`, the way frappe-charts reads pointer positions.
 *
 * @param target The element to click.
 */
export function clickCenter(target: Element): void {
  const rect = target.getBoundingClientRect();
  target.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    }),
  );
}

/**
 * Waits for frappe-charts' timers, which nothing in its API reports on.
 *
 * @param ms How long to wait.
 */
export async function settle(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Frappe draws from zero 700ms after construction and tidies up 400ms after every animation. */
export const ENTRY_ANIMATION_MS = 1300;

/**
 * Collects uncaught errors while a test runs.
 *
 * @returns The errors seen so far, and `stop` to stop listening.
 */
export function watchErrors(): { errors: unknown[]; stop: () => void } {
  const errors: unknown[] = [];
  const onError = (event: ErrorEvent) => {
    errors.push(event.error);
  };
  globalThis.addEventListener('error', onError);
  return {
    errors,
    stop: () => {
      globalThis.removeEventListener('error', onError);
    },
  };
}

function attributesContaining(element: Element, needle: string): string[] {
  const own = [...element.attributes]
    .filter((attribute) => attribute.value.includes(needle))
    .map((attribute) => `${element.tagName}@${attribute.name}`);
  return [...own, ...[...element.children].flatMap((child) => attributesContaining(child, needle))];
}

/**
 * Records every attribute under `root` whose value contains `needle` at any point, even briefly.
 *
 * @param root The element to watch, with everything inside it.
 * @param needle The text to look for in attribute values.
 *
 * @returns The `TAG@attribute` pairs seen so far, and `stop` to stop watching.
 */
export function watchAttributes(root: Element, needle: string): { seen: string[]; stop: () => void } {
  const seen: string[] = [];
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const changed = record.type === 'attributes' ? [record.target] : [...record.addedNodes];
      for (const node of changed) {
        if (node instanceof Element) {
          seen.push(...attributesContaining(node, needle));
        }
      }
    }
  });
  observer.observe(root, { subtree: true, childList: true, attributes: true });
  return {
    seen,
    stop: () => {
      observer.disconnect();
    },
  };
}
