export type UpdateCheckResult = "latest" | "available" | "offline" | "unsupported";

export interface AppUpdates {
  /** Asks the server for a newer version of the app and waits until it is ready to use. */
  check(): Promise<UpdateCheckResult>;
  /** Switches to the waiting version and reloads the page. */
  apply(): void;
}

function installed(worker: ServiceWorker): Promise<void> {
  return new Promise((resolve) => {
    const settle = (): void => {
      if (worker.state === "installed" || worker.state === "redundant") {
        worker.removeEventListener("statechange", settle);
        resolve();
      }
    };
    worker.addEventListener("statechange", settle);
    settle();
  });
}

async function registration(): Promise<ServiceWorkerRegistration | undefined> {
  return "serviceWorker" in navigator ? navigator.serviceWorker.getRegistration() : undefined;
}

export function browserAppUpdates(): AppUpdates {
  return {
    async check() {
      const current = await registration();
      if (current === undefined) return "unsupported";
      if (current.waiting !== null) return "available";
      try {
        await current.update();
      } catch {
        return "offline";
      }
      if (current.installing !== null) await installed(current.installing);
      return current.waiting === null ? "latest" : "available";
    },
    apply() {
      void registration().then((current) => {
        const waiting = current?.waiting;
        // Without a waiting worker the new version is already active; a reload picks it up.
        if (waiting === null || waiting === undefined) {
          location.reload();
          return;
        }
        // Reload once the new worker is active; controllerchange alone never fires for a page
        // the old worker did not control.
        const reloadWhenActive = (): void => {
          if (waiting.state === "activated") location.reload();
        };
        waiting.addEventListener("statechange", reloadWhenActive);
        // oxlint-disable-next-line unicorn/require-post-message-target-origin -- ServiceWorker.postMessage takes no target origin
        waiting.postMessage({ type: "SKIP_WAITING" });
      });
    },
  };
}
