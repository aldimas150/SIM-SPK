'use client';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import GlobalLoading from "./GlobalLoading.jsx";
import { pageForUrl, minimumPageMs } from "./page-loading.js";

const navigationKey = "sim-spk-navigation-loading";

export function beginPageTransition(url, startLoading, { replace = false, startedAt = Date.now() } = {}) {
  const destination = new URL(url, location.href);
  try {
    sessionStorage.setItem(navigationKey, JSON.stringify({ page: pageForUrl(destination), startedAt }));
  } catch {}
  const stop = startLoading();
  const restore = (event) => {
    if (!event.persisted) return;
    window.removeEventListener("pageshow", restore);
    stop();
  };
  window.addEventListener("pageshow", restore);
  if (replace) location.replace(url);
  else location.assign(url);
}

const LoadingContext = createContext(null);

export function LoadingProvider({ children, page }) {
  const tasks = useRef(new Map());
  const sequence = useRef(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [visible, setVisible] = useState(Boolean(page));

  const startLoading = useCallback((options = {}) => {
    const id = ++sequence.current;
    const startedAt = options.startedAt ?? Date.now();
    const minimumDurationMs = Math.max(
      0,
      Number(options.minimumDurationMs) || 0,
    );
    const task = { endTimer: null };
    tasks.current.set(id, task);
    setPendingCount(tasks.current.size);
    setVisible(true);
    let endRequested = false;
    const finish = () => {
      tasks.current.delete(id);
      setPendingCount(tasks.current.size);
      if (!tasks.current.size) {
        setVisible(false);
      }
    };
    return () => {
      if (endRequested) return;
      endRequested = true;
      const remaining = minimumDurationMs - (Date.now() - startedAt);
      if (remaining > 0) task.endTimer = window.setTimeout(finish, remaining);
      else finish();
    };
  }, []);

  // Legacy chart scripts share the same overlay and task lifetime as page navigation.
  useEffect(() => {
    const handleRequest = event => {
      event.detail.stop = startLoading({ minimumDurationMs: minimumPageMs });
    };
    window.addEventListener("spk:loading-start", handleRequest);
    return () => window.removeEventListener("spk:loading-start", handleRequest);
  }, [startLoading]);

  const startTime = useRef(null);
  useLayoutEffect(() => {
    if (!page) return;
    if (startTime.current === null) {
      const now = Date.now();
      startTime.current = now;
      try {
        const saved = sessionStorage.getItem(navigationKey);
        sessionStorage.removeItem(navigationKey);
        const previous = JSON.parse(saved);
        if (previous?.page === page && previous.startedAt <= now && now - previous.startedAt < 60000) {
          startTime.current = previous.startedAt;
        }
      } catch {}
    }
    const stop = startLoading({
      startedAt: startTime.current, minimumDurationMs: minimumPageMs,
    });
    const frame = requestAnimationFrame(stop);
    function navigate(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href]");
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search && url.hash)) return;
      const target = pageForUrl(url);
      if (!target) return;
      event.preventDefault();
      beginPageTransition(url.href, startLoading);
    }
    document.addEventListener("click", navigate);
    return () => {
      cancelAnimationFrame(frame);
      stop();
      document.removeEventListener("click", navigate);
    };
  }, [page, startLoading]);

  useEffect(
    () => () => {
      tasks.current.forEach((task) => {
        if (task.endTimer !== null) window.clearTimeout(task.endTimer);
      });
      tasks.current.clear();
    },
    [],
  );

  const value = useMemo(
    () => ({ startLoading, pendingCount }),
    [startLoading, pendingCount],
  );
  return (
    <LoadingContext.Provider value={value}>
      {children}
      {visible && <GlobalLoading />}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (!context)
    throw new Error("useLoading harus digunakan di dalam LoadingProvider");
  return context;
}
