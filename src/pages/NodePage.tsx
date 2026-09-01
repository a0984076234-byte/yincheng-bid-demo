import { useCallback, useState } from "react";
import type { DocumentNode, EvidenceItem, GenerationBasis, RequirementItem, Stage, TaskStatusResult } from "../domain/types";
import { AppShell } from "../layouts/AppShell";
import { ActionButton, DetailDrawer, DraftEditor, StatusBadge, type ActionFeedback } from "../components";

export type NodePageProps = {
  node: DocumentNode;
  requirements: RequirementItem[];
  evidence: EvidenceItem[];
  content: string;
  editable: boolean;
  generationTask?: TaskStatusResult;
  basis?: GenerationBasis;
  generateFeedback?: ActionFeedback;
  saveFeedback?: ActionFeedback;
  maxAvailableStage: Stage;
  resetFeedback?: ActionFeedback;
  onGenerate: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onChange: (value: string) => void;
  onSave: () => void;
  onReset: () => void;
  onNavigate: (stage: Stage) => void;
};

export function NodePage({
  node,
  requirements,
  evidence,
  content,
  editable,
  generationTask,
  basis,
  generateFeedback,
  saveFeedback,
  maxAvailableStage,
  resetFeedback,
  onGenerate,
  onStartEdit,
  onCancelEdit,
  onChange,
  onSave,
  onReset,
  onNavigate,
}: NodePageProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const relatedRequirements = requirements.filter((item) => node.requirementIds.includes(item.id));
  const relatedEvidence = evidence.filter((item) => node.evidenceIds.includes(item.id));
  const hasGeneratedContent = Boolean(content.trim()) && ["generated", "edited", "confirmed"].includes(node.status);
  const generationStatus = generationTask?.status ?? (node.status === "generating" ? "RUNNING" : hasGeneratedContent ? "SUCCEEDED" : "PENDING");
  const generationMessage = generationTask?.message ?? (hasGeneratedContent ? "重点章节已生成，可进入人工校验。" : "生成依据已就绪，等待启动任务。");
  const generationProgress = generationTask?.progress ?? (hasGeneratedContent ? 100 : 0);
  const isGenerating = generationStatus === "RUNNING";

  return (
    <AppShell
      stage="node"
      title="重点章节生成"
      subtitle="依据已确认的要求、事实与企业证据，生成一段可编辑正文。"
      maxAvailableStage={maxAvailableStage}
      showReset
      resetBusy={resetFeedback === "loading"}
      onReset={onReset}
      onNavigate={onNavigate}
    >
      {!hasGeneratedContent ? (
        <section className="task-surface generation-surface" aria-label="重点章节生成">
          <div className="generation-target">
            <span>当前生成目标</span>
            <h2>{node.title}</h2>
          </div>

          <div className="binding-counts" aria-label="生成依据摘要">
            <div><strong>{relatedRequirements.length}</strong><span>Requirements</span></div>
            <div><strong>{relatedEvidence.length}</strong><span>Evidence</span></div>
            <div><strong>{node.factSlots.length}</strong><span>Fact Slots</span></div>
          </div>

          <div className="task-status generation-status" aria-live="polite">
            <div><StatusBadge status={generationStatus} /><span>{generationMessage}</span></div>
            <strong>{generationProgress}%</strong>
          </div>
          <div className="linear-progress" aria-label={`生成进度 ${generationProgress}%`}>
            <span style={{ width: `${generationProgress}%` }} />
          </div>

          <div className="surface-actions">
            <ActionButton variant="secondary" onClick={() => setDrawerOpen(true)}>查看生成依据</ActionButton>
            <ActionButton feedback={generateFeedback} disabled={isGenerating} onClick={onGenerate}>
              {isGenerating ? "生成中…" : "生成重点章节"}
            </ActionButton>
          </div>
        </section>
      ) : (
        <section className="result-surface" aria-label="生成章节结果">
          <DraftEditor node={node} value={content} onChange={onChange} readOnly={!editable} />
          <div className="surface-actions">
            {editable ? (
              <>
                <ActionButton variant="secondary" onClick={onCancelEdit}>取消编辑</ActionButton>
                <ActionButton feedback={saveFeedback} onClick={onSave}>保存修改</ActionButton>
              </>
            ) : (
              <>
                <ActionButton variant="secondary" onClick={onStartEdit}>人工修改</ActionButton>
                <ActionButton onClick={() => onNavigate("validate")}>进入校验</ActionButton>
              </>
            )}
          </div>
        </section>
      )}

      <DetailDrawer
        open={drawerOpen}
        title="生成依据"
        description="当前章节只允许使用下列要求、证据与确定性字段。"
        onClose={closeDrawer}
      >
        <section className="drawer-section">
          <h3>关联 Requirements</h3>
          <div className="drawer-list">
            {relatedRequirements.map((item) => (
              <article className="drawer-row" key={item.id}>
                <div><span>{item.title}</span><strong>{item.normalizedText}</strong></div>
                <small>第 {item.sourcePage} 页</small>
              </article>
            ))}
          </div>
        </section>
        <section className="drawer-section">
          <h3>允许引用的 Evidence</h3>
          <div className="drawer-list">
            {relatedEvidence.map((item) => (
              <article className="drawer-row" key={item.id}>
                <div><span>{item.title}</span><strong>{item.description}</strong></div>
                <small>{Math.round(item.matchScore * 100)}% 匹配</small>
              </article>
            ))}
          </div>
        </section>
        <section className="drawer-section">
          <h3>Fact Slots</h3>
          <div className="drawer-list">
            {node.factSlots.map((slot) => (
              <article className="drawer-row" key={slot.id}>
                <div><span>{slot.label}</span><strong>{slot.value}</strong></div>
                <StatusBadge status={slot.status} />
              </article>
            ))}
          </div>
        </section>
        <section className="drawer-section drawer-constraints">
          <h3>生成约束</h3>
          <ul>{(basis?.globalConstraints ?? []).map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      </DetailDrawer>
    </AppShell>
  );
}
