import { useCallback, useState } from "react";
import type { ExportArtifact, GateSet, Stage, ValidationReport } from "../domain/types";
import { AppShell } from "../layouts/AppShell";
import { ActionButton, DetailDrawer, StatusBadge, type ActionFeedback } from "../components";

export function ValidatePage({
  report,
  gates,
  artifact,
  reviewFeedback,
  submissionFeedback,
  downloadFeedback,
  resetFeedback,
  maxAvailableStage,
  onApproveReview,
  onApproveSubmission,
  onDownload,
  onReset,
  onNavigate,
}: {
  report: ValidationReport;
  gates: GateSet;
  artifact: ExportArtifact;
  reviewFeedback?: ActionFeedback;
  submissionFeedback?: ActionFeedback;
  downloadFeedback?: ActionFeedback;
  resetFeedback?: ActionFeedback;
  maxAvailableStage: Stage;
  onApproveReview: () => void;
  onApproveSubmission: () => void;
  onDownload: () => void;
  onReset: () => void;
  onNavigate: (stage: Stage) => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const canSubmit = gates.documentReview.status === "APPROVED";
  const canDownload = canSubmit && gates.submission.status === "APPROVED";
  const unresolvedIssues = report.checks.filter((item) => item.status === "unresolved");
  const unresolvedCount = unresolvedIssues.length;
  const primaryLabel = canDownload ? "下载示例响应矩阵" : canSubmit ? "确认导出示例" : "完成人工审核";
  const primaryFeedback = canDownload ? downloadFeedback : canSubmit ? submissionFeedback : reviewFeedback;
  const primaryAction = canDownload ? onDownload : canSubmit ? onApproveSubmission : onApproveReview;

  return (
    <AppShell
      stage="validate"
      title="校验与导出"
      subtitle="复核待确认项并完成两步人工确认，即可下载预置 DOCX 样例。"
      maxAvailableStage={maxAvailableStage}
      showReset
      resetBusy={resetFeedback === "loading"}
      onReset={onReset}
      onNavigate={onNavigate}
    >
      <section className="task-surface validation-surface" aria-label="校验与导出">
        <div className="validation-state">
          <span>{canDownload ? "文件已可导出" : canSubmit ? "文档审核已通过" : "等待人工审核"}</span>
          <strong>{canDownload ? artifact.fileName : "校验报告已生成"}</strong>
        </div>

        <div className="validation-counts" aria-label="校验结果摘要">
          <div><strong>{report.summary.passed}</strong><span>项通过</span></div>
          <div className={unresolvedCount ? "has-warning" : ""}><strong>{unresolvedCount}</strong><span>项需确认</span></div>
          <div><strong>{report.summary.blocking}</strong><span>项阻断</span></div>
        </div>

        <div className="risk-summary" aria-label="待确认风险摘要">
          {unresolvedIssues.length > 0 ? unresolvedIssues.map((issue) => (
            <article key={issue.id}>
              <span className={`risk-level risk-level--${issue.level}`}>{issue.level === "high" ? "高" : issue.level === "medium" ? "中" : "低"}</span>
              <div><strong>{issue.title}</strong><p>{issue.description}</p></div>
              <StatusBadge status={issue.status} label="需确认" />
            </article>
          )) : (
            <div className="all-clear"><span>✓</span><strong>所有待确认项已完成人工审核</strong></div>
          )}
        </div>

        <div className="surface-actions">
          <ActionButton variant="secondary" onClick={() => setDrawerOpen(true)}>查看校验详情</ActionButton>
          <ActionButton feedback={primaryFeedback} onClick={primaryAction}>{primaryLabel}</ActionButton>
        </div>
      </section>

      <DetailDrawer
        open={drawerOpen}
        title="校验详情"
        description="六项规则检查与三个必须保留的人工 Gate。"
        onClose={closeDrawer}
      >
        <section className="drawer-section">
          <h3>人工 Gate</h3>
          <div className="gate-list">
            <div><span>解析审核</span><StatusBadge status={gates.tenderParsing.status} /></div>
            <div><span>文档审核</span><StatusBadge status={gates.documentReview.status} /></div>
            <div><span>导出确认</span><StatusBadge status={gates.submission.status} /></div>
          </div>
        </section>
        <section className="drawer-section">
          <h3>六项校验</h3>
          <div className="drawer-list">
            {report.checks.map((issue) => (
              <article className="drawer-row validation-detail" key={issue.id}>
                <div><span>{issue.title}</span><strong>{issue.description}</strong></div>
                <StatusBadge status={issue.status} />
              </article>
            ))}
          </div>
        </section>
      </DetailDrawer>
    </AppShell>
  );
}
