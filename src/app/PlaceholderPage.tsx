import type { Stage } from "../domain/types";

const stageLabels: Record<Stage, string> = {
  workbench: "项目工作台",
  parse: "解析招标书",
  confirm: "确认要求与事实",
  basis: "规划投标书结构",
  node: "生成重点章节",
  validate: "校验与导出",
};

export function PlaceholderPage({ stage }: { stage: Stage }) {
  return (
    <main style={{ padding: "48px", fontFamily: "system-ui, sans-serif" }}>
      <p style={{ color: "#627d98", margin: 0 }}>投标文件生产工作台 · 演示版</p>
      <h1 style={{ color: "#102a43", margin: "12px 0" }}>{stageLabels[stage]}</h1>
      <p style={{ color: "#486581" }}>
        页面骨架已就绪，等待 UI 子窗口接入组件和 MockBidApi。
      </p>
    </main>
  );
}
