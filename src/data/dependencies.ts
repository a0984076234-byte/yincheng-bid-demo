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
  { id: "dep-scope-staffing", sourceId: "node-project-scope", targetId: "node-personnel-staffing", kind: "structure", reason: "服务范围决定现场人员数量和岗位覆盖边界。", propagatedSummary: "同步人员数量、岗位分工和覆盖范围。" },
  { id: "dep-scope-service-process", sourceId: "node-project-scope", targetId: "node-service-process", kind: "content", reason: "服务边界决定日常工单和现场处置流程。", propagatedSummary: "同步流程覆盖范围和现场衔接节点。" },
  { id: "dep-target-service-goal", sourceId: "node-project-target", targetId: "node-service-goal", kind: "content", reason: "项目目标需要转化为可执行的服务目标。", propagatedSummary: "同步服务目标、响应指标和验收口径。" },
  { id: "dep-target-quality-review", sourceId: "node-project-target", targetId: "node-quality-review", kind: "commitment", reason: "重点难点需要纳入服务评价与持续改进。", propagatedSummary: "同步评价维度、复盘重点和改进措施。" },
  { id: "dep-org-duty", sourceId: "node-personnel-org", targetId: "node-personnel-org-duty", kind: "content", reason: "组织架构决定岗位职责和协同关系。", propagatedSummary: "同步岗位职责、接口人与协同流程。" },
  { id: "dep-org-emergency", sourceId: "node-personnel-org", targetId: DEMO_NODE_ID, kind: "fact", reason: "岗位组织决定应急值守和升级责任。", propagatedSummary: "同步值守岗位、升级责任和现场协同安排。" },
  { id: "dep-org-qualification", sourceId: "node-personnel-org", targetId: "node-commercial-qualification", kind: "fact", reason: "项目组织与人员职责需要对应资信证明材料。", propagatedSummary: "同步人员组织说明和资信证明目录。" },
  { id: "dep-staffing-shift", sourceId: "node-personnel-staffing", targetId: "node-personnel-staffing-shift", kind: "content", reason: "人员配置决定排班与保障安排。", propagatedSummary: "同步班次、备岗和人员保障逻辑。" },
  { id: "dep-staffing-emergency", sourceId: "node-personnel-staffing", targetId: DEMO_NODE_ID, kind: "content", reason: "服务人员配置决定应急响应方案的可执行性。", propagatedSummary: "同步应急岗位、待命资源和支援机制。" },
  { id: "dep-staffing-commercial", sourceId: "node-personnel-staffing", targetId: "node-commercial-response", kind: "fact", reason: "人员数量与岗位配置需要在商务承诺中保持一致。", propagatedSummary: "同步服务人员数量和岗位承诺表述。" },
  { id: "dep-goal-service-loop", sourceId: "node-service-goal", targetId: "node-service-quality", kind: "commitment", reason: "服务目标需要通过客户服务闭环持续验证。", propagatedSummary: "同步受理标准、回访要求和服务闭环指标。" },
  { id: "dep-goal-quality-inspection", sourceId: "node-service-goal", targetId: "node-quality-inspection", kind: "content", reason: "服务目标需要落实到检查和整改机制。", propagatedSummary: "同步检查频次、量化指标和整改要求。" },
  { id: "dep-process-loop", sourceId: "node-service-process", targetId: "node-service-process-loop", kind: "content", reason: "日常服务流程需要形成工单受理与闭环细则。", propagatedSummary: "同步工单流转、现场处置和回访步骤。" },
  { id: "dep-process-emergency", sourceId: "node-service-process", targetId: "node-emergency-process", kind: "content", reason: "日常服务流程是分级应急处置的基础。", propagatedSummary: "同步事件登记、分级判断和处置衔接。" },
  { id: "dep-service-loop-review", sourceId: "node-service-quality", targetId: "node-quality-review", kind: "commitment", reason: "客户服务闭环需要进入服务评价与持续改进。", propagatedSummary: "同步客户反馈、评价维度和改进闭环。" },
  { id: "dep-emergency-response-time", sourceId: DEMO_NODE_ID, targetId: "node-emergency-response-time", kind: "commitment", reason: "应急总方案需要落实首次响应时限。", propagatedSummary: "同步首次响应时间和时限保障措施。" },
  { id: "dep-emergency-escalation", sourceId: DEMO_NODE_ID, targetId: "node-emergency-escalation", kind: "content", reason: "应急总方案需要明确重大事件升级机制。", propagatedSummary: "同步升级阈值、报告路径和处置职责。" },
  { id: "dep-quality-inspection-loop", sourceId: "node-quality-inspection", targetId: "node-quality-inspection-loop", kind: "content", reason: "质量检查需要对应检查、整改与复核细则。", propagatedSummary: "同步检查项、整改责任和复核节点。" },
  { id: "dep-quality-inspection-review", sourceId: "node-quality-inspection", targetId: "node-quality-review", kind: "commitment", reason: "检查整改结果需要进入服务评价与持续改进。", propagatedSummary: "同步复盘结论、改进计划和跟踪机制。" },
  { id: "dep-commercial-response-commitment", sourceId: "node-commercial-response", targetId: "node-commercial-response-commitment", kind: "commitment", reason: "商务响应需要形成可核验的服务承诺表。", propagatedSummary: "同步服务承诺、响应时限和验收表述。" },
];

export type NodeRelationContext = {
  ancestors: string[];
  parentId?: string;
  children: string[];
  siblings: string[];
  businessUpstream: string[];
  businessDownstream: string[];
};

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

export function getNodeRelationContext(nodeId: string, tree: DocumentTree): NodeRelationContext {
  const node = tree.nodes[nodeId];
  if (!node) return { ancestors: [], children: [], siblings: [], businessUpstream: [], businessDownstream: [] };
  const ancestors: string[] = [];
  const seen = new Set<string>([nodeId]);
  let parentId = node.parentId;
  while (parentId && !seen.has(parentId) && tree.nodes[parentId]) {
    ancestors.push(parentId);
    seen.add(parentId);
    parentId = tree.nodes[parentId].parentId;
  }
  const parent = node.parentId ? tree.nodes[node.parentId] : undefined;
  return {
    ancestors,
    parentId: node.parentId,
    children: [...node.children],
    siblings: parent ? parent.children.filter((id) => id !== nodeId) : [],
    businessUpstream: getUpstreamNodeIds(nodeId),
    businessDownstream: getDownstreamNodeIds(nodeId),
  };
}
