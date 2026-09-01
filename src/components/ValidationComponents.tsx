import type { GateSet, ValidationIssue, ValidationReport } from "../domain/types";
import { GateStatusView, StatusBadge } from "./UiPrimitives";

export function RiskCard({ issue, onResolve }: { issue: ValidationIssue; onResolve: (id: string) => void }) {
  return <article className={`risk-card risk-card--${issue.level}`}><div className="risk-card__meta"><StatusBadge status={issue.blocking ? "risk" : "pending"} label={issue.level === "high" ? "高风险" : issue.level === "medium" ? "中风险" : "低风险"} /><span>{issue.ruleCode}</span></div><h3>{issue.title}</h3><p>{issue.description}</p><div className="risk-card__suggestion"><strong>处理建议</strong><span>{issue.suggestion}</span></div><footer><StatusBadge status={issue.status} /><button onClick={() => onResolve(issue.id)} disabled={issue.status === "resolved"}>{issue.status === "resolved" ? "已处理" : "标记已处理"}</button></footer></article>;
}

export function ValidationSummary({ report }: { report: ValidationReport }) {
  const { summary } = report;
  return <div className="validation-summary"><div><strong>{summary.passed}</strong><span>检查通过</span></div><div><strong>{summary.reviewRequired}</strong><span>需要确认</span></div><div className={summary.blocking ? "has-risk" : ""}><strong>{summary.blocking}</strong><span>阻断项</span></div><div><strong>{summary.total}</strong><span>检查总数</span></div></div>;
}

export function GateRail({ gates }: { gates: GateSet }) {
  return <div className="gate-rail"><GateStatusView label="Tender Parsing Gate" status={gates.tenderParsing.status} /><GateStatusView label="Document Review Gate" status={gates.documentReview.status} /><GateStatusView label="Submission Gate" status={gates.submission.status} /></div>;
}
