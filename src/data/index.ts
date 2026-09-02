export {
  DEMO_FILE_NAME,
  DEMO_NODE_ID,
  DEMO_PROJECT_ID,
  cloneDemoSnapshot,
  demoDocumentTree,
  demoEvidence,
  demoGenerationBasis,
  demoProjectSnapshot,
  demoRequirements,
  demoTenderFacts,
  demoValidationReport,
} from "./demoData";
export {
  confirmKnowledgeTree,
  confirmProjectTree,
  confirmSourceAnchors,
  confirmSourcePages,
} from "./confirmData";
export { demoDocumentDependencies, getDownstreamNodeIds, getNodeDependencies, getUpstreamNodeIds } from "./dependencies";
export type { DocumentDependency, DependencyKind, NodeRevisionStatus } from "../domain/types";
export type {
  ConfirmTreeItem,
  SourceDocumentAnchor,
  SourceDocumentContent,
  SourceDocumentPage,
  SourceDocumentSegment,
  SourceDocumentTableRow,
} from "./confirmData";
