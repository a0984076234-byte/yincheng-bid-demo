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

/**
 * 前端与业务后端之间的最小契约。
 *
 * Demo 使用 MockBidApi 实现；正式版使用 HttpBidApi 连接 FastAPI。
 * 页面只能依赖这个接口，不能直接读取 mock 数据。
 */
export interface BidApi {
  listProjects(): Promise<ProjectSummary[]>;

  getProjectSnapshot(projectId: string): Promise<ProjectSnapshot>;

  uploadTender(file: File): Promise<UploadResult>;

  startParsing(projectId: string): Promise<TaskRef>;

  getTask(taskId: string): Promise<TaskStatusResult>;

  getParsingResult(projectId: string): Promise<ParsingResult>;

  approveParsing(
    projectId: string,
    input: ApproveParsingInput,
  ): Promise<GateResult>;

  getGenerationBasis(projectId: string): Promise<GenerationBasis>;

  generateNode(input: GenerateNodeInput): Promise<TaskRef>;

  getDocumentNode(projectId: string, nodeId: string): Promise<DocumentNode>;

  updateDocumentNode(input: UpdateDocumentNodeInput): Promise<DocumentNode>;

  getValidationReport(projectId: string): Promise<ValidationReport>;

  approveDocumentReview(
    projectId: string,
    input: ApproveGateInput,
  ): Promise<GateResult>;

  approveSubmission(
    projectId: string,
    input: ApproveGateInput,
  ): Promise<GateResult>;

  downloadArtifact(projectId: string): Promise<Blob>;

  resetDemo(): Promise<void>;
}
