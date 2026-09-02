import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { DocumentNode, DocumentTree, EvidenceItem, GenerationBasis, RequirementItem, Stage, TaskStatusResult } from "../domain/types";
import { AppShell } from "../layouts/AppShell";
import { ActionButton, DetailDrawer, DraftEditor, StatusBadge, type ActionFeedback } from "../components";

export type NodePageProps = {
  node: DocumentNode;
  tree: DocumentTree;
  requirements: RequirementItem[];
  evidence: EvidenceItem[];
  content: string;
  editable: boolean;
  selectedNodeId?: string;
  propagation?: { status: "idle" | "syncing" | "completed"; nodeIds: string[] };
  onSelectNode?: (id: string) => void;
  draftTitle?: string;
  draftSummary?: string;
  onTitleChange?: (value: string) => void;
  onSummaryChange?: (value: string) => void;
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

function outlineStatus(item: DocumentNode, focusId: string): string {
  if (item.id === focusId || ["generated", "edited", "confirmed"].includes(item.status)) return "已生成";
  return "规划中";
}

function OutlineTree({
  tree,
  collapsedIds,
  focusId,
  onToggle,
  onFocus,
}: {
  tree: DocumentTree;
  collapsedIds: Set<string>;
  focusId: string;
  onToggle: (id: string) => void;
  onFocus: (id: string) => void;
}) {
  const root = tree.nodes[tree.rootId];
  const renderNode = (nodeId: string, level: number): ReactNode => {
    const item = tree.nodes[nodeId];
    if (!item) return null;
    const isSection = level === 1;
    const expanded = isSection && !collapsedIds.has(item.id);
    const isFocus = item.id === focusId;
    return (
      <li key={item.id} className={`outline-item outline-item--level-${level} ${isFocus ? "is-focus" : ""}`}>
        {isSection ? (
          <button type="button" className="outline-row outline-row--section" onClick={() => { onToggle(item.id); onFocus(item.id); }} aria-expanded={expanded}>
            <span className="outline-caret" aria-hidden="true">{expanded ? "−" : "+"}</span>
            <span className="outline-title">{item.title}</span>
            <span className="outline-status">{outlineStatus(item, focusId)}</span>
          </button>
        ) : (
          <button type="button" className="outline-row" onClick={() => onFocus(item.id)}>
            <span className="outline-index" aria-hidden="true">{level === 2 ? "·" : "—"}</span>
            <span className="outline-title">{item.title}</span>
            <span className="outline-status">{outlineStatus(item, focusId)}</span>
          </button>
        )}
        {(expanded || level > 1) && item.children.length > 0 && <ul>{item.children.map((childId) => renderNode(childId, level + 1))}</ul>}
      </li>
    );
  };

  return <ul className="outline-tree">{root.children.map((id) => renderNode(id, 1))}</ul>;
}

export function NodePage({
  node,
  tree,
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
  selectedNodeId,
  propagation = { status: "idle", nodeIds: [] },
  onSelectNode,
  draftTitle = node.title,
  draftSummary = node.planningSummary ?? node.content,
  onTitleChange,
  onSummaryChange,
}: NodePageProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [bodyVisible, setBodyVisible] = useState(Boolean(content.trim()));
  const [highlighted, setHighlighted] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const relatedRequirements = requirements.filter((item) => node.requirementIds.includes(item.id));
  const relatedEvidence = evidence.filter((item) => node.evidenceIds.includes(item.id));
  const isPrimaryGeneratedNode = node.id === "node-emergency-quality";
  const hasGeneratedContent = isPrimaryGeneratedNode && Boolean(content.trim()) && ["generated", "edited", "confirmed"].includes(node.status);
  const generationStatus = generationTask?.status ?? (node.status === "generating" ? "RUNNING" : hasGeneratedContent ? "SUCCEEDED" : "PENDING");
  const generationMessage = generationTask?.message ?? (hasGeneratedContent ? "重点章节已生成，可进入人工校验。" : "生成依据已就绪，等待启动任务。");
  const generationProgress = generationTask?.progress ?? (hasGeneratedContent ? 100 : 0);
  const isGenerating = Boolean(generationTask && ["RUNNING", "PENDING"].includes(generationTask.status));

  useEffect(() => {
    if (!hasGeneratedContent || generationStatus !== "SUCCEEDED" || bodyVisible) return;
    const timer = window.setTimeout(() => setBodyVisible(true), 3_000);
    return () => window.clearTimeout(timer);
  }, [bodyVisible, generationStatus, hasGeneratedContent]);

  const focusBody = useCallback((id?: string) => {
    if (id && onSelectNode) onSelectNode(id);
    setCollapsedIds((current) => {
      if (!current.has("node-emergency-section")) return current;
      const next = new Set(current);
      next.delete("node-emergency-section");
      return next;
    });
    bodyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setHighlighted(true);
    window.setTimeout(() => setHighlighted(false), 1_200);
  }, [onSelectNode]);

  return (
    <AppShell stage="node" title="重点章节生成" subtitle="依据已确认的要求、事实与企业证据，生成一段可编辑正文。" maxAvailableStage={maxAvailableStage} showReset resetBusy={resetFeedback === "loading"} onReset={onReset} onNavigate={onNavigate}>
      {!hasGeneratedContent ? (
        !isPrimaryGeneratedNode ? <section className="task-surface node-summary-surface" aria-label="章节摘要人工修改"><div className="generation-target"><span>当前规划节点</span><h2>{node.title}</h2><p>该节点尚未生成完整正文，当前可编辑脱敏规划摘要；保存后会自动传播到依赖章节。</p></div><div className="node-edit-form"><label>章节标题<input value={editable ? draftTitle : node.title} readOnly={!editable} onChange={(event) => onTitleChange?.(event.target.value)} /></label><label>规划说明<textarea value={editable ? draftSummary : (node.planningSummary ?? node.content)} readOnly={!editable} onChange={(event) => onSummaryChange?.(event.target.value)} /></label><div className="propagation-callout"><strong>依赖传播</strong><span>保存后将按规则同步受影响章节的摘要。</span></div><div className="surface-actions">{editable ? <><ActionButton variant="secondary" onClick={onCancelEdit}>取消编辑</ActionButton><ActionButton feedback={saveFeedback} disabled={propagation.status === "syncing"} onClick={onSave}>保存并传播</ActionButton></> : <ActionButton variant="secondary" onClick={onStartEdit}>人工修改</ActionButton>}</div></div></section> :
        <section className="task-surface generation-surface" aria-label="重点章节生成">
          <div className="generation-target"><span>当前生成目标</span><h2>{node.title}</h2></div>
          <div className="binding-counts" aria-label="生成依据摘要"><div><strong>{relatedRequirements.length}</strong><span>Requirements</span></div><div><strong>{relatedEvidence.length}</strong><span>Evidence</span></div><div><strong>{node.factSlots.length}</strong><span>Fact Slots</span></div></div>
          <div className="task-status generation-status" aria-live="polite"><div><StatusBadge status={generationStatus} /><span>{generationMessage}</span></div><strong>{generationProgress}%</strong></div>
          <div className="linear-progress" aria-label={`生成进度 ${generationProgress}%`}><span style={{ width: `${generationProgress}%` }} /></div>
          {isGenerating && generationTask?.recentLogs && <div className="stage-logs" aria-label="生成阶段日志">{generationTask.recentLogs.map((log) => <div key={log.id}><span>·</span><span>{log.label}</span><small>{log.progress}%</small></div>)}</div>}
          <div className="surface-actions"><ActionButton variant="secondary" onClick={() => setDrawerOpen(true)}>查看生成依据</ActionButton><ActionButton feedback={generateFeedback} disabled={isGenerating} onClick={onGenerate}>{isGenerating ? "生成中…" : "生成重点章节"}</ActionButton></div>
        </section>
      ) : (
        <section className="result-surface result-surface--outline" aria-label="生成章节结果">
          <div className="outline-column" aria-label="投标文件目录框架"><div className="outline-heading"><span>目录结构</span><strong>投标文件目录框架</strong><small>物业服务投标书 · 三级结构</small></div><div className="outline-scroll"><OutlineTree tree={tree} collapsedIds={collapsedIds} focusId={node.id} onToggle={(id) => setCollapsedIds((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })} onFocus={focusBody} /></div></div>
          <div ref={bodyRef} className={`body-column ${highlighted ? "is-highlighted" : ""}`}>
            {!bodyVisible ? <div className="body-reveal" aria-live="polite"><span className="button-spinner" aria-hidden="true" /><strong>正在展开重点章节</strong><small>目录结构已完成，正在呈现对应正文。</small></div> : <>{editable && <div className="node-title-edit"><label>章节标题<input value={draftTitle} onChange={(event) => onTitleChange?.(event.target.value)} /></label></div>}<DraftEditor node={{ ...node, title: draftTitle }} value={content} onChange={onChange} readOnly={!editable} /><div className="surface-actions">{editable ? <><ActionButton variant="secondary" onClick={onCancelEdit}>取消编辑</ActionButton><ActionButton feedback={saveFeedback} disabled={propagation.status === "syncing"} onClick={onSave}>保存修改并传播</ActionButton></> : <><ActionButton variant="secondary" onClick={onStartEdit}>人工修改</ActionButton><ActionButton onClick={() => onNavigate("validate")}>进入校验</ActionButton></>}</div></>}
          </div>
        </section>
      )}

      <DetailDrawer open={drawerOpen} title="生成依据" description="当前章节只允许使用下列要求、证据与确定性字段。" onClose={closeDrawer}>
        <section className="drawer-section"><h3>关联 Requirements</h3><div className="drawer-list">{relatedRequirements.map((item) => <article className="drawer-row" key={item.id}><div><span>{item.title}</span><strong>{item.normalizedText}</strong></div><small>第 {item.sourcePage} 页</small></article>)}</div></section>
        <section className="drawer-section"><h3>允许引用的 Evidence</h3><div className="drawer-list">{relatedEvidence.map((item) => <article className="drawer-row" key={item.id}><div><span>{item.title}</span><strong>{item.description}</strong></div><small>{Math.round(item.matchScore * 100)}% 匹配</small></article>)}</div></section>
        <section className="drawer-section"><h3>Fact Slots</h3><div className="drawer-list">{node.factSlots.map((slot) => <article className="drawer-row" key={slot.id}><div><span>{slot.label}</span><strong>{slot.value}</strong></div><StatusBadge status={slot.status} /></article>)}</div></section>
        <section className="drawer-section drawer-constraints"><h3>生成约束</h3><ul>{(basis?.globalConstraints ?? []).map((item) => <li key={item}>{item}</li>)}</ul></section>
      </DetailDrawer>
    </AppShell>
  );
}
