import type { RequirementItem } from "../domain/types";
import { StatusBadge } from "./UiPrimitives";

const typeLabel = { qualification: "资格", compliance: "符合性", scoring: "评分项" };

export function RequirementTable({ requirements, selectedId, onSelect }: { requirements: RequirementItem[]; selectedId?: string; onSelect: (id: string) => void }) {
  return (
    <div className="table-wrap">
      <table className="requirement-table">
        <thead><tr><th>编号 / 类型</th><th>规范化要求</th><th>来源</th><th>分值</th><th>证明材料</th><th>状态</th></tr></thead>
        <tbody>{requirements.map((item) => <tr key={item.id} className={selectedId === item.id ? "is-selected" : ""} onClick={() => onSelect(item.id)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") onSelect(item.id); }}>
          <td><strong>{item.id}</strong><span>{typeLabel[item.type]}</span></td><td><strong>{item.normalizedText}</strong><small>{item.originalText}</small></td><td>第 {item.sourcePage} 页</td><td>{item.score ?? "—"}</td><td>{item.evidenceRequired.join("、") || "无需单独材料"}</td><td><StatusBadge status={item.status} /></td>
        </tr>)}</tbody>
      </table>
    </div>
  );
}
