import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Chart from './Chart.svelte';

describe('server rendering', () => {
  it('runs without a DOM', () => {
    expect(globalThis.document).toBeUndefined();
    expect(globalThis.window).toBeUndefined();
  });

  it('renders an empty wrapper element and leaves the drawing to the browser', () => {
    const { body } = render(Chart, {
      props: {
        data: { labels: ['a', 'b'], datasets: [{ values: [1, 2] }] },
        class: 'sales',
        style: 'height: 300px',
      },
    });

    expect(body).toContain('<div class="sales" style="height: 300px"></div>');
    expect(body).not.toContain('<svg');
  });
});
