import { act, cleanup, render } from "@testing-library/react";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { READING_BLOCKS_ATTRIBUTE } from "../../src/session/page-scroll";
import { SessionProvider } from "../../src/session/session-context";
import { SessionKeeper } from "../../src/session/session-keeper";
import { loadSession, type SessionState } from "../../src/session/session-state";
import { MemoryStorage } from "../support/memory-storage";

const scrollCalls: number[] = [];
const originalScrollTo = window.scrollTo;

function Shell() {
  return (
    <>
      <Outlet />
      <SessionKeeper />
    </>
  );
}

function Chapter() {
  return (
    <div {...{ [READING_BLOCKS_ATTRIBUTE]: "" }}>
      <p
        ref={(element) => {
          if (element !== null)
            element.getBoundingClientRect = () => ({ top: -300, bottom: -20 }) as DOMRect;
        }}
      >
        一
      </p>
      <p
        ref={(element) => {
          if (element !== null)
            element.getBoundingClientRect = () => ({ top: 40, bottom: 400 }) as DOMRect;
        }}
      >
        二
      </p>
    </div>
  );
}

function renderKeeper(initialPath: string, restored?: SessionState) {
  const storage = new MemoryStorage();
  const router = createMemoryRouter(
    [
      {
        element: <Shell />,
        children: [
          { path: "/", element: <p>書櫃</p> },
          { path: "/read/:storyId/:chapter", element: <Chapter /> },
        ],
      },
    ],
    { initialEntries: [initialPath] },
  );
  render(
    <SessionProvider options={{ storage, restored }}>
      <RouterProvider router={router} />
    </SessionProvider>,
  );
  return { storage, router };
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "performance"],
  });
  scrollCalls.length = 0;
  window.scrollTo = ((x: number, y: number) => {
    scrollCalls.push(y ?? x);
  }) as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.scrollTo = originalScrollTo;
});

describe("SessionKeeper", () => {
  it("saves the current page and the paragraph being read when the app is hidden", () => {
    const { storage } = renderKeeper("/read/little-fox/2");

    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });

    expect(loadSession(storage)).toEqual({
      path: "/read/little-fox/2",
      scroll: { kind: "block", index: 1, offsetPx: 40 },
    });
  });

  it("follows navigation and saves the new page shortly after", () => {
    const { storage, router } = renderKeeper("/");

    act(() => void router.navigate("/read/little-fox/3"));
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(loadSession(storage)?.path).toBe("/read/little-fox/3");
  });

  it("scrolls back to the saved paragraph when reopened on the same page", () => {
    renderKeeper("/read/little-fox/2", {
      path: "/read/little-fox/2",
      scroll: { kind: "block", index: 1, offsetPx: -10 },
    });

    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(scrollCalls).toContain(50);
  });

  it("does not restore a position saved for a different page", () => {
    renderKeeper("/read/little-fox/1", {
      path: "/read/little-fox/2",
      scroll: { kind: "block", index: 1, offsetPx: -10 },
    });

    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(scrollCalls).toEqual([]);
  });
});
