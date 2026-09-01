import { useCallback, useState } from "react";
import type { GateRecord, ParsingResult, RequirementItem, Stage, TaskStatusResult, TenderFact } from "../domain/types";
import { AppShell } from "../layouts/AppShell";
import { ActionButton, DetailDrawer, StatusBadge, type ActionFeedback } from "../components";

function pickKeyFacts(facts: TenderFact[]) {
  const labels = ["项目名称", "投标截止时间", "首次响应时间"];
  return labels
    .map((label) => facts.find((fact) => fact.label.includes(label)))
    .filter((fact): fact is TenderFact => Boolean(fact));
}

export function ParsePage({
  parsing,
  task,
  facts,
  requirements,
  gate,
  selectedRequirementId,
  approveFeedback,
  maxAvailableStage,
  resetFeedback,
  onSelectRequirement,
  onApprove,
  onReset,
  onNavigate,
}: {
  parsing: ParsingResult;
  task: TaskStatusResult;
  facts: TenderFact[];
  requirements: RequirementItem[];
  gate: GateRecord;
  selectedRequirementId?: string;
  approveFeedback?: ActionFeedback;
  maxAvailableStage: Stage;
  resetFeedback?: ActionFeedback;
  onSelectRequirement: (id: string) => void;
  onApprove: () => void;
  onReset: () => void;
  onNavigate: (stage: Stage) => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const keyFacts = pickKeyFacts(facts);
  const isReadyForReview = task.status === "REVIEW_REQUIRED" || gate.status === "REVIEW_REQUIRED" || gate.status === "APPROVED";
  const gateApproved = gate.status === "APPROVED";

  return (
    <AppShell
      stage="parse"
      title="解析与人工确认"
      subtitle="确认关键事实和响应要求，再进入章节生成。"
      maxAvailableStage={maxAvailableStage}
      showReset
      resetBusy={resetFeedback === "loading"}
      onReset={onReset}
      onNavigate={onNavigate}
    >
      <section className="task-surface parse-surface" aria-label="解析结果确认">
        <div className="task-status" aria-live="polite">
          <div>
            <StatusBadge status={gateApproved ? "APPROVED" : task.status} />
            <span>{gateApproved ? "解析结果已经人工确认。" : task.message}</span>
          </div>
          <strong>{task.progress}%</strong>
        </div>
        <div className="linear-progress" aria-label={`解析进度 ${task.progress}%`}>
          <span style={{ width: `${task.progress}%` }} />
        </div>

        {isReadyForReview ? (
          <>
            <div className="key-facts" aria-label="关键事实摘要">
              {keyFacts.map((fact) => (
                <div key={fact.id}>
                  <span>{fact.label}</span>
                  <strong>{fact.value}</strong>
                </div>
              ))}
            </div>
            <div className="result-counts">
              <span><strong>{facts.length}</strong> 条关键事实</span>
              <span><strong>{requirements.length}</strong> 条响应要求</span>
              <span>来源：{parsing.fileName}</span>
            </div>
          </>
        ) : (
          <>
            <div className="processing-copy">
              <strong>正在建立原文、事实与要求之间的映射</strong>
              <span>完成后将停留在人工确认节点，不会自动进入生成。</span>
            </div>
            {task.recentLogs && (
              <div className="stage-logs" aria-label="解析阶段日志">
                {task.recentLogs.map((log) => (
                  <div key={log.id}><span>·</span><span>{log.label}</span><small>{log.progress}%</small></div>
                ))}
              </div>
            )}
          </>
        )}

        <div className="surface-actions">
          <ActionButton variant="secondary" disabled={!isReadyForReview} onClick={() => setDrawerOpen(true)}>查看解析依据</ActionButton>
          <ActionButton feedback={approveFeedback} disabled={!isReadyForReview || gateApproved} onClick={onApprove}>
            {gateApproved ? "解析已确认" : "确认解析结果并继续"}
          </ActionButton>
        </div>
      </section>

      <DetailDrawer
        open={drawerOpen}
        title="解析依据"
        description={`${facts.length} 条事实 · ${requirements.length} 条要求 · 均可回溯至原文页码`}
        onClose={closeDrawer}
      >
        <section className="drawer-section">
          <h3>Tender Facts</h3>
          <div className="drawer-list">
            {facts.map((fact) => (
              <article key={fact.id} className="drawer-row">
                <div><span>{fact.label}</span><strong>{fact.value}</strong></div>
                <small>第 {fact.sourcePage ?? "—"} 页</small>
              </article>
            ))}
          </div>
        </section>
        <section className="drawer-section">
          <h3>Requirements</h3>
          <div className="drawer-list">
            {requirements.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`drawer-row drawer-row--button ${selectedRequirementId === item.id ? "is-selected" : ""}`}
                onClick={() => onSelectRequirement(item.id)}
              >
                <div><span>{item.title}</span><strong>{item.normalizedText}</strong></div>
                <small>第 {item.sourcePage} 页</small>
              </button>
            ))}
          </div>
        </section>
      </DetailDrawer>
    </AppShell>
  );
}
