import { useEffect, useMemo, useRef, useState } from "react";
import type { DocumentDependency, DocumentNode, DocumentTree as DocumentTreeType, EvidenceItem, GenerationBasis, Stage, TenderFact } from "../domain/types";
import type { ActionFeedback } from "../components";
import { AppShell } from "../layouts/AppShell";
import { BasisPanel, DemoNotice, DocumentTree, EvidenceCard, FactSlots, SectionHeading, StatusBadge } from "../components";
import { demoDocumentDependencies, getDownstreamNodeIds, getUpstreamNodeIds } from "../data/dependencies";

type PropagationState = { status: "idle" | "syncing" | "completed"; nodeIds: string[] };
type GraphMode = "global" | "impact";
type LayoutNode = { node: DocumentNode; depth: number; x: number; y: number; width: number; height: number };

const depthLabels = ["整本文件", "一级章节", "二级章节", "三级节点"];
const depthSizes = [{ width: 152, height: 60 }, { width: 188, height: 56 }, { width: 176, height: 50 }, { width: 158, height: 42 }];

function buildTreeLayout(tree: DocumentTreeType) {
  const positions = new Map<string, LayoutNode>();
  let leafIndex = 0;
  let maxDepth = 0;
  const rowGap = 78;
  const top = 42;
  const visit = (id: string, depth: number): number => {
    const node = tree.nodes[id];
    if (!node) return top;
    maxDepth = Math.max(maxDepth, depth);
    const childYs = node.children.map((childId) => visit(childId, depth + 1));
    const y = childYs.length ? childYs.reduce((sum, value) => sum + value, 0) / childYs.length : top + leafIndex++ * rowGap;
    const size = depthSizes[Math.min(depth, 3)];
    positions.set(id, { node, depth, x: 42 + depth * 292, y: y - size.height / 2, ...size });
    return y;
  };
  visit(tree.rootId, 0);
  return { positions, width: 34 + (maxDepth + 1) * 232, height: Math.max(610, top * 2 + Math.max(leafIndex - 1, 0) * rowGap) };
}

function edgePath(from: LayoutNode, to: LayoutNode) {
  const x1 = from.x + from.width;
  const y1 = from.y + from.height / 2;
  const x2 = to.x;
  const y2 = to.y + to.height / 2;
  const mid = x1 + Math.max(28, (x2 - x1) * .5);
  return `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`;
}

function DependencyGraph({ tree, selectedId, onSelect, propagation }: { tree: DocumentTreeType; selectedId: string; onSelect: (id: string) => void; propagation: PropagationState }) {
  const [mode, setMode] = useState<GraphMode>("global");
  const canvasRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => buildTreeLayout(tree), [tree]);
  const downstream = useMemo(() => new Set(getDownstreamNodeIds(selectedId)), [selectedId]);
  const upstream = useMemo(() => new Set(getUpstreamNodeIds(selectedId)), [selectedId]);
  const related = useMemo(() => new Set([selectedId, ...downstream, ...upstream]), [downstream, selectedId, upstream]);

  const focusSelected = () => {
    const canvas = canvasRef.current;
    const point = layout.positions.get(selectedId);
    if (!canvas || !point) return;
    canvas.scrollTo({ left: Math.max(0, point.x - canvas.clientWidth * .35), top: Math.max(0, point.y - canvas.clientHeight * .42), behavior: "smooth" });
  };
  useEffect(focusSelected, [selectedId, mode]);

  const dependencyClass = (edge: DocumentDependency) => {
    const active = edge.sourceId === selectedId || edge.targetId === selectedId || (downstream.has(edge.sourceId) && downstream.has(edge.targetId));
    return active ? "is-related" : mode === "impact" ? "is-hidden" : "is-dimmed";
  };

  return <div className="dependency-graph" aria-label="章节依赖传播图">
    <div className="dependency-graph__header"><div><span className="panel-kicker">DOCUMENT MAP</span><h2>投标书结构与依赖传播</h2><p>实线表示目录层级，虚线箭头表示修改传播方向。</p></div><div className="dependency-graph__tools"><button className={mode === "global" ? "is-active" : ""} onClick={() => setMode("global")}>全局结构</button><button className={mode === "impact" ? "is-active" : ""} onClick={() => setMode("impact")}>影响范围</button><button onClick={focusSelected}>适配画布</button></div></div>
    <div className="dependency-legend"><span><i className="legend-line legend-line--tree" />结构层级</span><span><i className="legend-line legend-line--dependency" />修改传播</span><span><i className="legend-dot legend-dot--current" />当前</span><span><i className="legend-dot legend-dot--impact" />需同步</span><span><i className="legend-dot legend-dot--upstream" />上游依据</span></div>
    <div ref={canvasRef} className="dependency-graph__canvas"><svg width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label="从左到右排列的投标文件层级与依赖图"><defs><marker id="dependency-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="currentColor" /></marker></defs>
      <g className="graph-column-labels"><text x="42" y="20">整本文件</text><text x="334" y="20">一级章节</text><text x="626" y="20">二级章节</text><text x="918" y="20">三级节点</text></g>
      {Array.from(layout.positions.values()).flatMap((from) => from.node.children.map((childId) => { const to = layout.positions.get(childId); return to ? <path key={`tree-${from.node.id}-${childId}`} className={`tree-edge ${mode === "impact" && (!related.has(from.node.id) || !related.has(childId)) ? "is-dimmed" : ""}`} d={edgePath(from, to)} /> : null; }))}
      {demoDocumentDependencies.map((edge) => { const from = layout.positions.get(edge.sourceId); const to = layout.positions.get(edge.targetId); if (!from || !to) return null; return <path key={edge.id} className={`dependency-edge ${dependencyClass(edge)} ${propagation.status === "syncing" && propagation.nodeIds.includes(edge.targetId) ? "is-flowing" : ""}`} d={edgePath(from, to)} markerEnd="url(#dependency-arrow)" />; })}
      {Array.from(layout.positions.values()).map((item) => { const node = item.node; const state = propagation.nodeIds.includes(node.id) ? (propagation.status === "syncing" ? "同步中" : "已同步") : node.revisionStatus === "manually_edited" ? "人工修改" : node.revisionStatus === "auto_synced" ? "自动同步" : "已规划"; const semantic = node.id === selectedId ? "is-current" : downstream.has(node.id) ? "is-impact" : upstream.has(node.id) ? "is-upstream" : mode === "impact" ? "is-dimmed" : ""; const titleLimit = item.depth <= 1 ? 14 : item.depth === 2 ? 13 : 11; return <g key={node.id} className={`dependency-node dependency-node--depth-${item.depth} ${semantic}`} transform={`translate(${item.x},${item.y})`} role="button" tabIndex={0} aria-label={`选择${depthLabels[Math.min(item.depth, 3)]} ${node.title}，状态${state}`} onClick={() => onSelect(node.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(node.id); } }}><rect width={item.width} height={item.height} rx={item.depth <= 1 ? 5 : 2} />{item.depth === 2 && <line className="dependency-node__accent" x1="1" y1="1" x2="1" y2={item.height - 1} />}<text x="11" y={item.depth === 3 ? 17 : 21}>{node.title.length > titleLimit ? `${node.title.slice(0, titleLimit)}…` : node.title}</text><text x="11" y={item.depth === 3 ? 32 : 41} className="dependency-node__meta">{depthLabels[Math.min(item.depth, 3)]} · {state}</text></g>; })}
    </svg></div><div className="dependency-graph__summary"><strong>{downstream.size}</strong><span>个下游章节将在修改后同步</span><small>当前：{tree.nodes[selectedId]?.title}</small></div>
  </div>;
}

export function BasisPage({ tree, basis, facts, evidence, selectedNodeId, onSelectNode, onContinue, maxAvailableStage, resetFeedback, onReset, onNavigate, draftTitle, draftSummary, editing, propagation, onStartEdit, onCancelEdit, onTitleChange, onSummaryChange, onSave }: { tree: DocumentTreeType; basis: GenerationBasis; facts: TenderFact[]; evidence: EvidenceItem[]; selectedNodeId: string; onSelectNode: (id: string) => void; onContinue: () => void; maxAvailableStage: Stage; resetFeedback?: ActionFeedback; onReset: () => void; onNavigate: (stage: Stage) => void; draftTitle: string; draftSummary: string; editing: boolean; propagation: PropagationState; onStartEdit: () => void; onCancelEdit: () => void; onTitleChange: (value: string) => void; onSummaryChange: (value: string) => void; onSave: () => void }) {
  const node = tree.nodes[selectedNodeId] ?? tree.nodes[tree.rootId];
  const matchedEvidence = evidence.filter((item) => node.evidenceIds.includes(item.id));
  const impactCount = getDownstreamNodeIds(node.id).length;
  const treePanel = <section className="panel tree-column basis-tree-panel"><SectionHeading title="Document Tree" description="投标文件结构骨架" /><DocumentTree tree={tree} selectedId={node.id} onSelect={onSelectNode} /></section>;
  const inspector = <aside className="panel binding-column basis-inspector"><SectionHeading title="Node Inspector" description="当前节点可人工修改" />{editing ? <div className="node-edit-form"><label>章节标题<input value={draftTitle} onChange={(event) => onTitleChange(event.target.value)} /></label><label>规划说明<textarea value={draftSummary} onChange={(event) => onSummaryChange(event.target.value)} /></label><div className="surface-actions"><button className="action-button action-button--secondary" onClick={onCancelEdit}>取消</button><button className="action-button action-button--primary" onClick={onSave} disabled={propagation.status === "syncing"}>保存并传播</button></div></div> : <><div className="inspector-title"><strong>{node.title}</strong><StatusBadge status={node.status} /></div><p className="inspector-summary">{node.planningSummary ?? node.content ?? "暂无规划说明"}</p><div className="inspector-meta"><span>关联要求 <strong>{node.requirementIds.length}</strong></span><span>可用证据 <strong>{matchedEvidence.length}</strong></span><span>影响章节 <strong>{impactCount}</strong></span></div><button className="action-button action-button--secondary" onClick={onStartEdit}>人工修改</button></>}<div className="inspector-divider" /><SectionHeading title="Fact Slot" description="关键确定性事实绑定" /><FactSlots slots={node.factSlots} /></aside>;
  return <AppShell stage="basis" title="规划投标书结构" subtitle="将已确认的要求、项目事实和企业证据映射到整本投标文件目录。" workspaceClassName="workspace--basis-graph-app" maxAvailableStage={maxAvailableStage} showReset resetBusy={resetFeedback === "loading"} onReset={onReset} onNavigate={onNavigate} actionBar={<><span>{propagation.status === "syncing" ? "正在将修改传播到依赖章节…" : `当前节点修改后将影响 ${impactCount} 个章节。`}</span><button className="action-button action-button--primary" onClick={onContinue} disabled={propagation.status === "syncing"}>进入重点章节生成</button></>}><DemoNotice /><div className="basis-workspace basis-workspace--graph">{treePanel}<section className="basis-column basis-column--graph"><DependencyGraph tree={tree} selectedId={node.id} onSelect={onSelectNode} propagation={propagation} /></section>{inspector}</div><details className="basis-support-details"><summary><span>生成依据与企业证据</span><small>{node.requirementIds.length} 条要求 · {facts.length} 项事实 · {matchedEvidence.length} 份证据</small></summary><div className="basis-support-panel"><div><SectionHeading title="Generation Basis" description={`当前节点：${node.title}`} /><BasisPanel basis={basis} requirementsCount={node.requirementIds.length} factsCount={facts.length} evidenceCount={matchedEvidence.length} /></div><div><SectionHeading title="Evidence" description="当前节点允许引用的企业证据" />{matchedEvidence.map((item) => <EvidenceCard key={item.id} evidence={item} />)}</div></div></details></AppShell>;
}
