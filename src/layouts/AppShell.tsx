import type { ReactNode } from "react";
import type { Stage } from "../domain/types";

const stages: Array<{ id: Stage; title: string; description: string }> = [
  { id: "workbench", title: "导入招标书", description: "载入本次项目的招标文件" },
  { id: "parse", title: "解析招标书", description: "识别文件结构、事实和响应要求" },
  { id: "confirm", title: "确认要求与事实", description: "人工确认系统提取的关键内容" },
  { id: "basis", title: "规划投标书结构", description: "将要求映射到整本投标文件目录" },
  { id: "node", title: "生成重点章节", description: "基于要求和证据生成响应正文" },
  { id: "validate", title: "校验与导出", description: "检查风险并下载演示文件" },
];

function BrandMark() {
  return (
    <svg viewBox="0 0 32 36" aria-hidden="true">
      <path d="M4 2h20l4 4v28H4z" />
      <path d="M9 12h14M9 18h14M9 24h9" />
    </svg>
  );
}

export function ProgressStepper({
  stage,
  maxAvailableStage,
  onNavigate,
}: {
  stage: Stage;
  maxAvailableStage: Stage;
  onNavigate: (stage: Stage) => void;
}) {
  const activeStage = stage;
  const availableStage = maxAvailableStage;
  const activeIndex = stages.findIndex((item) => item.id === activeStage);
  const maxAvailableIndex = stages.findIndex((item) => item.id === availableStage);

  return (
    <ol className="progress-stepper" aria-label="投标文件生产流程">
      {stages.map((item, index) => {
        const completed = index < activeIndex;
        const active = index === activeIndex;
        const disabled = index > maxAvailableIndex;
        return (
          <li key={item.id} className={completed ? "is-complete" : active ? "is-active" : disabled ? "is-locked" : ""}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? "step" : undefined}
              aria-label={`${index + 1}. ${item.title}：${item.description}${disabled ? "，尚未解锁" : ""}`}
            >
              <span className="step-number">{completed ? "✓" : String(index + 1).padStart(2, "0")}</span>
              <span className="step-copy">
                <span className="step-title">{item.title}</span>
                {active && <span className="step-description">{item.description}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export type AppShellProps = {
  stage: Stage;
  title: string;
  subtitle?: string;
  children: ReactNode;
  leftRail?: ReactNode;
  rightRail?: ReactNode;
  actionBar?: ReactNode;
  workspaceClassName?: string;
  maxAvailableStage?: Stage;
  showReset?: boolean;
  resetBusy?: boolean;
  onReset?: () => void;
  onNavigate: (stage: Stage) => void;
};

export function AppShell({
  stage,
  title,
  subtitle,
  children,
  leftRail,
  rightRail,
  actionBar,
  workspaceClassName,
  maxAvailableStage = stage,
  showReset = false,
  resetBusy = false,
  onReset,
  onNavigate,
}: AppShellProps) {
  const activeIndex = stages.findIndex((item) => item.id === stage);
  const pageContent = (
    <>
      <header className="page-header">
        <span className="page-step">{String(Math.max(activeIndex, 0) + 1).padStart(2, "0")} / 06</span>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </header>
      {children}
      {actionBar && <div className="inline-action-bar">{actionBar}</div>}
    </>
  );
  const hasRails = Boolean(leftRail || rightRail);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand" aria-label="银城智标">
          <BrandMark />
          <strong>银城智标</strong>
        </div>
        <ProgressStepper stage={stage} maxAvailableStage={maxAvailableStage} onNavigate={onNavigate} />
        <div className="header-actions">
          <span className="demo-chip">脱敏演示</span>
          {showReset && onReset && (
            <button className="reset-link" type="button" onClick={onReset} disabled={resetBusy}>
              {resetBusy ? "正在重置…" : "重新开始"}
            </button>
          )}
        </div>
      </header>

      {hasRails ? (
        <main className={`workspace ${workspaceClassName ?? ""}`.trim()}>
          {leftRail && <aside className="workspace-rail workspace-rail--start">{leftRail}</aside>}
          <div className="workspace-center">{pageContent}</div>
          {rightRail && <aside className="workspace-rail workspace-rail--end">{rightRail}</aside>}
        </main>
      ) : (
        <main className={`workspace ${workspaceClassName ?? ""}`.trim()}>{pageContent}</main>
      )}
    </div>
  );
}
