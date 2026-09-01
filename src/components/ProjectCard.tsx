import type { ProjectSummary } from "../domain/types";
import type { ActionFeedback } from "./UiPrimitives";
import { ActionButton, StatusBadge } from "./UiPrimitives";

export function ProjectCard({ project, requirementCount, evidenceCount, riskCount, feedback, onContinue }: {
  project: ProjectSummary;
  requirementCount: number;
  evidenceCount: number;
  riskCount: number;
  feedback?: ActionFeedback;
  onContinue: () => void;
}) {
  return (
    <article className="project-card">
      <div className="project-card__head"><div><span>{project.category}</span><h2>{project.name}</h2><p>{project.organization} · 项目编号 {project.id}</p></div><StatusBadge status={project.stage} label="正在处理" /></div>
      <dl className="project-meta"><div><dt>包号</dt><dd>{project.packageNo}</dd></div><div><dt>投标截止</dt><dd>{project.deadline}</dd></div><div><dt>当前进度</dt><dd>{project.progress}%</dd></div></dl>
      <div className="project-progress"><span style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }} /></div>
      <div className="project-stats"><div><strong>{requirementCount}</strong><span>Requirement</span></div><div><strong>{evidenceCount}</strong><span>Evidence</span></div><div className={riskCount ? "has-risk" : ""}><strong>{riskCount}</strong><span>待处理风险</span></div></div>
      <div className="project-card__actions"><span>最后更新：当前演示会话</span><ActionButton feedback={feedback} onClick={onContinue}>继续处理</ActionButton></div>
    </article>
  );
}
