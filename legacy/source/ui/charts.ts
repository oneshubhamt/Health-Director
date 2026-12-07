import type { ChartInstance, ChartType } from '../types.ts';

export function initChartDefaults(): void {
  const ChartCtor = window.Chart;
  if (ChartCtor) {
    ChartCtor.defaults.animation = { duration: 700, easing: 'easeOutQuart' };
  }
}

export function destroyCharts(arr: ChartInstance[]): void {
  arr.forEach((c) => c.destroy());
  arr.length = 0;
}

export function mk(
  arr: ChartInstance[],
  id: string,
  labels: string[],
  data: number[],
  col: string,
  type: ChartType,
  suf: string,
): void {
  const ChartCtor = window.Chart;
  if (!ChartCtor) return;
  const canvas = document.getElementById(id);
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cs = getComputedStyle(document.documentElement);
  const mut = cs.getPropertyValue('--mut').trim();
  const grid = cs.getPropertyValue('--grid').trim();
  const grad = ctx.createLinearGradient(0, 0, 0, 170);
  grad.addColorStop(0, `${col}88`);
  grad.addColorStop(1, `${col}00`);

  arr.push(
    new ChartCtor(ctx, {
      type,
      data: {
        labels,
        datasets: [
          {
            data,
            borderColor: col,
            backgroundColor: type === 'bar' ? `${col}cc` : grad,
            fill: true,
            tension: 0.35,
            borderWidth: 3,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: col,
            pointBorderColor: '#fff',
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            displayColors: false,
            callbacks: {
              label: (c) => `${c.parsed.y ?? ''}${suf}`,
            },
          },
        },
        scales: {
          x: {
            ticks: { color: mut, maxTicksLimit: 5, maxRotation: 0 },
            grid: { display: false },
            border: { display: false },
          },
          y: {
            beginAtZero: type === 'bar',
            ticks: { color: mut, maxTicksLimit: 5 },
            grid: { color: grid },
            border: { display: false },
          },
        },
      },
    }),
  );
}
