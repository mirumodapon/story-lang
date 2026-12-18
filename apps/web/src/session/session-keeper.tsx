import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

import { applyScroll, captureScroll } from "./page-scroll";
import { useSessionOptions } from "./session-context";
import { saveSession } from "./session-state";

const SAVE_DELAY_MS = 300;
const RESTORE_TIMEOUT_MS = 4000;

export function SessionKeeper() {
  const options = useSessionOptions();
  const location = useLocation();
  const path = location.pathname + location.search;
  const isRestoring = useRef(false);
  const pendingRestore = useRef(options?.restored);

  useEffect(() => {
    if (options === null) return undefined;
    const { storage } = options;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;

    const saveNow = (): void => {
      if (saveTimer !== undefined) clearTimeout(saveTimer);
      saveTimer = undefined;
      if (isRestoring.current) return;
      saveSession(storage, { path, scroll: captureScroll() });
    };
    const saveSoon = (): void => {
      if (saveTimer !== undefined) clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, SAVE_DELAY_MS);
    };
    const onVisibilityChange = (): void => {
      if (document.visibilityState === "hidden") saveNow();
    };

    saveSoon();
    window.addEventListener("scroll", saveSoon, { passive: true });
    window.addEventListener("pagehide", saveNow);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      if (saveTimer !== undefined) clearTimeout(saveTimer);
      window.removeEventListener("scroll", saveSoon);
      window.removeEventListener("pagehide", saveNow);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [options, path]);

  useEffect(() => {
    const restore = pendingRestore.current;
    if (restore === undefined) return undefined;
    if (restore.path !== path) {
      pendingRestore.current = undefined;
      return undefined;
    }

    isRestoring.current = true;
    const deadline = performance.now() + RESTORE_TIMEOUT_MS;
    let frame = 0;
    const attempt = (): void => {
      const isFinalAttempt = performance.now() >= deadline;
      if (applyScroll(restore.scroll, isFinalAttempt) || isFinalAttempt) {
        pendingRestore.current = undefined;
        isRestoring.current = false;
        return;
      }
      frame = requestAnimationFrame(attempt);
    };
    frame = requestAnimationFrame(attempt);
    return () => {
      cancelAnimationFrame(frame);
      isRestoring.current = false;
    };
  }, [path]);

  return null;
}
