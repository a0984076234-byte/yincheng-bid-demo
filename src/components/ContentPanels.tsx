import type { DocumentNode, DocumentTree as DocumentTreeType, EvidenceItem, FactSlot, GenerationBasis, TenderFact } from "../domain/types";
import { StatusBadge } from "./UiPrimitives";

export function FactCard({ fact }: { fact: TenderFact }) {
  return <div className="fact-row"><div><span>{fact.label}</span><strong>{fact.value}</strong></div><div><small>{fact.sourcePage ? `第 ${fact.sourcePage} 页` : "人工录入"}</small><StatusBadge status={fact.confirmed ? "confirmed" : "review_required"} /></div></div>;
}

export function EvidenceCard({ evidence }: { evidence: EvidenceItem }) {
  const matchPercent = Math.round(evidence.matchScore * 100);
  return <article className="evidence-card"><div className="evidence-card__head"><span>{evidence.type}</span><StatusBadge status={evidence.status} /></div><h3>{evidence.title}</h3><p>{evidence.description}</p><footer><span>{evidence.sourceFile}{evidence.sourcePage ? ` · 第 ${evidence.sourcePage} 页` : ""}</span><strong>{matchPercent}% 匹配</strong></footer></article>;
}

export function DocumentTree({ tree, selectedId, onSelect }: { tree: DocumentTreeType; selectedId?: string; onSelect: (id: string) => void }) {
  const renderNode = (id: string, depth = 0): React.ReactNode => {
    const node = tree.nodes[id];
    if (!node) return null;
    return <li key={id}><button type="button" title={node.title} aria-label={`选择章节：${node.title}`} className={selectedId === id ? "is-selected" : ""} style={{ paddingLeft: `${10 + Math.min(depth, 3) * 12}px` }} onClick={() => onSelect(id)}><span aria-hidden="true">{node.children.length ? "▾" : "·"}</span><span className="document-tree__label">{node.title}</span><StatusBadge status={node.status} /></button>{node.children.length > 0 && <ul>{node.children.map((child) => renderNode(child, depth + 1))}</ul>}</li>;
  };
  return <div className="document-tree"><ul>{renderNode(tree.rootId)}</ul></div>;
}

export function BasisPanel({ basis, requirementsCount, factsCount, evidenceCount }: { basis: GenerationBasis; requirementsCount: number; factsCount: number; evidenceCount: number }) {
  return <div className="basis-panel"><div className="basis-metrics"><div><strong>{requirementsCount}</strong><span>关联要求</span></div><div><strong>{factsCount}</strong><span>项目事实</span></div><div><strong>{evidenceCount}</strong><span>可用证据</span></div></div><dl><div><dt>历史标书参考</dt><dd>{basis.historicalBidReference ?? "未指定"}</dd></div><div><dt>允许知识源</dt><dd>{basis.allowedKnowledgeSources.map((item) => <span key={item}>{item}</span>)}</dd></div><div><dt>全局约束</dt><dd>{basis.globalConstraints.map((item) => <span key={item}>{item}</span>)}</dd></div><div className="basis-panel__excluded"><dt>禁止使用来源</dt><dd>{basis.excludedSources.map((item) => <span key={item}>{item}</span>)}</dd></div></dl></div>;
}

export function FactSlots({ slots }: { slots: FactSlot[] }) {
  return <div className="fact-slots">{slots.map((slot) => <div key={slot.id}><span>{slot.label}</span><strong>{slot.value}</strong><StatusBadge status={slot.status} /></div>)}</div>;
}

export function DraftEditor({ node, value, onChange, readOnly }: { node: DocumentNode; value: string; onChange: (value: string) => void; readOnly?: boolean }) {
  return <div className="draft-editor"><header><div><h2>{node.title}</h2><p>节点 {node.id} · 已关联 {node.requirementIds.length} 条要求、{node.evidenceIds.length} 份证据</p></div><StatusBadge status={node.status} /></header><textarea aria-label="章节正文" value={value} onChange={(event) => onChange(event.target.value)} readOnly={readOnly} /><footer><span>{value.length.toLocaleString("zh-CN")} 字符</span><span>{readOnly ? "预览模式" : "编辑模式"}</span></footer></div>;
}
