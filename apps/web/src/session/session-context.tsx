import { createContext, use, type ReactNode } from "react";

import type { KeyValueStorage } from "../settings/settings-store";
import type { SessionState } from "./session-state";

export interface SessionOptions {
  readonly storage: KeyValueStorage;
  readonly restored: SessionState | undefined;
}

const SessionContext = createContext<SessionOptions | null>(null);

export function SessionProvider({
  options,
  children,
}: {
  readonly options: SessionOptions;
  readonly children: ReactNode;
}) {
  return <SessionContext value={options}>{children}</SessionContext>;
}

export function useSessionOptions(): SessionOptions | null {
  return use(SessionContext);
}
