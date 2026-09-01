import type { DocumentTree as DocumentTreeType, EvidenceItem, GenerationBasis, Stage, TenderFact } from "../domain/types";
import type { ActionFeedback } from "../components";
import { AppShell } from "../layouts/AppShell";
import { BasisPanel, DemoNotice, DocumentTree, EvidenceCard, FactSlots, SectionHeading } from "../components";

export function BasisPage({ tree, basis, facts, evidence, selectedNodeId, onSelectNode, onContinue, maxAvailableStage, resetFeedback, onReset, onNavigate }: { tree: DocumentTreeType; basis: GenerationBasis; facts: TenderFact[]; evidence: EvidenceItem[]; selectedNodeId: string; onSelectNode: (id: string) => void; onContinue: () => void; maxAvailableStage: Stage; resetFeedback?: ActionFeedback; onReset: () => void; onNavigate: (stage: Stage) => void }) {
  const node = tree.nodes[selectedNodeId] ?? tree.nodes[tree.rootId];
  const matchedEvidence = evidence.filter((item) => node.evidenceIds.includes(item.id));
  return <AppShell stage="basis" title="规划投标书结构" subtitle="将已确认的要求、项目事实和企业证据映射到整本投标文件目录。" maxAvailableStage={maxAvailableStage} showReset resetBusy={resetFeedback === "loading"} onReset={onReset} onNavigate={onNavigate} actionBar={<><span>当前节点已绑定 {node.requirementIds.length} 条要求与 {matchedEvidence.length} 份证据。</span><button className="action-button action-button--primary" onClick={onContinue}>进入重点章节生成</button></>}>
    <DemoNotice />
    <div className="basis-workspace"><section className="panel tree-column"><SectionHeading title="Document Tree" description="投标文件结构骨架" /><DocumentTree tree={tree} selectedId={node.id} onSelect={onSelectNode} /></section><section className="panel basis-column"><SectionHeading title="Generation Basis" description={`当前节点：${node.title}`} /><BasisPanel basis={basis} requirementsCount={node.requirementIds.length} factsCount={facts.length} evidenceCount={matchedEvidence.length} /><SectionHeading title="Evidence" description="当前节点允许引用的企业证据" />{matchedEvidence.map((item) => <EvidenceCard key={item.id} evidence={item} />)}</section><aside className="panel binding-column"><SectionHeading title="Fact Slot" description="关键确定性事实绑定" /><FactSlots slots={node.factSlots} /><div className="binding-note"><strong>确定性数据保护</strong><p>人员、数字、日期和承诺不会由模型自由编造；待确认字段将进入 Validator。</p></div></aside></div>
  </AppShell>;
}
