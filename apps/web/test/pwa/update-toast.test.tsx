import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { UpdateToast } from "../../src/pwa/update-toast";

afterEach(cleanup);

describe("UpdateToast", () => {
  it("renders nothing while there is no news", () => {
    const { container } = render(
      <UpdateToast
        needRefresh={false}
        offlineReady={false}
        onUpdate={() => undefined}
        onDismiss={() => undefined}
      />,
    );

    expect(container.textContent).toBe("");
  });

  it("offers to update when a new version is waiting", async () => {
    const calls: string[] = [];
    render(
      <UpdateToast
        needRefresh
        offlineReady={false}
        onUpdate={() => calls.push("update")}
        onDismiss={() => calls.push("dismiss")}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "更新" }));
    await userEvent.click(screen.getByRole("button", { name: "稍後" }));

    expect(screen.getByRole("status").textContent).toContain("有新版本。");
    expect(calls).toEqual(["update", "dismiss"]);
  });

  it("tells the reader once the app works offline", () => {
    render(
      <UpdateToast
        needRefresh={false}
        offlineReady
        onUpdate={() => undefined}
        onDismiss={() => undefined}
      />,
    );

    expect(screen.getByRole("status").textContent).toContain("網站已經可以離線使用。");
    expect(screen.queryByRole("button", { name: "更新" })).toBeNull();
  });
});
