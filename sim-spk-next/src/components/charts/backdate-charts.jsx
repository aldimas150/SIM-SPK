'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, CalendarClock, Percent, Clock3 } from 'lucide-react';
import { buildBackdateChartData } from '../../lib/calculations/backdate-chart-data.js';
import styles from '../../app/backdate/backdate.module.css';

const GREEN = '#28cb90';
const YELLOW = '#ffbf38';
const RED = '#ff7175';
const TURQUOISE = '#18baca';
const LABELS = ['< 3 hari', '3–7 hari', '> 7 hari'];
const COLORS = [GREEN, YELLOW, RED];
const integer = (value) => new Intl.NumberFormat('id-ID').format(Number(value) || 0);
const percent = (value) => `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(value) || 0)}%`;
const decimal = (value) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(value) || 0);

let chartJsPromise;
function getChartLibrary() {
  if (!chartJsPromise) chartJsPromise = import('chart.js/auto').then((module) => module.default);
  return chartJsPromise;
}

function useChart(canvasRef, options, enabled = true) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled || !canvasRef.current) return undefined;
    let active = true;
    let chart;
    getChartLibrary().then((Chart) => {
      if (!active || !canvasRef.current) return;
      chart = new Chart(canvasRef.current, options);
    }).catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      chart?.destroy();
    };
  }, [canvasRef, options, enabled]);
  return failed;
}

// Chart.js checks the hit area before plugins run. Recheck in canvas coordinates
// so the tooltip and click both follow the pointer under dashboard zoom.
function syncPointer(chart, args) {
  const { event } = args;
  const pointer = event.native?.touches?.[0] ?? event.native?.changedTouches?.[0] ?? event.native;
  if (event.type === 'mouseout' || !Number.isFinite(pointer?.clientX) || !Number.isFinite(pointer?.clientY)) return;
  const bounds = chart.canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  event.x = (pointer.clientX - bounds.left) * chart.width / bounds.width;
  event.y = (pointer.clientY - bounds.top) * chart.height / bounds.height;
  args.inChartArea = chart.isPointInArea(event);
}

function CategoryChart({ categories, total }) {
  const ref = useRef(null);
  const options = useMemo(() => ({
    type: 'doughnut',
    data: {
      labels: categories.map(({ index }) => LABELS[index]),
      datasets: [{
        data: categories.map(({ count }) => count),
        backgroundColor: categories.map(({ index }) => COLORS[index]),
        borderWidth: 3,
        borderColor: '#fff',
        borderRadius: 5,
        hoverOffset: 7,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '60%',
      layout: { padding: 8 },
      animation: { duration: 250 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#202925',
          padding: 11,
          callbacks: {
            label: (context) => ` ${integer(context.parsed)} SPK (${percent(total ? context.parsed / total * 100 : 0)})`,
          },
        },
      },
    },
    plugins: [{
      id: 'backdate-center-count',
      beforeEvent: syncPointer,
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        const arc = chart.getDatasetMeta(0).data[0];
        if (!arc) return;
        const { x, y } = arc.getProps(['x', 'y'], true);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#173c2c';
        ctx.font = '700 24px Inter, Arial, sans-serif';
        ctx.fillText(integer(total), x, y - 7);
        ctx.fillStyle = '#000000';
        ctx.font = '500 11px Inter, Arial, sans-serif';
        ctx.fillText('SPK Backdate', x, y + 17);
        ctx.restore();
      },
    }],
  }), [categories, total]);
  const failed = useChart(ref, options, total > 0);
  if (!total) return <p className={styles.chartEmpty}>Belum ada SPK Backdate pada periode ini.</p>;
  if (failed) return <p className={styles.chartEmpty}>Grafik tidak dapat dimuat. Persentase kategori tersedia di bawah grafik.</p>;
  return <canvas ref={ref} role="img" aria-label={`Distribusi Backdate: ${categories.map(({ index, count }) => LABELS[index] + " " + count).join(", ")}`} />;
}

function sectionBarColor(percent) {
  if (percent >= 25) return RED;
  if (percent >= 14) return '#ffa340';
  if (percent >= 10) return TURQUOISE;
  return GREEN;
}

function HorizontalChart({ rows, mode, onSelect }) {
  const ref = useRef(null);
  const isPercent = mode === 'percent';
  const chartHeight = Math.max(200, rows.length * 43 + 32);
  const options = useMemo(() => {
    const values = rows.map(row => isPercent ? row.percent : row.backdate);
    const maxValue = Math.max(0, ...values) || 1;
    const barColor = ({ chart, dataIndex }) => {
      if (isPercent) return sectionBarColor(values[dataIndex]);
      const area = chart.chartArea;
      if (!area || !values[dataIndex]) return TURQUOISE;
      const end = area.left + area.width * values[dataIndex] / maxValue;
      const gradient = chart.ctx.createLinearGradient(area.left, 0, end, 0);
      gradient.addColorStop(0, TURQUOISE);
      gradient.addColorStop(1, GREEN);
      return gradient;
    };
    return {
      type: 'bar',
      data: {
        labels: rows.map((r) => r.label),
        datasets: [{
          label: isPercent ? 'Persentase Backdate' : 'Jumlah Backdate',
          data: values,
          backgroundColor: barColor,
          hoverBackgroundColor: barColor,
          borderSkipped: false,
          borderRadius: 12,
          maxBarThickness: 12,
          barPercentage: .72,
          categoryPercentage: .82,
        }],
      },
      options: {
        indexAxis: 'y',
        interaction: { mode: 'nearest', axis: 'y', intersect: false },
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 240 },
        layout: { padding: { right: 0, left: 2, top: 0, bottom: 2 } },
        scales: {
          x: {
            beginAtZero: true,
            max: maxValue,
            border: { display: false },
            grid: { display: false },
            display: false,
            ticks: {
              color: '#000000',
              font: { size: 11, family: 'Inter, Arial, sans-serif' },
              precision: isPercent ? undefined : 0,
              callback: (value) => isPercent ? `${value}%` : integer(value),
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: '#000000',
              autoSkip: false,
              font: { family: 'Inter, Arial, sans-serif', size: 11, weight: '500' },
              callback(value) {
                const label = String(this.getLabelForValue(value));
                return label.length > 23 ? `${label.slice(0, 22)}…` : label;
              },
            },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            animations: false,
            backgroundColor: '#202925',
            padding: 11,
            displayColors: false,
            callbacks: {
              title: (items) => rows[items[0]?.dataIndex]?.label || '',
              label: (item) => {
                const row = rows[item.dataIndex];
                return ` ${integer(row.backdate)} dari ${integer(row.total)} SPK (${percent(row.percent)})`;
              },
            },
          },
        },
      },
      plugins: [{
        id: `backdate-bar-tracks-${mode}`,
        beforeEvent: syncPointer,
        afterEvent(chart, { event, replay }) {
          if (replay || event.type !== 'click' || !onSelect) return;
          const y = event.y;
          const axis = chart.scales.y;
          if (y < axis.top || y > axis.bottom) return;
          const row = rows[axis.getValueForPixel(y)];
          if (row) onSelect(isPercent ? 'section' : 'user', isPercent ? row.name : row.code, row.label);
        },
        beforeLayout(chart) {
          const { ctx } = chart;
          ctx.save();
          ctx.font = '600 11px Inter, Arial, sans-serif';
          chart.options.layout.padding.right = Math.ceil(Math.max(0, ...rows.map((row) =>
            ctx.measureText(isPercent ? percent(row.percent) : integer(row.backdate)).width,
          ))) + 10;
          ctx.restore();
        },
        beforeDatasetsDraw(chart) {
          const x = chart.scales.x;
          const meta = chart.getDatasetMeta(0);
          if (!x || !meta?.data?.length) return;
          const ctx = chart.ctx;
          const start = x.getPixelForValue(0);
          const end = x.right;
          ctx.save();
          ctx.fillStyle = '#edf1ee';
          for (const bar of meta.data) {
            if (!Number.isFinite(bar.y)) continue;
            const height = Math.min(12, bar.height || 12);
            ctx.beginPath();
            ctx.roundRect(start, bar.y - height / 2, Math.max(0, end - start), height, height / 2);
            ctx.fill();
          }
          ctx.restore();
        },
      }, {
        id: `backdate-bar-values-${mode}`,
        afterDatasetsDraw(chart) {
          const meta = chart.getDatasetMeta(0);
          const { ctx } = chart;
          ctx.save();
          ctx.font = '600 11px Inter, Arial, sans-serif';
          ctx.fillStyle = '#000000';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          meta.data.forEach((bar, index) => {
            const row = rows[index];
            if (!row) return;
            const label = isPercent ? percent(row.percent) : integer(row.backdate);
            ctx.fillText(label, chart.width - 1, bar.y);
          });
          ctx.restore();
        },
      }],
    };
  }, [isPercent, mode, rows, onSelect]);
  const failed = useChart(ref, options, rows.length > 0);
  if (!rows.length) return <p className={styles.chartEmpty}>Belum ada SPK Backdate untuk ditampilkan.</p>;
  if (failed) return <p className={styles.chartEmpty}>Grafik tidak dapat dimuat. Silakan lihat tabel rekap di bawah.</p>;
  return (
    <div className={styles.horizontalChartScroll}>
      <div className={styles.horizontalChartCanvas} style={{ height: chartHeight }}>
        <canvas ref={ref} role="img" aria-label={isPercent ? 'Grafik persentase SPK Backdate per Bagian' : 'Grafik jumlah SPK Backdate per Admin'} />
      </div>
    </div>
  );
}

function Stat({ label, value, unit, icon: Icon }) {
  return (
    <article className={styles.stat}>
      <span className={styles.statIcon}><Icon size={20} aria-hidden="true" /></span>
      <span className={styles.statLabel}>{label}</span>
      <strong className={styles.statValue}>{value}{unit && <span className={styles.statUnit}>{unit}</span>}</strong>
    </article>
  );
}

export default function BackdateCharts({ data, onSelect }) {
  const model = useMemo(() => buildBackdateChartData(data), [data]);
  return (
    <>
      <section className={styles.summarySection} aria-label="Ringkasan statistik Backdate">
        <div className={styles.statsGrid}>
          <Stat icon={ClipboardList} label="Total SPK" value={integer(model.total)} />
          <Stat icon={CalendarClock} label="SPK Backdate" value={integer(model.backdate)} />
          <Stat icon={Percent} label="Persentase Backdate" value={percent(model.percent).slice(0, -1)} unit="%" />
          <Stat icon={Clock3} label="Rata-rata Selisih" value={decimal(model.averageDays)} unit=" hari" />
        </div>
      </section>

      <section className={styles.chartsSection} aria-label="Visualisasi SPK Backdate">
        <div className={styles.chartGrid}>
          <article className={`${styles.chartCard} ${styles.distributionCard}`}>
            <div className={styles.chartHeader}><h3>Distribusi Lama Backdate</h3><p>Jumlah SPK berdasarkan selisih tanggal.</p></div>
            <div className={styles.distributionBody}>
              <div className={styles.doughnutWrap}><CategoryChart categories={model.categories} total={model.backdate} /></div>
              <div className={styles.distributionFooter}>
                <div className={styles.chartLegend}>
                  {model.categories.map(({ index: i, count }) => (
                    <div className={styles.legendItem} key={i}>
                      <span className={styles.legendDot} style={{ backgroundColor: COLORS[i] }} aria-hidden="true" />
                      <span className={styles.legendLabel}>{LABELS[i]}</span>
                      <small>{percent(model.backdate ? count / model.backdate * 100 : 0)}</small>
                      <strong>{integer(count)} SPK</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>

          <article className={`${styles.chartCard} ${styles.adminChart}`}>
            <div className={styles.chartHeader}><h3>SPK Backdate per Admin</h3><p>{model.adminCount > 10 ? '10 admin dengan jumlah Backdate terbanyak.' : 'Jumlah SPK Backdate masing-masing admin.'}</p></div>
            <HorizontalChart rows={model.admins} mode="count" onSelect={onSelect} />
          </article>

          <article className={`${styles.chartCard} ${styles.sectionChart}`}>
            <div className={styles.chartHeader}><h3>Persentase SPK Backdate per Bagian</h3><p>{model.sectionCount > 10 ? '10 bagian dengan persentase SPK Backdate tertinggi.' : 'Persentase Backdate dari total SPK per bagian.'}</p></div>
            <HorizontalChart rows={model.sections} mode="percent" onSelect={onSelect} />
          </article>
        </div>
      </section>
    </>
  );
}
