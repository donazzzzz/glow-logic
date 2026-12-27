import {
  CompatibilityWarning,
  WarningSeverityLabel,
} from "../../models/compatibility.model";

export interface WarningSource {
  label: string;
  url: string;
}

export function createWarning(
  id: string,
  severity: CompatibilityWarning["severity"],
  title: string,
  explanation: string,
  affectedProductIds: string[],
  source: WarningSource,
): CompatibilityWarning {
  const severityLabels: Record<
    CompatibilityWarning["severity"],
    WarningSeverityLabel
  > = {
    high: "High Risk",
    caution: "Caution",
    tip: "Tip",
  };
  return {
    id,
    severity,
    severityLabel: severityLabels[severity],
    title,
    explanation,
    affectedProductIds,
    sourceLabel: source.label,
    sourceUrl: source.url,
  };
}
