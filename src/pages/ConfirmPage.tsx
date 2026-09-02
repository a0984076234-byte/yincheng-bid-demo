import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GateRecord, RequirementItem, Stage, TenderFact } from "../domain/types";
import {
  confirmKnowledgeTree,
  confirmProjectTree,
  confirmSourceAnchors,
  confirmSourcePages,
  type ConfirmTreeItem,
  type SourceDocumentContent,
  type SourceDocumentPage,
  type SourceDocumentSegment,
  type SourceDocumentTableRow,
} from "../data/confirmData";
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
  variant,
  items,
  selectedId,
  onSelect,
}: {
  title: string;
  variant: "project" | "knowledge";
  items: ConfirmTreeItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className={`confirm-side-panel confirm-side-panel--${variant}`} aria-label={title}>
      <header className="confirm-side-panel__header">
        <span className="confirm-panel-kicker">{variant === "project" ? "PROJECT" : "KNOWLEDGE"}</span>
        <h2>{title}</h2>
        <p>只读演示目录</p>
      </header>
      <div className="confirm-tree" role="tree" aria-label={title}>
        <TreeBranch items={items} selectedId={selectedId} onSelect={onSelect} />
      </div>
      <footer className="confirm-side-panel__footer">{variant === "project" ? "项目输入文件" : "企业授权知识源"}</footer>
    </section>
  );
}

function SegmentText({
  segments,
  activeAnchorId,
  showUnused,
}: {
  segments: SourceDocumentSegment[];
  activeAnchorId?: string;
  showUnused: boolean;
}) {
  return (
    <>
      {segments.map((item) => {
        const trackable = item.relatedRequirementIds.length > 0 || item.relatedFactIds.length > 0 || !item.used;
        if (!trackable) return <span key={item.id}>{item.text}</span>;
        const className = [
          "source-text-anchor",
          activeAnchorId === item.id ? "is-active" : "",
          showUnused && !item.used ? "is-unused" : "",
        ].filter(Boolean).join(" ");
        return <mark id={item.id} key={item.id} className={className}>{item.text}</mark>;
      })}
    </>
  );
}

function SourceTable({
  rows,
  headers,
  activeAnchorId,
  showUnused,
}: {
  rows: SourceDocumentTableRow[];
  headers?: [string, string];
  activeAnchorId?: string;
  showUnused: boolean;
}) {
  return (
    <table className="pdf-source-table">
      {headers && <thead><tr><th>{headers[0]}</th><th>{headers[1]}</th></tr></thead>}
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <th scope="row">{row.label}</th>
            <td><SegmentText segments={row.segments} activeAnchorId={activeAnchorId} showUnused={showUnused} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SourceContentBlock({
  content,
  activeAnchorId,
  showUnused,
}: {
  content: SourceDocumentContent;
  activeAnchorId?: string;
  showUnused: boolean;
}) {
  if (content.kind === "heading") {
    const HeadingTag = content.level === 1 ? "h3" : "h4";
    return <HeadingTag className={`pdf-source-heading pdf-source-heading--${content.level}`}>{content.text}</HeadingTag>;
  }
  if (content.kind === "table") {
    return <SourceTable rows={content.rows} headers={content.headers} activeAnchorId={activeAnchorId} showUnused={showUnused} />;
  }
  if (content.kind === "notice") {
    return (
      <div className="pdf-source-notice">
        <strong>{content.title}</strong>
        <p><SegmentText segments={content.segments} activeAnchorId={activeAnchorId} showUnused={showUnused} /></p>
      </div>
    );
  }
  return <p className="pdf-source-paragraph"><SegmentText segments={content.segments} activeAnchorId={activeAnchorId} showUnused={showUnused} /></p>;
}

function SourcePage({
  page,
  activeAnchorId,
  showUnused,
}: {
  page: SourceDocumentPage;
  activeAnchorId?: string;
  showUnused: boolean;
}) {
  return (
    <article id={page.id} data-page={page.pageLabel} className={`source-block source-block--${page.layout}`}>
      {page.layout === "cover" ? (
        <div className="pdf-cover">
          <div className="pdf-cover__institution">某高校招标与采购管理中心</div>
          <div className="pdf-cover__category">{page.subtitle}</div>
          <h3>{page.title}</h3>
          <div className="pdf-cover__rule" />
          {page.metadata && <SourceTable rows={page.metadata} activeAnchorId={activeAnchorId} showUnused={showUnused} />}
          <div className="pdf-cover__date">二〇二六年九月</div>
          <span className="pdf-demo-watermark">脱敏演示</span>
        </div>
      ) : page.layout === "toc" ? (
        <div className="pdf-toc">
          <h3>{page.title}</h3>
          <ol>
            {page.tocEntries?.map((entry) => (
              <li key={entry.title}><span>{entry.title}</span><i aria-hidden="true" /><b>{entry.page}</b></li>
            ))}
          </ol>
          <p>本阅读器仅加载与当前解析结果相关的脱敏页，不展示完整招标文件。</p>
        </div>
      ) : (
        <>
          <div className="pdf-page__running-head"><span>某高校校区物业管理综合服务项目（演示）</span><span>公开招标文件</span></div>
          <div className="pdf-page__body">
            {page.content.map((content) => (
              <SourceContentBlock key={content.id} content={content} activeAnchorId={activeAnchorId} showUnused={showUnused} />
            ))}
          </div>
        </>
      )}
      <div className="pdf-page__footer"><span>脱敏演示文件</span><span>{page.page ? `${page.page} / 214` : page.pageLabel}</span></div>
    </article>
  );
}

function findAnchorForId(id: string, kind: "requirement" | "fact") {
  return confirmSourceAnchors.find((anchor) => kind === "requirement"
    ? anchor.relatedRequirementIds.includes(id)
    : anchor.relatedFactIds.includes(id));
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
  const [activeAnchorId, setActiveAnchorId] = useState<string>();
  const [showUnused, setShowUnused] = useState(false);
  const [unusedIndex, setUnusedIndex] = useState(-1);
  const [locationMessage, setLocationMessage] = useState("已选中默认响应要求，可点击右侧条目回溯原文。");
  const highlightTimerRef = useRef<number>();
  const sourcePanelRef = useRef<HTMLDivElement>(null);
  const approved = gate.status === "APPROVED";
  const selectedRequirement = requirements.find((item) => item.id === selectedRequirementId) ?? requirements[0];
  const unusedAnchors = useMemo(() => confirmSourceAnchors.filter((anchor) => !anchor.used), []);

  const clearHighlightTimer = useCallback(() => {
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = undefined;
    }
  }, []);

  const locateAnchor = useCallback((anchorId: string, message: string) => {
    clearHighlightTimer();
    setActiveAnchorId(anchorId);
    setLocationMessage(message);
    window.requestAnimationFrame(() => {
      const element = document.getElementById(anchorId);
      const container = sourcePanelRef.current;
      if (!element || !container) return;
      const containerRect = container.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();
      const relativeTop = elementRect.top - containerRect.top;
      const targetTop = container.scrollTop + relativeTop - container.clientHeight * 0.3;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: "auto" });
    });
    highlightTimerRef.current = window.setTimeout(() => setActiveAnchorId(undefined), 1_200);
  }, [clearHighlightTimer]);

  useEffect(() => () => clearHighlightTimer(), [clearHighlightTimer]);

  const handleRequirementSelect = (item: RequirementItem) => {
    onSelectRequirement(item.id);
    const anchor = findAnchorForId(item.id, "requirement");
    if (anchor) locateAnchor(anchor.id, `已定位第 ${anchor.page} 页：${anchor.section}`);
  };

  const handleFactSelect = (fact: TenderFact) => {
    const anchor = findAnchorForId(fact.id, "fact");
    setDrawerOpen(false);
    if (anchor) locateAnchor(anchor.id, `已定位第 ${anchor.page} 页：${anchor.section}`);
  };

  const navigateUnused = (direction: 1 | -1) => {
    if (!unusedAnchors.length) return;
    const nextIndex = unusedIndex < 0
      ? direction === 1 ? 0 : unusedAnchors.length - 1
      : (unusedIndex + direction + unusedAnchors.length) % unusedAnchors.length;
    const anchor = unusedAnchors[nextIndex];
    setUnusedIndex(nextIndex);
    locateAnchor(anchor.id, `未使用原文第 ${anchor.page} 页：${anchor.section}`);
  };

  const projectRail = <FileTree title="项目文件树" variant="project" items={confirmProjectTree} selectedId={selectedTreeId} onSelect={setSelectedTreeId} />;
  const knowledgeRail = <FileTree title="企业知识库" variant="knowledge" items={confirmKnowledgeTree} selectedId={selectedKnowledgeId} onSelect={setSelectedKnowledgeId} />;

  return (
    <AppShell
      stage="confirm"
      title="确认要求与事实"
      subtitle="对照招标原文确认系统提取结果，确认后才会开始规划投标书结构。"
      maxAvailableStage={maxAvailableStage}
      workspaceClassName="workspace--confirm-app"
      leftRail={projectRail}
      rightRail={knowledgeRail}
      showReset
      resetBusy={resetFeedback === "loading"}
      onReset={onReset}
      onNavigate={onNavigate}
    >
      <section className="confirm-review-workspace" aria-label="招标书原文对照审核工作台">
        <section className="source-document-panel" aria-label="脱敏模拟招标原文">
          <header className="source-document__header">
            <div>
              <span className="confirm-panel-kicker">SOURCE DOCUMENT</span>
              <h2><span className="pdf-file-badge">PDF</span>招标文件（演示脱敏）.pdf</h2>
              <p>脱敏演示文件 · 已加载与解析结果相关的页面</p>
            </div>
            <span className="source-document__page-count">{confirmSourcePages.length} 个页面 · 共 214 页</span>
          </header>
          <div className="source-document" ref={sourcePanelRef}>
            <div className="pdf-viewer-strip"><span>关联页阅读模式</span><span>真实招标文件版式参考 · 内容已全部脱敏改写</span></div>
            {confirmSourcePages.map((page) => (
              <SourcePage key={page.id} page={page} activeAnchorId={activeAnchorId} showUnused={showUnused} />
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
                <button type="button" className="review-tool-button review-tool-button--compact" aria-label="定位上一处未使用原文" disabled={!unusedAnchors.length} onClick={() => navigateUnused(-1)}>上一处</button>
                <button type="button" className="review-tool-button review-tool-button--compact" aria-label="定位下一处未使用原文" disabled={!unusedAnchors.length} onClick={() => navigateUnused(1)}>下一处</button>
              </div>
            </div>
            <div className="review-actions">
              <ActionButton variant="secondary" onClick={() => setDrawerOpen(true)}>查看解析依据</ActionButton>
              <ActionButton feedback={feedback} disabled={approved} onClick={onConfirm}>{approved ? "要求与事实已确认" : "全部审核无误，下一步"}</ActionButton>
            </div>
          </div>
        </section>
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
