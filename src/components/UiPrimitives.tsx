import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { GateStatus, RequirementStatus, TaskStatus } from "../domain/types";

export type ActionFeedback = "idle" | "loading" | "success" | "error";

const statusLabels: Record<string, string> = {
  PENDING: "未开始",
  RUNNING: "处理中",
  REVIEW_REQUIRED: "需要确认",
  SUCCEEDED: "已完成",
  FAILED: "失败",
  CANCELLED: "已取消",
  APPROVED: "已通过",
  unresolved: "未处理",
  confirmed: "已确认",
  covered: "已覆盖",
  pending: "待补充",
  risk: "有风险",
  usable: "可使用",
  expired: "已过期",
  bound: "已绑定",
  review_required: "待确认",
  planned: "已规划",
  generating: "生成中",
  generated: "已生成",
  edited: "已修改",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = ["APPROVED", "SUCCEEDED", "confirmed", "covered", "usable", "bound", "generated", "edited"].includes(status)
    ? "success"
    : ["FAILED", "risk", "expired"].includes(status)
      ? "danger"
      : ["REVIEW_REQUIRED", "review_required", "pending", "RUNNING", "generating"].includes(status)
        ? "warning"
        : "neutral";
  return <span className={`status-badge status-badge--${tone}`}>{label ?? statusLabels[status] ?? status}</span>;
}

export function ActionButton({
  children,
  feedback = "idle",
  variant = "primary",
  disabled,
  onClick,
  type = "button",
}: {
  children: ReactNode;
  feedback?: ActionFeedback;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  const text = feedback === "loading" ? "处理中…" : feedback === "success" ? "操作成功" : feedback === "error" ? "操作失败，请重试" : children;
  return (
    <button
      className={`action-button action-button--${variant}`}
      disabled={disabled || feedback === "loading"}
      onClick={onClick}
      type={type}
      aria-busy={feedback === "loading"}
    >
      {feedback === "loading" && <span className="button-spinner" aria-hidden="true" />}
      {text}
    </button>
  );
}

export function DetailDrawer({
  open,
  title,
  description,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => closeRef.current?.focus(), 0);

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = originalOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  const trapFocus = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!open) return null;

  return (
    <div className="drawer-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        ref={panelRef}
        className="detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onKeyDown={trapFocus}
      >
        <header className="drawer-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p id={descriptionId}>{description}</p>}
          </div>
          <button ref={closeRef} type="button" className="drawer-close" onClick={onClose} aria-label="关闭详情">×</button>
        </header>
        <div className="drawer-body">{children}</div>
      </section>
    </div>
  );
}

export function SectionHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function DemoNotice({ children = "当前页面使用脱敏演示数据与预置解析结果，正式版将接入真实解析和生成服务。" }: { children?: ReactNode }) {
  return <div className="demo-notice"><span aria-hidden="true">演示</span><p>{children}</p></div>;
}

export function GateStatusView({ label, status }: { label: string; status: GateStatus }) {
  return (
    <div className="gate-status">
      <span className={`gate-status__mark gate-status__mark--${status.toLowerCase()}`} aria-hidden="true" />
      <div><strong>{label}</strong><small>人工审核节点</small></div>
      <StatusBadge status={status} />
    </div>
  );
}

export type KnownStatus = GateStatus | RequirementStatus | TaskStatus;
