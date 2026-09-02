import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GateRecord, RequirementItem, Stage, TenderFact } from "../domain/types";
import { confirmKnowledgeTree, confirmProjectTree, confirmSourceBlocks, type ConfirmTreeItem, type SourceDocumentBlock } from "../data/confirmData";
import { AppShell } from "../layouts/AppShell";
import { ActionButton, DetailDrawer, StatusBadge, type ActionFeedback } from "../components";

function TreeBranch({
  items,
  selectedId,
  onSelect,
  depth = 0,
}: {
  items: ConfirmTreeItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  depth?: number;
}) {
  return (
    <ul className="confirm-tree__list">
      {items.map((item) => {
        const hasChildren = Boolean(item.children?.length);
        return (
          <li key={item.id}>
            <button
              type="button"
              role="treeitem"
              aria-expanded={hasChildren ? true : undefined}
              className={`confirm-tree__item ${selectedId === item.id ? "is-selected" : ""} ${item.kind === "file" ? "is-file" : "is-folder"}`}
              style={{ paddingLeft: `${10 + depth * 12}px` }}
              onClick={() => onSelect(item.id)}
            >
              <span className="confirm-tree__icon" aria-hidden="true">{hasChildren ? "▾" : item.kind === "file" ? "·" : ""}</span>
              <span className="confirm-tree__label">{item.label}</span>
            </button>
            {hasChildren && <TreeBranch items={item.children ?? []} selectedId={selectedId} onSelect={onSelect} depth={depth + 1} />}
          </li>
        );
      })}
    </ul>
  );
}

function FileTree({
  title,
  items,
  selectedId,
  onSelect,
}: {
  title: string;
  items: ConfirmTreeItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="confirm-side-panel" aria-label={title}>
      <header className="confirm-side-panel__header">
        <span className="confirm-panel-kicker">{title === "项目文件树" ? "PROJECT" : "KNOWLEDGE"}</span>
        <h2>{title}</h2>
        <p>只读演示目录</p>
      </header>
      <div className="confirm-tree" role="tree" aria-label={title}>
        <TreeBranch items={items} selectedId={selectedId} onSelect={onSelect} />
      </div>
    </section>
  );
}

function findBlockForId(id: string, blocks: SourceDocumentBlock[], kind: "requirement" | "fact") {
  return blocks.find((block) => kind === "requirement"
    ? block.relatedRequirementIds.includes(id)
    : block.relatedFactIds.includes(id));
}

export function ConfirmPage({
  facts,
  requirements,
  gate,
  feedback,
  maxAvailableStage,
  resetFeedback,
  selectedRequirementId,
  onSelectRequirement,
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
  selectedRequirementId?: string;
  onSelectRequirement: (id: string) => void;
  onConfirm: () => void;
  onReset: () => void;
  onNavigate: (stage: Stage) => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedTreeId, setSelectedTreeId] = useState("tender-file");
  const [selectedKnowledgeId, setSelectedKnowledgeId] = useState("policy-emergency");
  const [activeBlockId, setActiveBlockId] = useState<string>();
  const [showUnused, setShowUnused] = useState(false);
  const [unusedIndex, setUnusedIndex] = useState(-1);
  const [locationMessage, setLocationMessage] = useState("已选中默认响应要求，可点击右侧条目回溯原文。");
  const highlightTimerRef = useRef<number>();
  const sourcePanelRef = useRef<HTMLDivElement>(null);
  const approved = gate.status === "APPROVED";
  const selectedRequirement = requirements.find((item) => item.id === selectedRequirementId) ?? requirements[0];
  const unusedBlocks = useMemo(() => confirmSourceBlocks.filter((block) => !block.used), []);

  const clearHighlightTimer = useCallback(() => {
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = undefined;
    }
  }, []);

  const locateBlock = useCallback((blockId: string, message: string) => {
    clearHighlightTimer();
    setActiveBlockId(blockId);
    setLocationMessage(message);
    window.requestAnimationFrame(() => {
      const element = document.getElementById(blockId);
      if (!element || !sourcePanelRef.current) return;
      const container = sourcePanelRef.current;
      const targetTop = element.offsetTop - (container.clientHeight - element.offsetHeight) / 2;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
    });
    highlightTimerRef.current = window.setTimeout(() => {
      setActiveBlockId(undefined);
    }, 1_200);
  }, [clearHighlightTimer]);

  useEffect(() => () => clearHighlightTimer(), [clearHighlightTimer]);

  const handleRequirementSelect = (item: RequirementItem) => {
    onSelectRequirement(item.id);
    const block = findBlockForId(item.id, confirmSourceBlocks, "requirement");
    if (block) {
      locateBlock(block.id, `已定位第 ${block.page} 页：${block.section}`);
    }
  };

  const handleFactSelect = (fact: TenderFact) => {
    const block = findBlockForId(fact.id, confirmSourceBlocks, "fact");
    setDrawerOpen(false);
    if (block) {
      locateBlock(block.id, `已定位第 ${block.page} 页：${block.section}`);
    }
  };

  const navigateUnused = (direction: 1 | -1) => {
    if (!unusedBlocks.length) return;
    const nextIndex = unusedIndex < 0
      ? direction === 1 ? 0 : unusedBlocks.length - 1
      : (unusedIndex + direction + unusedBlocks.length) % unusedBlocks.length;
    const block = unusedBlocks[nextIndex];
    setUnusedIndex(nextIndex);
    locateBlock(block.id, `未使用原文第 ${block.page} 页：${block.section}`);
  };

  return (
    <AppShell
      stage="confirm"
      title="确认要求与事实"
      subtitle="对照招标原文确认系统提取结果，确认后才会开始规划投标书结构。"
      maxAvailableStage={maxAvailableStage}
      workspaceClassName="workspace--confirm-edge"
      showReset
      resetBusy={resetFeedback === "loading"}
      onReset={onReset}
      onNavigate={onNavigate}
    >
      <section className="confirm-review-workspace" aria-label="招标书原文对照审核工作台">
        <FileTree title="项目文件树" items={confirmProjectTree} selectedId={selectedTreeId} onSelect={setSelectedTreeId} />

        <section className="source-document-panel" aria-label="脱敏模拟招标原文">
          <header className="source-document__header">
            <div>
              <span className="confirm-panel-kicker">SOURCE DOCUMENT</span>
              <h2><span className="pdf-file-badge">PDF</span>招标文件（演示脱敏）.pdf</h2>
              <p>PDF · 脱敏演示原文 · 当前仅用于回溯展示</p>
            </div>
            <span className="source-document__page-count">脱敏演示 PDF</span>
          </header>
          <div className="source-document" ref={sourcePanelRef}>
            <div className="pdf-viewer-strip"><span>脱敏演示原文</span><span>所有项目名称、编号、日期与人员信息均为预置演示数据</span></div>
            {confirmSourceBlocks.map((block, index) => (
              <article
                id={block.id}
                key={block.id}
                data-page={block.page}
                className={`source-block ${activeBlockId === block.id ? "is-active" : ""} ${showUnused && !block.used ? "is-unused" : ""}`}
              >
                <div className="pdf-page__running-head"><span>某大型综合物业服务项目（演示）</span><span>招标文件（演示脱敏）</span></div>
                <div className="source-block__meta"><span>第 {block.page} 页</span><span>{block.section}</span>{!block.used && <em>未使用</em>}</div>
                <p>{block.text}</p>
                <div className="pdf-page__footer"><span>脱敏演示原文</span><span>{index + 1} / {confirmSourceBlocks.length}</span></div>
              </article>
            ))}
          </div>
          <p className="source-location" aria-live="polite">{locationMessage}</p>
        </section>

        <section className="review-panel" aria-label="Requirements 审核区">
          <header className="review-panel__header">
            <div>
              <span className="confirm-panel-kicker">REQUIREMENTS</span>
              <h2>招标要求台账</h2>
              <p>点击任一要求，回溯至招标原文对应位置。</p>
            </div>
            <StatusBadge status={approved ? "APPROVED" : "REVIEW_REQUIRED"} />
          </header>
          <div className="review-requirement-list">
            {requirements.map((item, index) => (
              <button
                type="button"
                key={item.id}
                className={`review-requirement ${selectedRequirement?.id === item.id ? "is-selected" : ""}`}
                onClick={() => handleRequirementSelect(item)}
              >
                <span className="review-requirement__index">{String(index + 1).padStart(2, "0")}</span>
                <span className="review-requirement__body"><strong>{item.title}</strong><span>{item.normalizedText}</span></span>
                <span className="review-requirement__meta"><small>第 {item.sourcePage} 页</small><StatusBadge status={item.status} /></span>
              </button>
            ))}
          </div>
          <div className="review-panel__footer">
            <div className="review-toolbar">
              <button type="button" className={`review-tool-button ${showUnused ? "is-on" : ""}`} aria-pressed={showUnused} onClick={() => { setShowUnused((value) => !value); setUnusedIndex(-1); }}>
                <span className="review-tool-button__mark" aria-hidden="true">{showUnused ? "●" : "○"}</span>
                高亮显示文中未被使用部分
              </button>
              <div className="review-toolbar__nav">
                <button type="button" className="review-tool-button review-tool-button--compact" aria-label="定位上一处未使用原文" disabled={!unusedBlocks.length} onClick={() => navigateUnused(-1)}>上一处</button>
                <button type="button" className="review-tool-button review-tool-button--compact" aria-label="定位下一处未使用原文" disabled={!unusedBlocks.length} onClick={() => navigateUnused(1)}>下一处</button>
              </div>
            </div>
            <div className="review-actions">
              <ActionButton variant="secondary" onClick={() => setDrawerOpen(true)}>查看解析依据</ActionButton>
              <ActionButton feedback={feedback} disabled={approved} onClick={onConfirm}>{approved ? "要求与事实已确认" : "全部审核无误，下一步"}</ActionButton>
            </div>
          </div>
        </section>

        <FileTree title="企业知识库" items={confirmKnowledgeTree} selectedId={selectedKnowledgeId} onSelect={setSelectedKnowledgeId} />
      </section>

      <DetailDrawer open={drawerOpen} title="解析依据" description={`${facts.length} 条事实 · ${requirements.length} 条要求 · 点击事实可回溯原文`} onClose={() => setDrawerOpen(false)}>
        <section className="drawer-section">
          <h3>Tender Facts</h3>
          <div className="drawer-list">
            {facts.map((fact) => (
              <button type="button" key={fact.id} className="drawer-row drawer-row--button" onClick={() => handleFactSelect(fact)}>
                <div><span>{fact.label}</span><strong>{fact.value}</strong></div>
                <small>第 {fact.sourcePage ?? "—"} 页</small>
              </button>
            ))}
          </div>
        </section>
        <section className="drawer-section">
          <h3>Requirements</h3>
          <div className="drawer-list">
            {requirements.map((item) => (
              <button type="button" key={item.id} className={`drawer-row drawer-row--button ${selectedRequirement?.id === item.id ? "is-selected" : ""}`} onClick={() => { setDrawerOpen(false); handleRequirementSelect(item); }}>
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
