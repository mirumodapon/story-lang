export type ValidationIssueCode =
  | "not-object"
  | "missing"
  | "wrong-type"
  | "empty"
  | "invalid-value"
  | "duplicate-id"
  | "duplicate-match";

export interface ValidationIssue {
  readonly path: string;
  readonly code: ValidationIssueCode;
}
