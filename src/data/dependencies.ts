import type { DocumentDependency, DocumentTree } from "../domain/types";
const DEMO_NODE_ID = "node-emergency-quality";

export const demoDocumentDependencies: DocumentDependency[] = [
  { id: "dep-scope-personnel", sourceId: "node-project-understanding", targetId: "node-personnel", kind: "structure", reason: "项目理解决定组织与岗位配置边界。", propagatedSummary: "同步服务组织、岗位职责和现场协同边界。" },
  { id: "dep-scope-service", sourceId: "node-project-understanding", targetId: "node-service-plan", kind: "structure", reason: "项目理解约束日常服务方案覆盖范围。", propagatedSummary: "同步服务目标、流程和质量指标。" },
  { id: "dep-personnel-emergency", sourceId: "node-personnel", targetId: "node-emergency-section", kind: "content", reason: "人员配置决定应急值守和升级机制。", propagatedSummary: "同步应急值守、岗位协同和升级路径。" },
  { id: "dep-personnel-commercial", sourceId: "node-personnel", targetId: "node-commercial", kind: "fact", reason: "人员与资质信息会影响商务响应附件。", propagatedSummary: "同步项目团队配置与资信附件说明。" },
  { id: "dep-service-emergency", sourceId: "node-service-plan", targetId: "node-emergency-section", kind: "content", reason: "日常服务流程是突发事件处置的基础。", propagatedSummary: "同步事件登记、分级响应和闭环流程。" },
  { id: "dep-service-quality", sourceId: "node-service-plan", targetId: "node-quality", kind: "commitment", reason: "日常服务目标需要在质量管理中持续验证。", propagatedSummary: "同步检查频次、整改复核和改进指标。" },
  { id: "dep-emergency-process", sourceId: "node-emergency-section", targetId: "node-emergency-process", kind: "content", reason: "应急总方案向分级处置流程传播。", propagatedSummary: "同步事件登记、升级和现场处置步骤。" },
  { id: "dep-emergency-quality", sourceId: DEMO_NODE_ID, targetId: "node-emergency-quality-review", kind: "commitment", reason: "重点应急方案需要对应质量复盘机制。", propagatedSummary: "同步日检、周检、月度复盘和整改闭环。" },
  { id: "dep-emergency-process-detail", sourceId: DEMO_NODE_ID, targetId: "node-emergency-process", kind: "content", reason: "重点应急方案变化会影响分级处置流程。", propagatedSummary: "同步事件登记、升级和现场处置步骤。" },
  { id: "dep-emergency-commercial", sourceId: DEMO_NODE_ID, targetId: "node-commercial-response", kind: "commitment", reason: "应急承诺会同步到商务响应表。", propagatedSummary: "同步服务承诺和响应时限表述。" },
  { id: "dep-quality-commercial", sourceId: "node-quality", targetId: "node-commercial-response", kind: "commitment", reason: "质量保障指标需要在服务承诺中保持一致。", propagatedSummary: "同步质量承诺与验收口径。" },
  { id: "dep-service-quality-inspection", sourceId: "node-service-plan", targetId: "node-quality-inspection", kind: "content", reason: "服务流程变化会影响检查与整改闭环。", propagatedSummary: "同步检查项、整改责任和复核节点。" },
];

export function getNodeDependencies(nodeId: string, tree: DocumentTree) {
  return demoDocumentDependencies.filter((edge) => tree.nodes[edge.sourceId] && tree.nodes[edge.targetId] && (edge.sourceId === nodeId || edge.targetId === nodeId));
}

export function getDownstreamNodeIds(nodeId: string): string[] {
  const result: string[] = [];
  const queue = [nodeId];
  const seen = new Set(queue);
  while (queue.length) {
    const current = queue.shift()!;
    demoDocumentDependencies.filter((edge) => edge.sourceId === current).forEach((edge) => {
      if (!seen.has(edge.targetId)) { seen.add(edge.targetId); result.push(edge.targetId); queue.push(edge.targetId); }
    });
  }
  return result;
}

export function getDownstreamLayers(nodeId: string): string[][] {
  const layers: string[][] = [];
  let frontier = [nodeId];
  const seen = new Set(frontier);
  while (frontier.length) {
    const next = Array.from(new Set(frontier.flatMap((current) => demoDocumentDependencies
      .filter((edge) => edge.sourceId === current)
      .map((edge) => edge.targetId)
      .filter((targetId) => !seen.has(targetId)))));
    if (!next.length) break;
    next.forEach((id) => seen.add(id));
    layers.push(next);
    frontier = next;
  }
  return layers;
}

export function getUpstreamNodeIds(nodeId: string): string[] {
  const result: string[] = [];
  const queue = [nodeId];
  const seen = new Set(queue);
  while (queue.length) {
    const current = queue.shift()!;
    demoDocumentDependencies.filter((edge) => edge.targetId === current).forEach((edge) => {
      if (!seen.has(edge.sourceId)) { seen.add(edge.sourceId); result.push(edge.sourceId); queue.push(edge.sourceId); }
    });
  }
  return result;
}
