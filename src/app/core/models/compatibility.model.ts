export type WarningSeverity = "high" | "caution" | "tip";
export type WarningSeverityLabel = "High Risk" | "Caution" | "Tip";

export interface CompatibilityWarning {
  id: string;
  severity: WarningSeverity;
  severityLabel: WarningSeverityLabel;
  title: string;
  explanation: string;
  affectedProductIds: string[];
  sourceLabel: string;
  sourceUrl: string;
}
