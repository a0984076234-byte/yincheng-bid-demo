import type { ReactNode } from "react";
import type { Stage } from "../domain/types";

const stages: Array<{ id: Exclude<Stage, "basis">; title: string }> = [
  { id: "workbench", title: "导入招标书" },
  { id: "parse", title: "解析与人工确认" },
  { id: "node", title: "重点章节生成" },
  { id: "validate", title: "结果与校验" },
];

function normalizeStage(stage: Stage): Exclude<Stage, "basis"> {
  return stage === "basis" ? "node" : stage;
}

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
  const activeStage = normalizeStage(stage);
  const availableStage = normalizeStage(maxAvailableStage);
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
              aria-label={`${index + 1}. ${item.title}${disabled ? "，尚未解锁" : ""}`}
            >
              <span className="step-number">{completed ? "✓" : String(index + 1).padStart(2, "0")}</span>
              <span className="step-title">{item.title}</span>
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
  actionBar?: ReactNode;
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
  actionBar,
  maxAvailableStage = stage,
  showReset = false,
  resetBusy = false,
  onReset,
  onNavigate,
}: AppShellProps) {
  const activeIndex = stages.findIndex((item) => item.id === normalizeStage(stage));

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

      <main className="workspace">
        <header className="page-header">
          <span className="page-step">{String(Math.max(activeIndex, 0) + 1).padStart(2, "0")} / 04</span>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>
        {children}
        {actionBar && <div className="inline-action-bar">{actionBar}</div>}
      </main>
    </div>
  );
}
