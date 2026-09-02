export type Stage = "workbench" | "parse" | "confirm" | "basis" | "node" | "validate";

export type TaskStatus =
  | "PENDING"
  | "RUNNING"
  | "REVIEW_REQUIRED"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED";

export type GateStatus = "PENDING" | "REVIEW_REQUIRED" | "APPROVED";

export type GateName = "tenderParsing" | "documentReview" | "submission";

export type RequirementType = "qualification" | "compliance" | "scoring";

export type RequirementStatus =
  | "unresolved"
  | "confirmed"
  | "covered"
  | "pending"
  | "risk";

export type EvidenceType =
  | "case"
  | "personnel"
  | "certificate"
  | "policy"
  | "commitment";

export type EvidenceStatus = "usable" | "pending" | "expired";

export type DocumentNodeType =
  | "root"
  | "section"
  | "subsection"
  | "paragraph"
  | "table";

export type DocumentNodeStatus =
  | "planned"
  | "generating"
  | "generated"
  | "edited"
  | "confirmed";

export type DependencyKind = "structure" | "content" | "fact" | "commitment";
export type NodeRevisionStatus = "unchanged" | "manually_edited" | "auto_synced";

export type DocumentDependency = {
  id: string;
  sourceId: string;
  targetId: string;
  kind: DependencyKind;
  reason: string;
  propagatedSummary: string;
};

export type ValidationLevel = "high" | "medium" | "low";

export type ValidationIssueStatus = "unresolved" | "confirmed" | "resolved";

export type ProjectSummary = {
  id: string;
  name: string;
  organization: string;
  category: string;
  packageNo: string;
  deadline: string;
  stage: Stage;
  progress: number;
};

export type TenderFact = {
  id: string;
  label: string;
  value: string | number;
  sourcePage?: number;
  confidence: "high" | "medium" | "review_required";
  confirmed: boolean;
  isDeterministic: boolean;
};

export type RequirementItem = {
  id: string;
  type: RequirementType;
  title: string;
  originalText: string;
  normalizedText: string;
  sourcePage: number;
  score?: number;
  evidenceRequired: string[];
  status: RequirementStatus;
  evidenceIds: string[];
  responseNodeId?: string;
};

export type EvidenceItem = {
  id: string;
  title: string;
  type: EvidenceType;
  sourceFile: string;
  sourcePage?: number;
  description: string;
  matchScore: number;
  status: EvidenceStatus;
  relatedRequirementIds: string[];
  usableForGeneration: boolean;
};

export type FactSlot = {
  id: string;
  label: string;
  value: string | number;
  sourceFactId?: string;
  status: "bound" | "review_required";
};

export type DocumentNode = {
  id: string;
  parentId?: string;
  title: string;
  nodeType: DocumentNodeType;
  content: string;
  planningSummary?: string;
  revisionStatus?: NodeRevisionStatus;
  syncNote?: string;
  status: DocumentNodeStatus;
  requirementIds: string[];
  evidenceIds: string[];
  factSlots: FactSlot[];
  riskIds: string[];
  children: string[];
};

export type DocumentTree = {
  rootId: string;
  nodes: Record<string, DocumentNode>;
};

export type GenerationBasis = {
  projectId: string;
  requirementIds: string[];
  tenderFactIds: string[];
  evidenceIds: string[];
  historicalBidReference?: string;
  allowedKnowledgeSources: string[];
  globalConstraints: string[];
  excludedSources: string[];
};

export type ValidationIssue = {
  id: string;
  level: ValidationLevel;
  ruleCode: string;
  title: string;
  description: string;
  relatedRequirementId?: string;
  relatedNodeId?: string;
  suggestion: string;
  status: ValidationIssueStatus;
  blocking: boolean;
};

export type ValidationReport = {
  projectId: string;
  checkedAt: string;
  summary: {
    total: number;
    passed: number;
    reviewRequired: number;
    blocking: number;
  };
  checks: ValidationIssue[];
};

export type GateRecord = {
  status: GateStatus;
  confirmedAt?: string;
  note?: string;
};

export type GateSet = {
  tenderParsing: GateRecord;
  documentReview: GateRecord;
  submission: GateRecord;
};

export type ProjectSnapshot = {
  project: ProjectSummary;
  tenderFacts: TenderFact[];
  requirements: RequirementItem[];
  evidence: EvidenceItem[];
  generationBasis: GenerationBasis;
  documentTree: DocumentTree;
  validationReport: ValidationReport;
  gates: GateSet;
};

export type ParsingResult = {
  projectId: string;
  fileName: string;
  parsedAt: string;
  tenderFacts: TenderFact[];
  requirements: RequirementItem[];
  documentOutline: string[];
};

export type TaskRef = {
  taskId: string;
  taskType: "tender_parsing" | "node_generation" | "validation" | "rendering";
  status: TaskStatus;
};

export type TaskStatusResult = TaskRef & {
  progress: number;
  message: string;
  error?: string;
  phase?: string;
  recentLogs?: TaskStageLog[];
};

export type TaskStageLog = {
  id: string;
  label: string;
  progress: number;
};

export type UploadResult = {
  projectId: string;
  fileName: string;
  size: number;
  uploadedAt: string;
};

export type GateResult = {
  gate: GateName;
  status: GateStatus;
  confirmedAt?: string;
  note?: string;
};

export type ExportArtifact = {
  fileName: string;
  kind: "docx" | "pdf" | "matrix";
  size?: number;
};

export type ApproveParsingInput = {
  confirmedRequirementIds: string[];
  note?: string;
};

export type ApproveGateInput = {
  note?: string;
  confirmedIssueIds?: string[];
};

export type GenerateNodeInput = {
  projectId: string;
  nodeId: string;
  requirementIds: string[];
  evidenceIds: string[];
};

export type UpdateDocumentNodeInput = {
  projectId: string;
  nodeId: string;
  content?: string;
  title?: string;
  planningSummary?: string;
  revisionStatus?: NodeRevisionStatus;
  syncNote?: string;
};

export type DemoState = {
  projectId: string;
  stage: Stage;
  parsingTaskId?: string;
  generationTaskId?: string;
  validationTaskId?: string;
  selectedRequirementId?: string;
  selectedNodeId?: string;
  gates: {
    tenderParsing: GateStatus;
    documentReview: GateStatus;
    submission: GateStatus;
  };
  draftContent: string;
  draftDirty: boolean;
};

export type DemoAction =
  | { type: "setStage"; stage: Stage }
  | { type: "setSelectedRequirement"; requirementId?: string }
  | { type: "setSelectedNode"; nodeId?: string }
  | {
      type: "setTask";
      taskType: "parsing" | "generation" | "validation";
      taskId?: string;
    }
  | {
      type: "setGate";
      gate: "tenderParsing" | "documentReview" | "submission";
      status: GateStatus;
    }
  | { type: "setDraft"; content: string; dirty: boolean }
  | { type: "reset" };
