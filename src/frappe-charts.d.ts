// frappe-charts ships no types. This covers what the wrapper touches and is not published:
// the public types live in src/lib/types.ts.
declare module 'frappe-charts' {
  // oxlint-disable-next-line typescript/consistent-type-imports -- an ambient module declaration cannot use a relative import statement
  type ChartOptions = import('./lib/types.js').ChartOptions;
  // oxlint-disable-next-line typescript/consistent-type-imports -- same as above
  type FrappeChart = import('./lib/types.js').FrappeChart;

  /** Internals the wrapper has to reach into. Not part of the public `FrappeChart` type. */
  type Internals = {
    config: { isNavigable: boolean };
    container: HTMLElement;
    overlays: SVGElement[];
    updateNav: () => void;
    updateOverlay: () => void;
    onLeftArrow: () => void;
    onRightArrow: () => void;
  };

  export const Chart: new (parent: HTMLElement | string, options: ChartOptions) => FrappeChart & Internals;
}
