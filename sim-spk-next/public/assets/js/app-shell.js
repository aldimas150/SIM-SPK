(() => {
  const header = document.querySelector('body.app-shell .app-header');
  if (header && !header.querySelector('.app-menu-toggle')) {
    const menuToggle = document.createElement('button');
    menuToggle.className = 'app-menu-toggle';
    menuToggle.type = 'button';
    menuToggle.setAttribute('aria-label', 'Buka navigasi');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-controls', 'mainNavigation');
    menuToggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    header.insertBefore(menuToggle, header.firstChild);
  }
  const sidebarToggles = [...document.querySelectorAll('.sidebar-toggle, .app-menu-toggle')];
  const shell = document.body;
  const mobileQuery = window.matchMedia('(max-width: 767px), (max-width: 900px) and (orientation: landscape) and (max-height: 500px)');

  if (!sidebarToggles.length) return;

  const storageKey = 'monitoring-spk-sidebar-expanded';
  let savedState = null;
  try {
    savedState = window.localStorage.getItem(storageKey);
  } catch {
    // The sidebar remains usable when browser storage is unavailable.
  }
  if (savedState === 'true' && !mobileQuery.matches) {
    shell.classList.add('sidebar-expanded');
  }
  const syncToggles = expanded => sidebarToggles.forEach(toggle => {
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Tutup navigasi' : 'Buka navigasi');
  });
  syncToggles(shell.classList.contains('sidebar-expanded'));

  sidebarToggles.forEach(sidebarToggle => sidebarToggle.addEventListener('click', () => {
    const expanded = shell.classList.toggle('sidebar-expanded');
    syncToggles(expanded);
    try {
      window.localStorage.setItem(storageKey, String(expanded));
    } catch {
      // The expanded state still applies for this page view.
    }
  }));

  document.addEventListener('click', event => {
    const isMobile = mobileQuery.matches;
    if (!isMobile || !shell.classList.contains('sidebar-expanded')) return;
    if (event.target.closest('.sidebar, .app-menu-toggle')) return;
    shell.classList.remove('sidebar-expanded');
    syncToggles(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !shell.classList.contains('sidebar-expanded')) return;
    shell.classList.remove('sidebar-expanded');
    syncToggles(false);
    document.querySelector('.app-menu-toggle')?.focus();
  });
  mobileQuery.addEventListener?.('change', () => {
    shell.classList.remove('sidebar-expanded');
    syncToggles(false);
  });
})();

(() => {
  if (!document.querySelector('.sidebar')) return;

  const tooltip = document.createElement('div');
  tooltip.className = 'sidebar-tooltip';
  tooltip.id = 'sidebarHelpTooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.setAttribute('aria-hidden', 'true');
  tooltip.hidden = true;
  const title = document.createElement('strong');
  title.className = 'sidebar-tooltip-title';
  const description = document.createElement('span');
  description.className = 'sidebar-tooltip-description';
  tooltip.append(title, description);
  document.body.append(tooltip);

  let activeTarget = null;
  let hoveredTarget = null;
  let focusedTarget = null;
  const positionTooltip = () => {
    if (!activeTarget || tooltip.hidden) return;
    const anchor = activeTarget.getBoundingClientRect();
    const gap = 10;
    const left = Math.min(anchor.right + gap, Math.max(8, window.innerWidth - 96));
    const availableWidth = Math.max(80, window.innerWidth - left - 8);
    tooltip.style.minWidth = `${Math.min(190, availableWidth)}px`;
    tooltip.style.maxWidth = `${availableWidth}px`;
    const box = tooltip.getBoundingClientRect();
    const centerY = anchor.top + anchor.height / 2;
    const minY = box.height / 2 + 8;
    const maxY = window.innerHeight - box.height / 2 - 8;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${Math.max(minY, Math.min(centerY, maxY))}px`;
    tooltip.dataset.placement = 'right';
  };
  const hideTooltip = target => {
    if (target && activeTarget !== target) return;
    if (activeTarget?.dataset.tooltipPreviousDescription) {
      activeTarget.setAttribute('aria-describedby', activeTarget.dataset.tooltipPreviousDescription);
      delete activeTarget.dataset.tooltipPreviousDescription;
    } else activeTarget?.removeAttribute('aria-describedby');
    activeTarget = null;
    tooltip.hidden = true;
    tooltip.setAttribute('aria-hidden', 'true');
  };
  const showTooltip = target => {
    if (activeTarget === target) {
      positionTooltip();
      return;
    }
    if (activeTarget && activeTarget !== target) hideTooltip(activeTarget);
    activeTarget = target;
    title.textContent = target.dataset.tooltipTitle;
    description.textContent = target.dataset.tooltipDescription;
    if (!target.dataset.tooltipPreviousDescription) {
      target.dataset.tooltipPreviousDescription = target.getAttribute('aria-describedby') || '';
    }
    target.setAttribute('aria-describedby', tooltip.id);
    tooltip.hidden = false;
    tooltip.setAttribute('aria-hidden', 'false');
    positionTooltip();
  };

  const tooltipTarget = element => element instanceof Element
    ? element.closest('.sidebar [data-tooltip-title][data-tooltip-description]')
    : null;
  const relatedInside = (target, relatedTarget) => relatedTarget instanceof Node && target.contains(relatedTarget);
  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const target = tooltipTarget(event.target);
    if (!target || target === hoveredTarget || relatedInside(target, event.relatedTarget)) return;
    hoveredTarget = target;
    showTooltip(target);
  });
  document.addEventListener('pointerout', event => {
    const target = tooltipTarget(event.target);
    if (!target || target !== hoveredTarget || relatedInside(target, event.relatedTarget)) return;
    hoveredTarget = null;
    if (focusedTarget !== target) hideTooltip(target);
  });
  document.addEventListener('focusin', event => {
    const target = tooltipTarget(event.target);
    if (!target) return;
    focusedTarget = target;
    showTooltip(target);
  });
  document.addEventListener('focusout', event => {
    const target = tooltipTarget(event.target);
    if (!target || target !== focusedTarget || relatedInside(target, event.relatedTarget)) return;
    focusedTarget = null;
    if (hoveredTarget !== target) hideTooltip(target);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !activeTarget) return;
    hoveredTarget = null;
    focusedTarget = null;
    hideTooltip(activeTarget);
  });
  window.addEventListener('resize', positionTooltip);
  window.addEventListener('scroll', positionTooltip, true);
})();

(() => {
  const matrix = document.querySelector('#activityMatrix');
  if (!matrix) return;

  const targetSelector = '.day-head[data-matrix-tooltip], .day-cell-btn[data-matrix-tooltip]';
  const tooltip = document.createElement('div');
  tooltip.className = 'matrix-date-tooltip';
  tooltip.id = 'matrixDateTooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.setAttribute('aria-hidden', 'true');
  tooltip.hidden = true;
  document.body.append(tooltip);

  let activeTarget = null;
  let hoveredTarget = null;
  let focusedTarget = null;
  const tooltipTarget = event => {
    if (!(event.target instanceof Element)) return null;
    const target = event.target.closest(targetSelector);
    return target && matrix.contains(target) ? target : null;
  };
  const positionTooltip = () => {
    if (!activeTarget || tooltip.hidden) return;
    const anchor = activeTarget.getBoundingClientRect();
    const gap = 8;
    const margin = 8;
    const box = tooltip.getBoundingClientRect();
    const left = Math.max(margin, Math.min(
      anchor.left + anchor.width / 2 - box.width / 2,
      window.innerWidth - box.width - margin,
    ));
    let top = anchor.top - box.height - gap;
    if (top < margin) top = anchor.bottom + gap;
    if (top + box.height > window.innerHeight - margin) {
      top = Math.max(margin, anchor.top - box.height - gap);
    }
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  };
  const hideTooltip = target => {
    if (target && activeTarget !== target) return;
    const previousDescription = activeTarget?.dataset.matrixTooltipPreviousDescription;
    if (activeTarget) {
      if (previousDescription) activeTarget.setAttribute('aria-describedby', previousDescription);
      else activeTarget.removeAttribute('aria-describedby');
      delete activeTarget.dataset.matrixTooltipPreviousDescription;
    }
    activeTarget = null;
    tooltip.hidden = true;
    tooltip.setAttribute('aria-hidden', 'true');
  };
  const showTooltip = target => {
    if (activeTarget && activeTarget !== target) hideTooltip(activeTarget);
    activeTarget = target;
    tooltip.textContent = target.dataset.matrixTooltip;
    target.dataset.matrixTooltipPreviousDescription = target.getAttribute('aria-describedby') || '';
    target.setAttribute('aria-describedby', tooltip.id);
    tooltip.hidden = false;
    tooltip.setAttribute('aria-hidden', 'false');
    positionTooltip();
  };
  const relatedInside = (target, relatedTarget) => relatedTarget instanceof Node && target.contains(relatedTarget);

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const target = tooltipTarget(event);
    if (!target || target === hoveredTarget || relatedInside(target, event.relatedTarget)) return;
    hoveredTarget = target;
    showTooltip(target);
  });
  document.addEventListener('pointerout', event => {
    const target = tooltipTarget(event);
    if (!target || target !== hoveredTarget || relatedInside(target, event.relatedTarget)) return;
    hoveredTarget = null;
    if (focusedTarget !== target) hideTooltip(target);
  });
  document.addEventListener('focusin', event => {
    const target = tooltipTarget(event);
    if (!target) return;
    focusedTarget = target;
    showTooltip(target);
  });
  document.addEventListener('focusout', event => {
    const target = tooltipTarget(event);
    if (!target || target !== focusedTarget || relatedInside(target, event.relatedTarget)) return;
    focusedTarget = null;
    if (hoveredTarget !== target) hideTooltip(target);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !activeTarget) return;
    hoveredTarget = null;
    focusedTarget = null;
    hideTooltip(activeTarget);
  });
  window.addEventListener('resize', positionTooltip);
  window.addEventListener('scroll', positionTooltip, true);
})();

(() => {
  if (!window.Chart || !document.querySelector('.chart-scroll')) return;

  const mobile = window.matchMedia('(max-width: 767px), (max-width: 900px) and (orientation: landscape) and (max-height: 500px)');
  const chartIds = ['openChart', 'classChart'];
  const labelPlugin = {
    id: 'responsivePercentLabels',
    afterDatasetsDraw(chart) {
      if (!mobile.matches || !chartIds.includes(chart.canvas.id)) return;
      const { ctx } = chart;
      ctx.save();
      ctx.font = '600 11px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const isCloseChart = chart.canvas.id === 'classChart';
      const closeChartArea = isCloseChart ? chart.chartArea : null;
      chart.data.datasets.forEach((dataset, datasetIndex) => {
        chart.getDatasetMeta(datasetIndex).data.forEach((bar, index) => {
          const value = Number(dataset.data[index] || 0);
          if (!Number.isFinite(value) || value <= 0) return;
          const { x, y, base, width } = bar.getProps(['x', 'y', 'base', 'width'], true);
          const segmentHeight = Math.abs(base - y);
          const label = `${value.toFixed(1).replace('.', ',')}%`;
          if (isCloseChart) {
            if (!closeChartArea) return;
            const segmentTop = Math.min(y, base);
            const segmentBottom = Math.max(y, base);
            const centerY = (y + base) / 2;
            const color = datasetIndex === 1 ? '#000000' : '#fff';
            ctx.font = '600 11px Inter, Arial, sans-serif';
            const oneLineHeight = 19;
            const oneLineTop = centerY - oneLineHeight / 2;
            const oneLineBottom = centerY + oneLineHeight / 2;
            const oneLineWidth = ctx.measureText(label).width;
            const oneLineFits = segmentHeight >= oneLineHeight
              && oneLineWidth <= width
              && x - oneLineWidth / 2 >= closeChartArea.left
              && x + oneLineWidth / 2 <= closeChartArea.right
              && oneLineTop >= segmentTop
              && oneLineBottom <= segmentBottom
              && oneLineTop >= closeChartArea.top
              && oneLineBottom <= closeChartArea.bottom;
            ctx.fillStyle = color;
            if (oneLineFits) {
              ctx.fillText(label, x, centerY);
              return;
            }
            const compactFontSize = 9;
            const lineHeight = compactFontSize + 2;
            const totalHeight = lineHeight * 2;
            const numberLabel = label.slice(0, -1);
            ctx.font = `600 ${compactFontSize}px Inter, Arial, sans-serif`;
            const compactWidth = Math.max(ctx.measureText(numberLabel).width, ctx.measureText('%').width);
            const compactFits = segmentHeight >= totalHeight
              && compactWidth <= width
              && x - compactWidth / 2 >= closeChartArea.left
              && x + compactWidth / 2 <= closeChartArea.right
              && centerY - totalHeight / 2 >= segmentTop
              && centerY + totalHeight / 2 <= segmentBottom
              && centerY - totalHeight / 2 >= closeChartArea.top
              && centerY + totalHeight / 2 <= closeChartArea.bottom;
            if (!compactFits) return;
            ctx.fillText(numberLabel, x, centerY - lineHeight / 2);
            ctx.fillText('%', x, centerY + lineHeight / 2);
            return;
          }
          const labelWidth = ctx.measureText(label).width;
          if (segmentHeight < 19 || width < labelWidth + 8) return;
          ctx.fillStyle = chart.canvas.id === 'openChart' || datasetIndex !== 1 ? '#fff' : '#000000';
          ctx.fillText(label, x, (y + base) / 2);
        });
      });
      ctx.restore();
    },
  };
  Chart.register(labelPlugin);

  const charts = chartIds.map(id => {
    const canvas = document.getElementById(id);
    const chart = canvas && Chart.getChart(canvas);
    if (!chart) return null;
    chart.$responsiveLayout = {
      box: canvas.closest('.chart-box'),
      scroll: canvas.closest('.chart-scroll'),
      originalTicks: { ...chart.options.scales.x.ticks },
      originalInteraction: chart.options.interaction,
      originalEvents: chart.options.events,
      labelPluginId: id === 'openChart' ? 'openPercentLabels' : 'percentLabels',
    };
    return chart;
  }).filter(Boolean);

  let frame = 0;
  const fitCharts = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      charts.forEach(chart => {
        const layout = chart.$responsiveLayout;
        const labels = chart.data.labels || [];
        const isMobile = mobile.matches;
        if (isMobile && layout.box && layout.scroll) {
          const longestLabel = Math.max(1, ...labels.map(label => String(label).length));
          const slotWidth = Math.min(120, Math.max(62, longestLabel * 4.4));
          layout.box.style.width = `${Math.max(layout.scroll.clientWidth, 112 + labels.length * slotWidth)}px`;
          chart.options.scales.x.ticks = {
            ...layout.originalTicks,
            autoSkip: false,
            minRotation: 45,
            maxRotation: 45,
            callback(value) { return this.getLabelForValue(value); },
          };
          chart.options.interaction = { mode: 'nearest', intersect: true };
          chart.options.events = ['mousemove', 'mouseout', 'click', 'touchstart', 'touchmove'];
          chart.options.plugins[layout.labelPluginId] = false;
          chart.options.plugins.tooltip = {
            ...chart.options.plugins.tooltip,
            enabled: false,
            intersect: true,
          };
        } else {
          if (layout.box) layout.box.style.width = '';
          chart.options.scales.x.ticks = layout.originalTicks;
          chart.options.interaction = layout.originalInteraction;
          chart.options.events = layout.originalEvents;
          chart.options.plugins[layout.labelPluginId] = true;
        }
        chart.resize();
        chart.update('none');
      });
    });
  };

  fitCharts();
  window.addEventListener('resize', fitCharts, { passive: true });
  mobile.addEventListener?.('change', fitCharts);
})();
