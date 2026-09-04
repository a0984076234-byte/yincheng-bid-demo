import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { DocumentDependency, DocumentNode, DocumentTree as DocumentTreeType, EvidenceItem, GenerationBasis, Stage, TenderFact } from "../domain/types";
import type { ActionFeedback } from "../components";
import { AppShell } from "../layouts/AppShell";
import { BasisPanel, DemoNotice, DocumentTree, EvidenceCard, FactSlots, SectionHeading, StatusBadge } from "../components";
import { demoDocumentDependencies, getDownstreamNodeIds, getNodeDependencies, getNodeRelationContext } from "../data/dependencies";

type PropagationState = { status: "idle" | "syncing" | "completed"; nodeIds?: string[]; sourceId?: string; downstreamIds: string[]; upstreamIds: string[]; activeLayer: string[]; syncedIds: string[]; layerIndex: number };
type GraphMode = "global" | "impact";
type LayoutNode = { node: DocumentNode; depth: number; x: number; y: number; width: number; height: number };
type RailSide = "left" | "right";

const depthLabels = ["整本文件", "一级章节", "二级章节", "三级节点"];
const depthSizes = [{ width: 152, height: 60 }, { width: 188, height: 56 }, { width: 176, height: 50 }, { width: 158, height: 42 }];
const dependencyKindLabels: Record<DocumentDependency["kind"], string> = { structure: "结构影响", content: "内容同步", fact: "事实约束", commitment: "服务承诺" };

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
  const widestNode = Math.max(...Array.from(positions.values(), (item) => item.x + item.width));
  return { positions, width: widestNode + 42, height: Math.max(610, top * 2 + Math.max(leafIndex - 1, 0) * rowGap) };
}

function edgePath(from: LayoutNode, to: LayoutNode, lane = 0) {
  const x1 = from.x + from.width;
  const y1 = from.y + from.height / 2;
  const x2 = to.x;
  const y2 = to.y + to.height / 2;
  const mid = x1 + Math.max(28, (x2 - x1) * .5) + lane;
  return `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`;
}

function edgeMidpoint(from: LayoutNode, to: LayoutNode, lane = 0) {
  return { x: from.x + from.width + Math.max(28, (to.x - from.x - from.width) * .5) + lane, y: from.y + from.height / 2 };
}

function DependencyGraph({ tree, selectedId, onSelect, propagation }: { tree: DocumentTreeType; selectedId: string; onSelect: (id: string) => void; propagation: PropagationState }) {
  const [mode, setMode] = useState<GraphMode>("impact");
  const canvasRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => buildTreeLayout(tree), [tree]);
  const context = useMemo(() => getNodeRelationContext(selectedId, tree), [selectedId, tree]);
  const downstream = useMemo(() => new Set(context.businessDownstream), [context.businessDownstream]);
  const upstream = useMemo(() => new Set(context.businessUpstream), [context.businessUpstream]);
  const structuralContext = useMemo(() => new Set([selectedId, ...context.ancestors, ...context.children, ...context.siblings]), [context.ancestors, context.children, context.siblings, selectedId]);

  const focusSelected = () => {
    const canvas = canvasRef.current;
    const point = layout.positions.get(selectedId);
    if (!canvas || !point) return;
    canvas.scrollTo({ left: Math.max(0, point.x - canvas.clientWidth * .35), top: Math.max(0, point.y - canvas.clientHeight * .42), behavior: "smooth" });
  };
  useEffect(focusSelected, [selectedId, mode]);
  useEffect(() => { setMode("impact"); }, [selectedId]);

  const dependencyDirection = (edge: DocumentDependency) => {
    const isDownstream = (edge.sourceId === selectedId || downstream.has(edge.sourceId)) && downstream.has(edge.targetId);
    if (isDownstream) return "downstream";
    const isUpstream = upstream.has(edge.sourceId) && (edge.targetId === selectedId || upstream.has(edge.targetId));
    return isUpstream ? "upstream" : "unrelated";
  };

  useEffect(() => {
    if (propagation.status === "syncing") setMode("impact");
  }, [propagation.status, propagation.sourceId]);

  return <div className="dependency-graph" aria-label="章节依赖传播图">
    <div className="dependency-graph__header"><div><span className="panel-kicker">DOCUMENT MAP</span><h2>投标书结构与依赖传播</h2><p>实线表示目录层级，虚线箭头表示修改传播方向。</p></div><div className="dependency-graph__tools"><button className={mode === "global" ? "is-active" : ""} onClick={() => setMode("global")}>全局结构</button><button className={mode === "impact" ? "is-active" : ""} onClick={() => setMode("impact")}>影响范围</button><button onClick={focusSelected}>适配画布</button></div></div>
    <div className="dependency-legend"><span><i className="legend-line legend-line--tree" />结构层级</span><span><i className="legend-line legend-line--dependency" />修改传播</span><span><i className="legend-dot legend-dot--current" />当前</span><span><i className="legend-dot legend-dot--impact" />需同步</span><span><i className="legend-dot legend-dot--upstream" />上游依据</span></div>
    <div ref={canvasRef} className="dependency-graph__canvas"><svg width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label="从左到右排列的投标文件层级与依赖图"><defs><marker id="dependency-arrow-down" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L12,6 L0,12 z" fill="#c27739" /></marker><marker id="dependency-arrow-up" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L12,6 L0,12 z" fill="#4c8587" /></marker><marker id="dependency-arrow-neutral" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L10,5 L0,10 z" fill="#718892" /></marker><filter id="dependency-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <g className="graph-column-labels"><text x="42" y="20">整本文件</text><text x="334" y="20">一级章节</text><text x="626" y="20">二级章节</text><text x="918" y="20">三级节点</text></g>
      {Array.from(layout.positions.values()).flatMap((from) => from.node.children.map((childId) => { const to = layout.positions.get(childId); const related = structuralContext.has(from.node.id) && structuralContext.has(childId); return to ? <path key={`tree-${from.node.id}-${childId}`} className={`tree-edge ${related ? "is-related" : mode === "impact" ? "is-dimmed" : ""}`} d={edgePath(from, to)} /> : null; }))}
      {demoDocumentDependencies.map((edge, index) => { const from = layout.positions.get(edge.sourceId); const to = layout.positions.get(edge.targetId); if (!from || !to) return null; const direction = dependencyDirection(edge); const lane = ((index % 5) - 2) * 7; const flowing = direction === "downstream" && propagation.status === "syncing" && (propagation.activeLayer.includes(edge.targetId) || propagation.syncedIds.includes(edge.sourceId)); const direct = edge.sourceId === selectedId || edge.targetId === selectedId; const marker = direction === "downstream" ? "url(#dependency-arrow-down)" : direction === "upstream" ? "url(#dependency-arrow-up)" : "url(#dependency-arrow-neutral)"; const midpoint = edgeMidpoint(from, to, lane); return <g key={edge.id}><path className={`dependency-edge dependency-edge--${direction} ${mode === "impact" && direction === "unrelated" ? "is-hidden" : ""} ${flowing ? "is-flowing" : ""}`} d={edgePath(from, to, lane)} markerEnd={marker} />{flowing && <path className="dependency-edge__glow" d={edgePath(from, to, lane)} markerEnd={marker} filter="url(#dependency-glow)" />} {(mode === "impact" && direct && direction !== "unrelated") && <text className={`dependency-edge__label dependency-edge__label--${direction}`} x={midpoint.x} y={midpoint.y - 7}>{dependencyKindLabels[edge.kind]}</text>}</g>; })}
      {Array.from(layout.positions.values()).map((item) => { const node = item.node; const syncing = propagation.activeLayer.includes(node.id); const synced = propagation.syncedIds.includes(node.id); const state = syncing ? "同步中" : synced ? "已同步" : node.revisionStatus === "manually_edited" ? "人工修改" : node.revisionStatus === "auto_synced" ? "自动同步" : "已规划"; const semantic = [node.id === selectedId ? "is-current" : "", downstream.has(node.id) ? "is-impact" : "", upstream.has(node.id) ? "is-upstream" : "", context.ancestors.includes(node.id) ? "is-ancestor" : "", context.children.includes(node.id) ? "is-child" : "", context.siblings.includes(node.id) ? "is-sibling" : "", mode === "impact" && node.id !== selectedId && !downstream.has(node.id) && !upstream.has(node.id) && !structuralContext.has(node.id) ? "is-dimmed" : ""].filter(Boolean).join(" "); const titleLimit = item.depth <= 1 ? 14 : item.depth === 2 ? 13 : 11; return <g key={node.id} className={`dependency-node dependency-node--depth-${item.depth} ${semantic} ${syncing ? "is-syncing" : ""} ${synced ? "is-synced" : ""}`} transform={`translate(${item.x},${item.y})`} role="button" tabIndex={0} aria-label={`选择${depthLabels[Math.min(item.depth, 3)]} ${node.title}，状态${state}`} onClick={() => onSelect(node.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(node.id); } }}><title>{node.title} · {state}</title><rect width={item.width} height={item.height} rx={item.depth <= 1 ? 5 : 2} />{item.depth === 2 && <line className="dependency-node__accent" x1="1" y1="1" x2="1" y2={item.height - 1} />}<text x="11" y={item.depth === 3 ? 17 : 21}>{node.title.length > titleLimit ? `${node.title.slice(0, titleLimit)}…` : node.title}</text><text x="11" y={item.depth === 3 ? 32 : 41} className="dependency-node__meta">{depthLabels[Math.min(item.depth, 3)]} · {state}</text></g>; })}
    </svg></div><div className="dependency-graph__summary dependency-graph__summary--relations"><div><strong>{upstream.size}</strong><span>上游依据</span></div><div><strong>{downstream.size}</strong><span>下游影响</span></div><div><strong>{Math.max(0, structuralContext.size - 1)}</strong><span>结构关联</span></div><small>当前：{tree.nodes[selectedId]?.title}</small></div>
  </div>;
}

export function BasisPage({ tree, basis, facts, evidence, selectedNodeId, onSelectNode, onContinue, maxAvailableStage, resetFeedback, onReset, onNavigate, draftTitle, draftSummary, editing, propagation, onStartEdit, onCancelEdit, onTitleChange, onSummaryChange, onSave }: { tree: DocumentTreeType; basis: GenerationBasis; facts: TenderFact[]; evidence: EvidenceItem[]; selectedNodeId: string; onSelectNode: (id: string) => void; onContinue: () => void; maxAvailableStage: Stage; resetFeedback?: ActionFeedback; onReset: () => void; onNavigate: (stage: Stage) => void; draftTitle: string; draftSummary: string; editing: boolean; propagation: PropagationState; onStartEdit: () => void; onCancelEdit: () => void; onTitleChange: (value: string) => void; onSummaryChange: (value: string) => void; onSave: () => void }) {
  const [railWidths, setRailWidths] = useState(() => {
    try {
      const saved = window.sessionStorage.getItem("basis-rail-widths");
      return saved ? JSON.parse(saved) as { left: number; right: number } : { left: 228, right: 268 };
    } catch { return { left: 228, right: 268 }; }
  });
  const dragRef = useRef<{ side: RailSide; startX: number; startWidth: number }>();
  useEffect(() => { window.sessionStorage.setItem("basis-rail-widths", JSON.stringify(railWidths)); }, [railWidths]);
  useEffect(() => {
    const onMove = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const delta = event.clientX - drag.startX;
      const limits = drag.side === "left" ? [190, 330] : [230, 380];
      const next = Math.max(limits[0], Math.min(limits[1], drag.startWidth + (drag.side === "left" ? delta : -delta)));
      setRailWidths((current) => ({ ...current, [drag.side]: next }));
    };
    const onUp = () => { dragRef.current = undefined; document.body.classList.remove("is-resizing-basis-rail"); };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
  }, []);
  const resizeRail = (side: RailSide, event: ReactPointerEvent<HTMLDivElement>) => { dragRef.current = { side, startX: event.clientX, startWidth: railWidths[side] }; event.currentTarget.setPointerCapture?.(event.pointerId); document.body.classList.add("is-resizing-basis-rail"); };
  const nudgeRail = (side: RailSide, event: KeyboardEvent<HTMLDivElement>) => { const limits = side === "left" ? [190, 330] : [230, 380]; let next = railWidths[side]; if (event.key === "ArrowLeft") next += side === "left" ? -8 : 8; if (event.key === "ArrowRight") next += side === "left" ? 8 : -8; if (event.key === "Home") next = limits[0]; if (event.key === "End") next = limits[1]; if (next !== railWidths[side]) { event.preventDefault(); setRailWidths((current) => ({ ...current, [side]: Math.max(limits[0], Math.min(limits[1], next)) })); } };
  const railStyle = { "--basis-left-rail": `${railWidths.left}px`, "--basis-right-rail": `${railWidths.right}px` } as CSSProperties;
  const node = tree.nodes[selectedNodeId] ?? tree.nodes[tree.rootId];
  const matchedEvidence = evidence.filter((item) => node.evidenceIds.includes(item.id));
  const relationContext = getNodeRelationContext(node.id, tree);
  const directDependencies = getNodeDependencies(node.id, tree);
  const impactCount = relationContext.businessDownstream.length;
  const structuralCount = new Set([...relationContext.ancestors, ...relationContext.children, ...relationContext.siblings]).size;
  const relationTitle = (id: string) => tree.nodes[id]?.title ?? id;
  const resizeHandle = (side: RailSide) => <div className={`basis-rail-resizer basis-rail-resizer--${side}`} role="separator" tabIndex={0} aria-label={`${side === "left" ? "左侧文档树" : "右侧节点检查器"}宽度调整`} aria-valuemin={side === "left" ? 190 : 230} aria-valuemax={side === "left" ? 330 : 380} aria-valuenow={railWidths[side]} onPointerDown={(event) => resizeRail(side, event)} onKeyDown={(event) => nudgeRail(side, event)} />;
  const treePanel = <div className="basis-panel-shell basis-panel-shell--left"><section className="panel tree-column basis-tree-panel"><SectionHeading title="Document Tree" description="投标文件结构骨架" /><DocumentTree tree={tree} selectedId={node.id} onSelect={onSelectNode} /></section>{resizeHandle("left")}</div>;
  const inspector = <div className="basis-panel-shell basis-panel-shell--right"><aside className="panel binding-column basis-inspector"><SectionHeading title="Node Inspector" description="当前节点可人工修改" />{editing ? <div className="node-edit-form"><label>章节标题<input value={draftTitle} onChange={(event) => onTitleChange(event.target.value)} /></label><label>规划说明<textarea value={draftSummary} onChange={(event) => onSummaryChange(event.target.value)} /></label><div className="surface-actions"><button className="action-button action-button--secondary" onClick={onCancelEdit}>取消</button><button className="action-button action-button--primary" onClick={onSave} disabled={propagation.status === "syncing"}>保存并传播</button></div></div> : <><div className="inspector-title"><strong>{node.title}</strong><StatusBadge status={node.status} /></div><p className="inspector-summary">{node.planningSummary ?? node.content ?? "暂无规划说明"}</p><div className="inspector-meta"><span>关联要求 <strong>{node.requirementIds.length}</strong></span><span>可用证据 <strong>{matchedEvidence.length}</strong></span><span>下游影响 <strong>{impactCount}</strong></span></div><button className="action-button action-button--secondary" onClick={onStartEdit}>人工修改</button></>}<div className="inspector-divider" /><section className="node-relations"><SectionHeading title="节点关系" description="目录定位与固定传播规则" /><div className="node-relations__grid"><span>所属父章节<strong>{relationContext.parentId ? relationTitle(relationContext.parentId) : "顶级目录"}</strong></span><span>同级章节<strong>{relationContext.siblings.length}</strong></span><span>上游依据<strong>{relationContext.businessUpstream.length}</strong></span><span>下游影响<strong>{relationContext.businessDownstream.length}</strong></span></div><div className="node-relations__list"><strong>上游依据</strong>{relationContext.businessUpstream.length ? relationContext.businessUpstream.map((id) => <span key={id}>{relationTitle(id)}</span>) : <span>无业务上游约束</span>}<strong>下游影响</strong>{relationContext.businessDownstream.length ? relationContext.businessDownstream.map((id) => <span key={id}>{relationTitle(id)}</span>) : <span>无下游传播章节，可独立修改</span>}<strong>直接依赖</strong>{directDependencies.length ? directDependencies.map((edge) => <span key={edge.id}>{dependencyKindLabels[edge.kind]}：{edge.reason}</span>) : <span>当前节点没有直接传播边</span>}</div></section><div className="inspector-divider" /><SectionHeading title="Fact Slot" description="关键确定性事实绑定" /><FactSlots slots={node.factSlots} />{propagation.status === "completed" && <div className="propagation-callout"><strong>已完成传播</strong><span>源节点：{node.title}</span><span>影响章节：{propagation.downstreamIds.length} · 同步层级：{Math.max(0, propagation.layerIndex + 1)}</span><small>脱敏规则驱动演示</small></div>}</aside>{resizeHandle("right")}</div>;
  return <AppShell stage="basis" title="规划投标书结构" subtitle="将已确认的要求、项目事实和企业证据映射到整本投标文件目录。" workspaceClassName="workspace--basis-graph-app" maxAvailableStage={maxAvailableStage} showReset resetBusy={resetFeedback === "loading"} onReset={onReset} onNavigate={onNavigate} actionBar={<><span>{propagation.status === "syncing" ? "正在将修改传播到依赖章节…" : `当前节点修改后将影响 ${impactCount} 个章节。`}</span><button className="action-button action-button--primary" onClick={onContinue} disabled={propagation.status === "syncing"}>进入重点章节生成</button></>}><DemoNotice /><div className="basis-workspace basis-workspace--graph" style={railStyle}>{treePanel}<section className="basis-column basis-column--graph"><DependencyGraph tree={tree} selectedId={node.id} onSelect={onSelectNode} propagation={propagation} /></section>{inspector}</div><details className="basis-support-details"><summary><span>生成依据与企业证据</span><small>{node.requirementIds.length} 条要求 · {facts.length} 项事实 · {matchedEvidence.length} 份证据</small></summary><div className="basis-support-panel"><div><SectionHeading title="Generation Basis" description={`当前节点：${node.title}`} /><BasisPanel basis={basis} requirementsCount={node.requirementIds.length} factsCount={facts.length} evidenceCount={matchedEvidence.length} /></div><div><SectionHeading title="Evidence" description="当前节点允许引用的企业证据" />{matchedEvidence.map((item) => <EvidenceCard key={item.id} evidence={item} />)}</div></div></details></AppShell>;
}
