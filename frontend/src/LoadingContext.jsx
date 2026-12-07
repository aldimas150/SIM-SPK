import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import GlobalLoading from "./GlobalLoading.jsx";

const LoadingContext = createContext(null);

export function LoadingProvider({ children }) {
  const tasks = useRef(new Map());
  const sequence = useRef(0);
  const showTimer = useRef(null);
  const visibleRef = useRef(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  visibleRef.current = visible;
  const [message, setMessage] = useState({
    title: "Memuat Sistem",
    description: "Membuka Sistem Monitoring SPK...",
  });

  const startLoading = useCallback((nextMessage = {}, options = {}) => {
    const id = ++sequence.current;
    const startedAt = options.startedAt ?? Date.now();
    const minimumDurationMs = Math.max(
      0,
      Number(options.minimumDurationMs) || 0,
    );
    const task = {
      title: nextMessage.title || "Memuat Data",
      description:
        nextMessage.description || "Mengambil data Monitoring SPK...",
      priority: Number(options.priority) || 0,
      endTimer: null,
    };
    tasks.current.set(id, task);
    setPendingCount(tasks.current.size);
    const currentMessage = [...tasks.current.values()].reduce(
      (current, candidate) =>
        !current || candidate.priority >= current.priority
          ? candidate
          : current,
      null,
    );
    setMessage(currentMessage);
    if (options.immediate) {
      if (showTimer.current !== null) {
        window.clearTimeout(showTimer.current);
        showTimer.current = null;
      }
      visibleRef.current = true;
      setMounted(true);
      setVisible(true);
    } else if (showTimer.current === null && !visibleRef.current) {
      // Delay only the visual appearance to avoid flashing on quick requests.
      showTimer.current = window.setTimeout(() => {
        showTimer.current = null;
        if (tasks.current.size) {
          setMounted(true);
          requestAnimationFrame(() => {
            if (tasks.current.size) setVisible(true);
          });
        }
      }, 90);
    }
    let endRequested = false;
    const finish = () => {
      tasks.current.delete(id);
      setPendingCount(tasks.current.size);
      const latest = [...tasks.current.values()].reduce(
        (current, candidate) =>
          !current || candidate.priority >= current.priority
            ? candidate
            : current,
        null,
      );
      if (latest) setMessage(latest);
      if (!tasks.current.size) {
        if (showTimer.current !== null) {
          window.clearTimeout(showTimer.current);
          showTimer.current = null;
        }
        visibleRef.current = false;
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

  const withLoading = useCallback(
    async (nextMessage, operation, options) => {
      const stop = startLoading(nextMessage, options);
      try {
        return await operation();
      } finally {
        stop();
      }
    },
    [startLoading],
  );

  const finishFade = useCallback(
    (event) => {
      if (event.propertyName === "opacity" && !visible && pendingCount === 0)
        setMounted(false);
    },
    [pendingCount, visible],
  );

  useEffect(
    () => () => {
      if (showTimer.current !== null) window.clearTimeout(showTimer.current);
      tasks.current.forEach((task) => {
        if (task.endTimer !== null) window.clearTimeout(task.endTimer);
      });
      tasks.current.clear();
    },
    [],
  );

  const value = useMemo(
    () => ({ startLoading, withLoading, pendingCount }),
    [startLoading, withLoading, pendingCount],
  );
  return (
    <LoadingContext.Provider value={value}>
      {children}
      {mounted && (
        <GlobalLoading
          visible={visible}
          title={message.title}
          description={message.description}
          onTransitionEnd={finishFade}
        />
      )}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (!context)
    throw new Error("useLoading harus digunakan di dalam LoadingProvider");
  return context;
}
