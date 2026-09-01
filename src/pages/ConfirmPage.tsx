import { useCallback, useState } from "react";
import type { GateRecord, RequirementItem, Stage, TenderFact } from "../domain/types";
import { AppShell } from "../layouts/AppShell";
import { ActionButton, DetailDrawer, StatusBadge, type ActionFeedback } from "../components";

export function ConfirmPage({
  facts,
  requirements,
  gate,
  feedback,
  maxAvailableStage,
  resetFeedback,
  onConfirm,
  onReset,
  onNavigate,
}: {
  facts: TenderFact[];
  requirements: RequirementItem[];
  gate: GateRecord;
  feedback?: ActionFeedback;
  maxAvailableStage: Stage;
  resetFeedback?: ActionFeedback;
  onConfirm: () => void;
  onReset: () => void;
  onNavigate: (stage: Stage) => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const approved = gate.status === "APPROVED";

  return (
    <AppShell
      stage="confirm"
      title="确认要求与事实"
      subtitle="确认这些内容后，系统才会开始规划投标书结构。"
      maxAvailableStage={maxAvailableStage}
      showReset
      resetBusy={resetFeedback === "loading"}
      onReset={onReset}
      onNavigate={onNavigate}
    >
      <section className="confirm-layout" aria-label="人工确认要求与事实">
        <section className="panel confirm-panel">
          <div className="confirm-panel__header"><div><h2>Tender Facts</h2><p>系统提取的项目确定性事实</p></div><StatusBadge status={approved ? "APPROVED" : "REVIEW_REQUIRED"} /></div>
          <div className="confirm-list">
            {facts.map((fact) => (
              <article className="confirm-row" key={fact.id}>
                <div><span>{fact.label}</span><strong>{fact.value}</strong></div>
                <small>第 {fact.sourcePage ?? "—"} 页</small>
              </article>
            ))}
          </div>
        </section>
        <section className="panel confirm-panel">
          <div className="confirm-panel__header"><div><h2>Requirements</h2><p>需要在投标文件中响应的要求</p></div><span className="confirm-count">{requirements.length} 条</span></div>
          <div className="confirm-list">
            {requirements.map((item) => (
              <article className="confirm-row" key={item.id}>
                <div><span>{item.title}</span><strong>{item.normalizedText}</strong></div>
                <small>第 {item.sourcePage} 页</small>
              </article>
            ))}
          </div>
        </section>
        <div className="confirm-actions">
          <ActionButton variant="secondary" onClick={() => setDrawerOpen(true)}>查看解析依据</ActionButton>
          <ActionButton feedback={feedback} disabled={approved} onClick={onConfirm}>{approved ? "要求与事实已确认" : "确认要求与事实并继续"}</ActionButton>
        </div>
      </section>

      <DetailDrawer open={drawerOpen} title="解析依据" description={`${facts.length} 条事实 · ${requirements.length} 条要求 · 均可回溯至原文页码`} onClose={closeDrawer}>
        <section className="drawer-section"><h3>Tender Facts</h3><div className="drawer-list">{facts.map((fact) => <article key={fact.id} className="drawer-row"><div><span>{fact.label}</span><strong>{fact.value}</strong></div><small>第 {fact.sourcePage ?? "—"} 页</small></article>)}</div></section>
        <section className="drawer-section"><h3>Requirements</h3><div className="drawer-list">{requirements.map((item) => <article key={item.id} className="drawer-row"><div><span>{item.title}</span><strong>{item.normalizedText}</strong></div><small>第 {item.sourcePage} 页</small></article>)}</div></section>
      </DetailDrawer>
    </AppShell>
  );
}
