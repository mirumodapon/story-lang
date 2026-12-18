import type { ReactNode } from "react";

export function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="border-t border-[var(--color-line)] py-10">
      <h2 id={id} className="font-serif text-[1.56rem] leading-snug">
        {title}
      </h2>
      {description === undefined ? null : (
        <p className="mt-2 max-w-prose text-base-content/75">{description}</p>
      )}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export type StatusTone = "success" | "error";

export interface Status {
  readonly tone: StatusTone;
  readonly text: string;
}

export function StatusLine({ status }: { readonly status: Status | undefined }) {
  return (
    <p
      role="status"
      className={`mt-4 min-h-6 text-sm ${status?.tone === "error" ? "text-error" : "text-success"}`}
    >
      {status?.text}
    </p>
  );
}
