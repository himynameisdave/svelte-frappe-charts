// Mounts the precompiled browser bundle from `dist`, the file a consumer without a Svelte compiler
// step gets. Runs as part of `bun run test:package`, after `bun run build`.
import { flushSync, mount, unmount } from 'svelte';
import { describe, expect, it } from 'vitest';

import Chart from '../../dist/compiled/client.js';

describe('precompiled client bundle', () => {
  it('draws, updates and cleans up a chart', () => {
    const target = document.createElement('div');
    document.body.append(target);
    const props = $state({
      animate: false,
      data: { labels: ['a', 'b'], datasets: [{ values: [1, 2] }] },
    });

    const chart = mount(Chart, { target, props });
    flushSync();
    expect(target.querySelectorAll('svg.frappe-chart path.line-graph-path')).toHaveLength(1);

    props.data = { labels: ['a', 'b', 'c'], datasets: [{ values: [1, 2, 3] }] };
    flushSync();
    expect(chart.getDataPoint(2)).toStrictEqual({ index: 2, label: 'c', values: [3] });

    flushSync(() => {
      void unmount(chart);
    });
    expect(target.querySelector('svg')).toBeNull();
  });
});
