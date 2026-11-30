import type { BidApi } from "./BidApi";
import {
  cloneDemoSnapshot,
  demoValidationReport,
  DEMO_FILE_NAME,
  DEMO_NODE_ID,
  DEMO_PROJECT_ID,
} from "../data/demoData";
import { GateSimulator } from "../mock/gateSimulator";
import { TaskSimulator } from "../mock/taskSimulator";
import { createDemoArtifactBlob } from "../mock/demoArtifact";
import type {
  ApproveGateInput,
  ApproveParsingInput,
  DocumentNode,
  GateResult,
  GenerateNodeInput,
  GenerationBasis,
  ParsingResult,
  ProjectSnapshot,
  ProjectSummary,
  TaskRef,
  TaskStatusResult,
  UpdateDocumentNodeInput,
  UploadResult,
  ValidationReport,
} from "../domain/types";

const GENERATED_NODE_CONTENT = `## 一、服务目标

围绕“响应及时、处置规范、质量可量化”的目标，建立覆盖日常服务与突发事件的应急响应和质量保障机制。项目团队以 12 名服务人员为基础配置，按照统一岗位职责和现场分工开展服务。

## 二、应急响应流程

1. 服务请求由值守人员统一受理并完成事件登记。
2. 现场负责人根据事件等级组织人员和资源，形成分级响应。
3. 一般事件在 30 分钟内完成首次响应；重大事件同步启动升级机制并向项目负责人报告。
4. 事件处置完成后形成闭环记录，纳入月度质量复盘和改进清单。

## 三、岗位职责

项目负责人负责统一调度和跨岗位协调，客服岗位负责信息登记与回访，工程和秩序岗位按照事件类型执行现场处置。所有岗位均以当前项目确认的事实和企业制度为依据，不在生成过程中自由扩展人员姓名或证书编号。

## 四、质量保障措施

依据企业突发事件与质量管理制度，建立日检、周检、月度专项检查和整改复核机制。物业服务案例用于说明多区域巡检、报修响应和质量复盘的组织方式，服务承诺函用于支撑 7×24 小时服务和首次响应时限。

## 五、持续改进

通过事件台账、客户反馈、服务质量检查和月度复盘形成持续改进闭环。涉及项目经理类似项目经验的证明材料当前仍需人工补充，系统将在最终提交前保留风险提示并等待人工确认。`;

export class MockApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "MockApiError";
    this.code = code;
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function currentTime(): string {
  return new Date().toISOString();
}

/**
 * Demo 的本地数据适配器。
 * 页面只能依赖 BidApi，不直接读取 data/ 或 mock/ 下的 Fixture。
 */
export class MockBidApi implements BidApi {
  private snapshot: ProjectSnapshot = cloneDemoSnapshot();

  private readonly tasks = new TaskSimulator();

  private gates = new GateSimulator(this.snapshot.gates);

  /**
   * 上传前保持空值，避免工作台把预置解析文件误显示为“已导入”。
   * 预置内容仍可通过 getParsingResult 返回，用于页面初始化和脱敏演示。
   */
  private uploadedFileName = "";

  private hasUploadedTender = false;

  private parsingTaskId?: string;

  private generationTaskId?: string;

  async listProjects(): Promise<ProjectSummary[]> {
    return [clone(this.snapshot.project)];
  }

  async getProjectSnapshot(projectId: string): Promise<ProjectSnapshot> {
    this.assertProject(projectId);
    this.syncGates();
    return clone(this.snapshot);
  }

  async uploadTender(file: File): Promise<UploadResult> {
    const fileName = file?.name?.trim() || DEMO_FILE_NAME;
    const size = typeof file?.size === "number" && file.size > 0 ? file.size : 2_048_000;

    // 重新上传必须从干净的演示状态开始，避免沿用上一份标书的 Gate、章节和任务。
    this.resetRuntimeState();
    this.uploadedFileName = fileName;
    this.hasUploadedTender = true;
    this.snapshot.project.stage = "parse";
    this.snapshot.project.progress = 18;
    return {
      projectId: DEMO_PROJECT_ID,
      fileName,
      size,
      uploadedAt: currentTime(),
    };
  }

  async startParsing(projectId: string): Promise<TaskRef> {
    this.assertProject(projectId);
    if (!this.hasUploadedTender) {
      throw new MockApiError(
        "UPLOAD_REQUIRED",
        "请先导入招标文件，再开始解析。",
      );
    }
    if (this.parsingTaskId) {
      const existing = this.tasks.get(this.parsingTaskId);
      if (existing && !this.isTerminal(existing.status)) {
        return {
          taskId: existing.taskId,
          taskType: existing.taskType,
          status: existing.status,
        };
      }
    }

    this.snapshot.project.stage = "parse";
    this.snapshot.project.progress = 28;
    const task = this.tasks.create("tender_parsing", {
      durationMs: 8_000,
      stopAtReview: true,
      runningMessage: "正在恢复目录、正文区块和表格结构…",
      reviewMessage: "解析结果已准备，等待 Tender Parsing Gate 人工确认。",
      successMessage: "招标解析和关键要求确认已完成。",
      stages: [
        { afterMs: 80, phase: "structure", label: "正在读取招标文件结构", message: "正在读取招标文件结构…", progress: 12 },
        { afterMs: 2_000, phase: "facts", label: "正在识别关键事实", message: "正在识别项目事实和确定性字段…", progress: 38 },
        { afterMs: 4_000, phase: "requirements", label: "正在建立要求映射", message: "正在建立 Requirement 与原文页码映射…", progress: 66 },
        { afterMs: 6_000, phase: "review", label: "正在整理人工确认项", message: "正在整理需要人工确认的解析结果…", progress: 88 },
      ],
      onReview: () => {
        this.snapshot.project.progress = 42;
        this.gates.markReviewRequired(
          "tenderParsing",
          "Requirement 与 Tender Fact 已结构化，等待人工确认。",
        );
        this.syncGates();
      },
      onSuccess: () => {
        this.snapshot.project.progress = 52;
        this.snapshot.project.stage = "basis";
        this.syncGates();
      },
    });
    this.parsingTaskId = task.taskId;
    return task;
  }

  async getTask(taskId: string): Promise<TaskStatusResult> {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new MockApiError("TASK_NOT_FOUND", `演示任务不存在：${taskId}`);
    }
    return clone(task);
  }

  async getParsingResult(projectId: string): Promise<ParsingResult> {
    this.assertProject(projectId);
    return {
      projectId,
      fileName: this.uploadedFileName,
      parsedAt: "2026-08-15T09:00:00+08:00",
      tenderFacts: clone(this.snapshot.tenderFacts),
      requirements: clone(this.snapshot.requirements),
      documentOutline: this.getOutline(),
    };
  }

  async approveParsing(
    projectId: string,
    input: ApproveParsingInput,
  ): Promise<GateResult> {
    this.assertProject(projectId);
    if (!this.hasUploadedTender) {
      throw new MockApiError(
        "UPLOAD_REQUIRED",
        "请先导入招标文件，再确认解析结果。",
      );
    }
    const gate = this.gates.getSnapshot().tenderParsing;
    if (gate.status === "PENDING") {
      this.gates.markReviewRequired(
        "tenderParsing",
        "请先确认 Requirement 和 Tender Fact。",
      );
    }

    const confirmedIds = new Set(input.confirmedRequirementIds);
    this.snapshot.requirements = this.snapshot.requirements.map((item) => ({
      ...item,
      status: confirmedIds.has(item.id)
        ? item.status === "risk"
          ? "risk"
          : "confirmed"
        : "pending",
    }));

    const result = this.gates.approve(
      "tenderParsing",
      input.note ?? "已确认关键 Requirement 与 Tender Fact，可进入 Generation Basis。",
    );
    if (this.parsingTaskId) {
      this.tasks.approveReview(this.parsingTaskId);
    }
    this.snapshot.project.stage = "basis";
    this.snapshot.project.progress = 52;
    this.syncGates();
    return result;
  }

  async getGenerationBasis(projectId: string): Promise<GenerationBasis> {
    this.assertProject(projectId);
    return clone(this.snapshot.generationBasis);
  }

  async generateNode(input: GenerateNodeInput): Promise<TaskRef> {
    this.assertProject(input.projectId);
    const node = this.snapshot.documentTree.nodes[input.nodeId];
    if (!node) {
      throw new MockApiError("DOCUMENT_NODE_NOT_FOUND", `文档节点不存在：${input.nodeId}`);
    }
    if (this.gates.getSnapshot().tenderParsing.status !== "APPROVED") {
      throw new MockApiError(
        "PARSING_GATE_REQUIRED",
        "必须先完成 Tender Parsing Gate，才能生成节点。",
      );
    }
    if (this.generationTaskId) {
      const existing = this.tasks.get(this.generationTaskId);
      if (existing && !this.isTerminal(existing.status)) {
        return {
          taskId: existing.taskId,
          taskType: existing.taskType,
          status: existing.status,
        };
      }
    }

    this.invalidateDocumentReview();
    node.status = "generating";
    node.requirementIds = clone(input.requirementIds);
    node.evidenceIds = clone(input.evidenceIds);
    this.snapshot.project.stage = "node";
    this.snapshot.project.progress = 68;

    const task = this.tasks.create("node_generation", {
      durationMs: 10_000,
      runningMessage: "正在依据 Generation Basis 规划节点并绑定证据…",
      reviewMessage: "",
      successMessage: "应急响应与质量保障方案已生成，可进入人工审核。",
      stages: [
        { afterMs: 80, phase: "structure", label: "正在读取文件结构", message: "正在读取文件结构…", progress: 10 },
        { afterMs: 2_000, phase: "requirements", label: "正在识别响应要求", message: "正在识别当前章节需要覆盖的响应要求…", progress: 28 },
        { afterMs: 4_000, phase: "outline", label: "正在规划投标文件目录", message: "正在规划整本投标文件目录框架…", progress: 56 },
        { afterMs: 7_000, phase: "content", label: "正在组织重点章节内容", message: "正在组织重点章节内容并绑定事实依据…", progress: 82 },
      ],
      onSuccess: () => {
        const target = this.snapshot.documentTree.nodes[input.nodeId];
        if (!target) {
          return;
        }
        target.content = GENERATED_NODE_CONTENT;
        target.status = "generated";
        this.snapshot.project.stage = "validate";
        this.snapshot.project.progress = 84;
        this.gates.markReviewRequired(
          "documentReview",
          "节点初稿已生成，等待 Document Review Gate 人工审核。",
        );
        this.syncGates();
      },
    });
    this.generationTaskId = task.taskId;
    return task;
  }

  async getDocumentNode(projectId: string, nodeId: string): Promise<DocumentNode> {
    this.assertProject(projectId);
    const node = this.snapshot.documentTree.nodes[nodeId];
    if (!node) {
      throw new MockApiError("DOCUMENT_NODE_NOT_FOUND", `文档节点不存在：${nodeId}`);
    }
    return clone(node);
  }

  async updateDocumentNode(input: UpdateDocumentNodeInput): Promise<DocumentNode> {
    this.assertProject(input.projectId);
    const node = this.snapshot.documentTree.nodes[input.nodeId];
    if (!node) {
      throw new MockApiError("DOCUMENT_NODE_NOT_FOUND", `文档节点不存在：${input.nodeId}`);
    }
    const title = input.title?.trim() || node.title;
    const content = input.content ?? node.content;
    const planningSummary = input.planningSummary ?? node.planningSummary;
    const contentChanged = content !== node.content;
    const needsReview = contentChanged || title !== node.title || planningSummary !== node.planningSummary;

    node.title = title;
    node.content = content;
    node.planningSummary = planningSummary;
    node.revisionStatus = input.revisionStatus ?? "manually_edited";
    node.syncNote = input.syncNote ?? "人工修改已保存，等待依赖节点同步。";
    if (contentChanged) node.status = "edited";
    if (needsReview) this.invalidateDocumentReview();
    this.snapshot.project.progress = Math.max(this.snapshot.project.progress, 86);
    return clone(node);
  }

  async getValidationReport(projectId: string): Promise<ValidationReport> {
    this.assertProject(projectId);
    const node = this.snapshot.documentTree.nodes[DEMO_NODE_ID];
    if (node && ["generated", "edited", "confirmed"].includes(node.status)) {
      this.gates.markReviewRequired(
        "documentReview",
        "校验报告已生成，等待 Document Review Gate 人工确认。",
      );
    }
    this.snapshot.validationReport.checkedAt = currentTime();
    this.syncGates();
    return clone(this.snapshot.validationReport);
  }

  async approveDocumentReview(
    projectId: string,
    input: ApproveGateInput,
  ): Promise<GateResult> {
    this.assertProject(projectId);
    const node = this.snapshot.documentTree.nodes[DEMO_NODE_ID];
    if (!node || !["generated", "edited", "confirmed"].includes(node.status)) {
      throw new MockApiError(
        "DOCUMENT_REVIEW_NOT_READY",
        "章节尚未生成，不能完成 Document Review Gate。",
      );
    }

    const issueIds = new Set(
      input.confirmedIssueIds?.length
        ? input.confirmedIssueIds
        : this.snapshot.validationReport.checks
            .filter((issue) => issue.status === "unresolved")
            .map((issue) => issue.id),
    );
    this.snapshot.validationReport.checks = this.snapshot.validationReport.checks.map(
      (issue) => (issueIds.has(issue.id) ? { ...issue, status: "confirmed" } : issue),
    );
    this.snapshot.validationReport.summary.reviewRequired = this.snapshot.validationReport.checks.filter(
      (issue) => issue.status === "unresolved",
    ).length;
    this.snapshot.validationReport.summary.passed = this.snapshot.validationReport.checks.filter(
      (issue) => issue.status === "confirmed" || issue.status === "resolved",
    ).length;
    this.snapshot.documentTree.nodes[DEMO_NODE_ID].status = "confirmed";

    const result = this.gates.approve(
      "documentReview",
      input.note ?? "已完成正文、依据和风险项人工审核。",
    );
    this.snapshot.project.progress = 92;
    this.snapshot.project.stage = "validate";
    this.syncGates();
    return result;
  }

  async approveSubmission(
    projectId: string,
    input: ApproveGateInput,
  ): Promise<GateResult> {
    this.assertProject(projectId);
    if (this.gates.getSnapshot().documentReview.status !== "APPROVED") {
      throw new MockApiError(
        "DOCUMENT_REVIEW_GATE_REQUIRED",
        "必须先完成 Document Review Gate，才能提交。",
      );
    }

    const result = this.gates.approve(
      "submission",
      input.note ?? "已完成人工最终确认，可以导出演示响应矩阵。",
    );
    this.snapshot.project.progress = 100;
    this.snapshot.project.stage = "validate";
    this.syncGates();
    return result;
  }

  async downloadArtifact(projectId: string): Promise<Blob> {
    this.assertProject(projectId);
    const { documentReview, submission } = this.gates.getSnapshot();
    if (documentReview.status !== "APPROVED" || submission.status !== "APPROVED") {
      throw new MockApiError(
        "SUBMISSION_GATE_REQUIRED",
        "请先完成人工审核并确认导出。",
      );
    }
    return createDemoArtifactBlob();
  }

  async resetDemo(): Promise<void> {
    this.resetRuntimeState();
  }

  private invalidateDocumentReview(): void {
    if (this.gates.getSnapshot().documentReview.status !== "APPROVED") return;

    this.gates.setStatus("documentReview", "REVIEW_REQUIRED", "文档已变更，等待重新审核。");
    this.gates.setStatus("submission", "PENDING", "等待文档重新审核。");
    this.snapshot.validationReport = clone(demoValidationReport);
    const reviewedNode = this.snapshot.documentTree.nodes[DEMO_NODE_ID];
    if (reviewedNode?.status === "confirmed") reviewedNode.status = "edited";
    this.snapshot.project.progress = 86;
    this.syncGates();
  }

  /**
   * 清空所有运行时状态并恢复到 demoData 中定义的初始快照。
   * 该方法同时用于 resetDemo 和重新上传，确保两种入口的状态语义一致。
   */
  private resetRuntimeState(): void {
    this.tasks.reset();
    this.snapshot = cloneDemoSnapshot();
    this.gates.reset(this.snapshot.gates);
    this.uploadedFileName = "";
    this.hasUploadedTender = false;
    this.parsingTaskId = undefined;
    this.generationTaskId = undefined;
  }

  private assertProject(projectId: string): void {
    if (projectId !== DEMO_PROJECT_ID) {
      throw new MockApiError("PROJECT_NOT_FOUND", `演示项目不存在：${projectId}`);
    }
  }

  private syncGates(): void {
    this.snapshot.gates = this.gates.getSnapshot();
  }

  private getOutline(): string[] {
    return Object.values(this.snapshot.documentTree.nodes)
      .filter((node) => node.id !== "node-root")
      .map((node) => node.title);
  }

  private isTerminal(status: TaskStatusResult["status"]): boolean {
    return status === "SUCCEEDED" || status === "FAILED" || status === "CANCELLED";
  }
}

export function createMockBidApi(): MockBidApi {
  return new MockBidApi();
}

export const mockBidApi = new MockBidApi();
