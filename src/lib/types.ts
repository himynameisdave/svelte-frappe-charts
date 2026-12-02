/**
 * Hand-written types for frappe-charts v2, which ships no declarations of its own.
 * Option names and semantics follow the upstream source (`frappe-charts/src/js`).
 */

/** Frappe-charts treats most switches as truthy/falsy, and documents them as `0 | 1`. */
export type Flag = boolean | 0 | 1;

/** Every value the `type` prop accepts. `'axis-mixed'` is a line/bar chart with per-dataset `chartType`. */
export type ChartType = 'line' | 'bar' | 'axis-mixed' | 'pie' | 'donut' | 'percentage' | 'heatmap';

/** Chart kinds drawn on x/y axes. */
export type AxisChartType = 'line' | 'bar' | 'axis-mixed';

/** Chart kinds that sum each label into one slice. */
export type AggregationChartType = 'pie' | 'donut' | 'percentage';

/** A named color (`'blue'`, `'light-green'`…), a hex string, or any CSS color. */
export type ChartColor = string;

/** How a line dataset is drawn. Chart-level options apply to every line; a dataset can override them. */
export type LineOptions = {
  /** Radius of each dot in px. Default `4`. */
  dotSize?: number;
  /** Draw a dot on every point. Dots are hidden by default in v2. */
  showDots?: Flag;
  /** Draw a single dot on the last point of the line. */
  trailingDot?: Flag;
  /** Drop the outline frappe draws around each dot. */
  hideDotBorder?: Flag;
  /** Hide the line itself and keep only the dots. */
  hideLine?: Flag;
  /** Color the line with a vertical gradient of the dataset color. */
  heatline?: Flag;
  /** Fill the area under the line with a gradient. */
  regionFill?: Flag;
  /** Smooth the line with a spline. */
  spline?: Flag;
  /** Draw the line as steps. */
  stepped?: Flag;
  /** Draw the line dashed. */
  dashed?: Flag;
  /** Break the line where a value is `null`. */
  showGaps?: Flag;
  /** Bridge `null` values with a straight segment. */
  spanGaps?: Flag;
};

/** How bars are drawn. Also carries the switch for horizontal bar charts. */
export type BarOptions = {
  /** Draw a horizontal bar chart. Only read when `type` is `'bar'`. */
  horizontal?: Flag;
  /** Stack datasets on top of each other instead of side by side. */
  stacked?: Flag;
  /** Share of each column left empty, from `0` to `1`. Default `0.5`. */
  spaceRatio?: number;
  /** Corner radius in px. Default `3`; ignored for stacked vertical bars. */
  radius?: number;
  /** Gap between grouped bars in px. Default `2`. */
  gap?: number;
  /** Widest a single bar may get in px. Default `32`; `0` removes the cap. */
  maxWidth?: number;
  /** Width in px reserved for labels on a horizontal bar chart. Default `96`. */
  labelWidth?: number;
};

/** Options for the bar of a percentage chart. */
export type PercentageBarOptions = {
  /** Height of the bar in px. Default `16`. */
  height?: number;
};

/** Formats a number for display. */
export type NumberFormatter = (value: number) => string | number;

/** Axis configuration for line, bar and mixed charts. */
export type AxisOptions = {
  /** `'span'` draws grid lines across the chart, `'tick'` draws short ticks. Default `'span'`. */
  xAxisMode?: 'span' | 'tick' | 'none';
  /** Same as `xAxisMode`, for the y axis. Default `'span'`. */
  yAxisMode?: 'span' | 'tick';
  /** Treat x labels as a series and skip labels that would overlap. */
  xIsSeries?: Flag;
  /** Share of a column a series label may use before labels are skipped. Default `0.6`. */
  seriesLabelSpaceRatio?: number;
  /** `'time'` spaces points by the dates in `labels` instead of evenly. Line charts only. */
  xAxisType?: 'time';
  /** `0` starts a line chart at the left edge instead of half a column in. */
  xOffset?: 0;
  /** Rotate x labels by this many degrees, from `0` to `90`. */
  xAxisLabelRotation?: number;
  /** Force the y axis to include these bounds. */
  yAxisRange?: { min?: number; max?: number };
  /** Shorten large y axis numbers (`1200` becomes `1.2K`). */
  shortenYAxisNumbers?: Flag;
  /** Format y axis labels and `valuesOverPoints` labels. */
  numberFormatter?: NumberFormatter;
  /** Hide the x axis line and labels. */
  hideXAxis?: Flag;
  /** Hide the y axis line and labels. */
  hideYAxis?: Flag;
  /** Title drawn under the x axis. */
  xAxisTitle?: string;
  /** Title drawn beside the y axis. */
  yAxisTitle?: string;
};

/** The dataset a tooltip value belongs to, handed to `formatTooltipY` on axis charts. */
export type TooltipDataset = {
  /** Dataset name. */
  readonly name?: string;
  /** Position of the dataset in `data.datasets`. */
  readonly index: number;
  /** All values of the dataset. */
  readonly values: readonly (number | null)[];
};

/** Tooltip configuration. */
export type TooltipOptions = {
  /** Format the tooltip heading. Axis charts only. */
  formatTooltipX?: (label: string, index: number) => string | number;
  /** Format a value, including `null` for a gap. Horizontal bars omit the dataset. */
  formatTooltipY?: (value: number | null, dataset?: TooltipDataset) => string | number;
  /** Where the tooltip sits on line, bar and mixed charts. Default `'side'`. */
  placement?: 'side' | 'top';
};

/** Space around and inside the chart, in px. */
export type ChartMeasures = {
  /** Space outside the chart. */
  margins?: { top?: number; bottom?: number; left?: number; right?: number };
  /** Space between the chart edge and the plot. */
  paddings?: { top?: number; bottom?: number; left?: number; right?: number };
};

/** A horizontal line across the plot at a y value. */
export type YMarker = {
  /** Text drawn on the line. */
  label: string;
  /** The y value to mark. */
  value: number;
  /** Look of the marker. */
  options?: { labelPos?: 'left' | 'right'; stroke?: string; lineType?: 'dashed' | 'solid' };
};

/** A vertical line across the plot at one of the x labels. */
export type XMarker = {
  /** Text drawn above the line. */
  label: string;
  /** The entry of `data.labels` to mark. */
  value: string;
  /** Look of the marker. */
  options?: { stroke?: string; lineType?: 'dashed' | 'solid' };
};

/** A horizontal band between two y values. */
export type YRegion = {
  /** Text drawn on the band. */
  label: string;
  /** Lower y value. */
  start: number;
  /** Upper y value. */
  end: number;
  /** Look of the band. */
  options?: { labelPos?: 'left' | 'right'; stroke?: string; fill?: string };
};

/** A vertical band between two x labels. */
export type XRegion = {
  /** Text drawn above the band. */
  label?: string;
  /** The entry of `data.labels` the band starts at. */
  start: string;
  /** The entry of `data.labels` the band ends at. */
  end: string;
  /** Look of the band. */
  options?: { stroke?: string; fill?: string };
};

/** One series of a line, bar or mixed chart. */
export type AxisDataset = {
  /** Name shown in the legend and tooltip. */
  name?: string;
  /** One value per label. `null` leaves a gap in a line when `showGaps` or `spanGaps` is set. */
  values: (number | null)[];
  /** Draw this dataset as a bar or a line. Defaults to the chart `type`. */
  chartType?: 'bar' | 'line';
  /** Overrides of the chart-level `lineOptions` for this dataset. */
  lineOptions?: LineOptions;
  /** A color per bar, overriding the dataset color where set. */
  colors?: (ChartColor | null | undefined)[];
};

/** Data for line, bar and mixed charts. */
export type AxisChartData = {
  /** One label per point on the x axis. */
  labels: string[];
  /** The series to draw. */
  datasets: AxisDataset[];
  /** Horizontal marker lines. */
  yMarkers?: YMarker[];
  /** Vertical marker lines. */
  xMarkers?: XMarker[];
  /** Horizontal bands. */
  yRegions?: YRegion[];
  /** Vertical bands. */
  xRegions?: XRegion[];
};

/** One series of a pie, donut or percentage chart. Series are summed per label. */
export type AggregationDataset = {
  /** Name of the series. */
  name?: string;
  /** One value per label. */
  values: number[];
};

/** Data for pie, donut and percentage charts. */
export type AggregationChartData = {
  /** One label per slice. */
  labels: string[];
  /** The series to sum into slices. */
  datasets: AggregationDataset[];
};

/** Data for heatmaps. */
export type HeatmapData = {
  /** Count per day, keyed by a unix timestamp in seconds or a `YYYY-MM-DD` date. */
  dataPoints: Record<string, number>;
  /** First day shown. Defaults to one year before today. */
  start?: Date;
  /** Last day shown. Defaults to today. */
  end?: Date;
};

/** Any `data` value a chart accepts. */
export type ChartData = AxisChartData | AggregationChartData | HeatmapData;

/** A point on a line, bar or mixed chart, as reported by `ondataselect`, `onClick` and `getDataPoint`. */
export type DataPoint = {
  /** Position of the point on the x axis. */
  readonly index: number;
  /** The x label of the point. */
  readonly label: string;
  /** The value of each dataset at the point. */
  readonly values: readonly (number | null)[];
};

/** Frappe's raw point, which can be incomplete when an index has no point. */
export type FrappeDataPoint = {
  readonly index: number | undefined;
  readonly label: string | undefined;
  readonly values: readonly (number | null | undefined)[];
};

/** A slice of a pie or donut chart, as reported by `onClick`. */
export type SlicePoint = {
  /** Position of the slice. */
  readonly index: number;
  /** Label of the slice. */
  readonly label: string;
  /** Summed value of the slice. */
  readonly value: number;
};

/** Options every chart type shares. */
export type BaseChartOptions = {
  /** Title drawn above the chart. */
  title?: string;
  /** Height in px, or `'100%'` to fill the parent element. */
  height?: number | '100%';
  /** Colors for datasets (axis charts), slices (pie, donut, percentage) or the five heatmap levels. */
  colors?: ChartColor[];
  /** Animate updates. Default on. */
  animate?: Flag;
  /** Skip the grow-in animation when the chart first draws. */
  disableEntryAnimation?: Flag;
  /** Show the legend. Default on. */
  showLegend?: Flag;
  /** Shorten long legend labels. Default on. */
  truncateLegends?: Flag;
  /** Margins and paddings around the plot. */
  measures?: ChartMeasures;
};

/** Options for `type: 'line' | 'bar' | 'axis-mixed'`. */
export type AxisChartOptions = {
  /** Chart kind. Default `'line'`. */
  type?: AxisChartType;
  /** Labels, datasets, markers and regions. */
  data: AxisChartData;
  /** Axis configuration. */
  axisOptions?: AxisOptions;
  /** Bar configuration, including `horizontal`. */
  barOptions?: BarOptions;
  /** Line configuration. */
  lineOptions?: LineOptions;
  /** Tooltip configuration. */
  tooltipOptions?: TooltipOptions;
  /** Print each value above its point or bar. */
  valuesOverPoints?: Flag;
  /** Let the user select points by click or arrow keys. Selections fire `ondataselect`. */
  isNavigable?: Flag;
  /** Called with the nearest point when the plot is clicked. */
  onClick?: (point: DataPoint) => void;
} & BaseChartOptions;

type AggregationChartOptions = {
  /** Labels and datasets. */
  data: AggregationChartData;
  /** Most slices to draw. The rest are merged into one. Default `20`. */
  maxSlices?: number;
  /** Most entries to list in the legend. Default `20`. */
  maxLegendPoints?: number;
  /** Tooltip configuration. Only `formatTooltipY` applies. */
  tooltipOptions?: { formatTooltipY?: NumberFormatter };
} & BaseChartOptions;

/** Options for `type: 'pie'`. */
export type PieChartOptions = {
  /** Chart kind. */
  type: 'pie';
  /** Angle in degrees the first slice starts at. Default `0`. */
  startAngle?: number;
  /** Draw slices clockwise. Default off. */
  clockWise?: Flag;
  /** How far a hovered slice moves out, as a share of the radius. Default `0.1`. */
  hoverRadio?: number;
  /** Where the legend sits. Default `'bottom'`. */
  legendPosition?: 'bottom' | 'left' | 'right';
  /** Called with the slice that was clicked. */
  onClick?: (slice: SlicePoint) => void;
} & AggregationChartOptions;

/** Options for `type: 'donut'`. */
export type DonutChartOptions = {
  /** Chart kind. */
  type: 'donut';
  /** Angle in degrees the first slice starts at. Default `0`. */
  startAngle?: number;
  /** Draw slices clockwise. Default on. */
  clockWise?: Flag;
  /** Thickness of the ring in px. Defaults to 30% of the radius. */
  strokeWidth?: number;
  /** Text in the middle of the ring. `value` defaults to the total. */
  center?: { value?: string | number; label?: string };
  /** Where the legend sits. Default `'bottom'`. */
  legendPosition?: 'bottom' | 'left' | 'right';
  /** Called with the slice, or legend entry, that was clicked. */
  onClick?: (slice: SlicePoint) => void;
} & AggregationChartOptions;

/** Options for `type: 'percentage'`. */
export type PercentageChartOptions = {
  /** Chart kind. */
  type: 'percentage';
  /** Bar configuration. */
  barOptions?: PercentageBarOptions;
} & AggregationChartOptions;

/** Options for `type: 'heatmap'`. */
export type HeatmapOptions = {
  /** Chart kind. */
  type: 'heatmap';
  /** Counts per day and the date range. */
  data: HeatmapData;
  /** Text after the count in a tooltip, such as `'contributions'`. */
  countLabel?: string;
  /** The two labels at the ends of the legend. Default `['Less', 'More']`. */
  legendLabels?: [string, string];
  /** BCP 47 locale for month and weekday names. */
  locale?: string;
  /** First day of a week. Default `'Sunday'`. */
  startSubDomain?: 'Sunday' | 'Monday';
  /** Leave a gap between months. Default on. */
  discreteDomains?: Flag;
  /** Corner radius of each day square in px. Default `0`. */
  radius?: number;
} & BaseChartOptions;

type OtherChartOptions = PieChartOptions | DonutChartOptions | PercentageChartOptions | HeatmapOptions;

type KeysOfUnion<Union> = Union extends unknown ? keyof Union : never;

// `type` is optional on axis charts, so without this an object with no `type` would be checked
// against every member of the union at once and accept, say, a donut's `center` on a line chart.
type NotOnAxisCharts = Partial<
  Record<Exclude<KeysOfUnion<OtherChartOptions>, keyof AxisChartOptions>, never>
>;

/** Everything frappe-charts accepts as its options object, keyed on `type`. */
export type ChartOptions = (AxisChartOptions & NotOnAxisCharts) | OtherChartOptions;

/** Props only the Svelte component reads. They are not passed on to frappe-charts. */
export type ChartWrapperProps = {
  /** Called when a point is selected on a chart with `isNavigable`. */
  ondataselect?: (point: DataPoint) => void;
  /** Class names for the element the chart is drawn into. */
  class?: string;
  /** Inline styles for that element. Give it a height when the chart uses `height="100%"`. */
  style?: string;
};

/** Props of the `<Chart>` component: frappe-charts' options as flat props, keyed on `type`. */
export type ChartProps = ChartOptions & ChartWrapperProps;

/**
 * A read-only view of `T`, all the way down. Functions and dates are left as they are.
 * Used where the wrapper accepts data it only reads, so both mutable and `as const` values fit.
 */
export type DeepReadonly<T> = T extends ((...args: readonly never[]) => unknown) | Date
  ? T
  : T extends readonly (infer Item)[]
    ? readonly DeepReadonly<Item>[]
    : T extends object
      ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
      : T;

/**
 * The frappe-charts instance behind a `<Chart>`, as returned by `getChart()`.
 * Some methods are available only on certain chart types.
 */
export type FrappeChart = {
  /** Replace the data and animate to the new shape. */
  update: (data: DeepReadonly<ChartData>) => void;
  /** Insert a point. `values` holds one value per dataset. Axis charts only. */
  addDataPoint: (label: string, values: readonly (number | null)[], index?: number) => void;
  /** Remove the point at `index`, or the last one. Axis charts only. */
  removeDataPoint: (index?: number) => void;
  /** Replace the values of one dataset. Axis charts only. */
  updateDataset: (values: readonly (number | null)[], index?: number) => void;
  /** Replace the values of every dataset. Axis charts only. */
  updateDatasets?: (datasets: readonly (readonly (number | null)[])[]) => void;
  /** Read the point at `index`, or the selected one. Axis charts only. */
  getDataPoint: (index?: number) => FrappeDataPoint | undefined;
  /** Select the point at `index` on a navigable chart. */
  setCurrentDataPoint: (index: number) => void;
  /** Download the chart as an SVG file. */
  export: () => void;
  /** Remove the resize listeners the chart registered. */
  destroy: () => void;
};
