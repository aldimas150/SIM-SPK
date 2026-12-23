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

  // A no-argument Chart.js resize measures screen pixels, which applies the
  // dashboard's CSS zoom twice. Use the unscaled content box instead.
  const charts = ['openChart', 'classChart', 'emptyChart']
    .map(id => Chart.getChart(id))
    .filter(Boolean);
  const fitCharts = () => {
    for (const chart of charts) {
      const box = chart.canvas.parentElement;
      const style = getComputedStyle(box);
      const width = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      if (width > 0 && height > 0) chart.resize(width, height);
    }
  };

  requestAnimationFrame(fitCharts);
  // Chart.js observes ordinary container changes (including the sidebar).
  let pixelRatio = window.devicePixelRatio;
  window.addEventListener('resize', () => {
    if (pixelRatio === window.devicePixelRatio) return;
    pixelRatio = window.devicePixelRatio;
    requestAnimationFrame(fitCharts);
  }, { passive: true });
})();
