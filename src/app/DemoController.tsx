import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  DEMO_NODE_ID,
  DEMO_PROJECT_ID,
} from "../data/demoData";
import { getDownstreamLayers, getDownstreamNodeIds } from "../data/dependencies";
import {
  createMockBidApi,
  type MockBidApi,
} from "../api";
import { demoArtifactMeta } from "../mock/demoArtifact";
import {
  BasisPage,
  ConfirmPage,
  NodePage,
  ParsePage,
  ValidatePage,
  WorkbenchPage,
} from "../pages";
import type {
  ActionFeedback,
} from "../components";
import type {
  DocumentNode,
  ParsingResult,
  ProjectSnapshot,
  Stage,
  TaskStatusResult,
} from "../domain/types";

type UploadState = "idle" | "uploaded";

const stagePaths: Record<Stage, string> = {
  workbench: "/workbench",
  parse: "/projects/demo/parse",
  confirm: "/projects/demo/confirm",
  basis: "/projects/demo/basis",
  node: "/projects/demo/node",
  validate: "/projects/demo/validate",
};

const idleParsingTask: TaskStatusResult = {
  taskId: "demo-task-idle",
  taskType: "tender_parsing",
  status: "PENDING",
  progress: 0,
  message: "请在导入页点击“开始解析”启动演示任务。",
};

function LoadingScreen({ message }: { message: string }) {
  return (
    <main className="controller-state">
      <div className="controller-state__card">
        <span className="button-spinner" aria-hidden="true" />
        <strong>{message}</strong>
      </div>
    </main>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className="controller-state">
      <div className="controller-state__card controller-state__card--error">
        <strong>演示数据加载失败</strong>
        <p>{message}</p>
        <button className="action-button action-button--primary" onClick={onRetry}>
          重试
        </button>
      </div>
    </main>
  );
}

export function DemoController() {
  const navigate = useNavigate();
  const location = useLocation();
  const [api] = useState<MockBidApi>(() => createMockBidApi());
  const [snapshot, setSnapshot] = useState<ProjectSnapshot | null>(null);
  const [parsing, setParsing] = useState<ParsingResult | null>(null);
  const [parsingTask, setParsingTask] = useState<TaskStatusResult>(idleParsingTask);
  const [generationTask, setGenerationTask] = useState<TaskStatusResult | undefined>();
  const [validationTask, setValidationTask] = useState<TaskStatusResult | undefined>();
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [uploadedFileName, setUploadedFileName] = useState<string>();
  const [selectedRequirementId, setSelectedRequirementId] = useState<string | undefined>("req-response");
  const [selectedNodeId, setSelectedNodeId] = useState(DEMO_NODE_ID);
  const [editable, setEditable] = useState(false);
  const [draftContent, setDraftContent] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSummary, setDraftSummary] = useState("");
  const [propagation, setPropagation] = useState<{ status: "idle" | "syncing" | "completed"; nodeIds: string[]; sourceId?: string; downstreamIds: string[]; upstreamIds: string[]; activeLayer: string[]; syncedIds: string[]; layerIndex: number }>({ status: "idle", nodeIds: [], downstreamIds: [], upstreamIds: [], activeLayer: [], syncedIds: [], layerIndex: -1 });
  const propagationTimerRef = useRef<number>();
  const propagationIntervalRef = useRef<number>();
  const [feedback, setFeedback] = useState<Record<string, ActionFeedback>>({});
  const [loadError, setLoadError] = useState<string>();
  const [hasReachedNode, setHasReachedNode] = useState(false);
  const taskEpochRef = useRef(0);

  const setActionFeedback = useCallback((key: string, value: ActionFeedback) => {
    setFeedback((current) => ({ ...current, [key]: value }));
  }, []);

  const runAction = useCallback(async (
    key: string,
    operation: () => Promise<void>,
  ) => {
    setActionFeedback(key, "loading");
    try {
      await operation();
      setActionFeedback(key, "success");
      window.setTimeout(() => setActionFeedback(key, "idle"), 1_200);
    } catch (error) {
      console.error(`[DemoController:${key}]`, error);
      setActionFeedback(key, "error");
    }
  }, [setActionFeedback]);

  const refresh = useCallback(async () => {
    const nextSnapshot = await api.getProjectSnapshot(DEMO_PROJECT_ID);
    const nextParsing = await api.getParsingResult(DEMO_PROJECT_ID);
    setSnapshot(nextSnapshot);
    setParsing(nextParsing);
    const nextNode = nextSnapshot.documentTree.nodes[DEMO_NODE_ID];
    if (nextNode && !editable) {
      setDraftContent(nextNode.content);
      setDraftTitle(nextNode.title);
      setDraftSummary(nextNode.planningSummary ?? nextNode.content);
    }
  }, [api, editable]);

  useEffect(() => {
    let active = true;
    void refresh().catch((error: unknown) => {
      if (active) {
        setLoadError(error instanceof Error ? error.message : "无法读取演示数据。");
      }
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  const currentNode = snapshot?.documentTree.nodes[selectedNodeId]
    ?? snapshot?.documentTree.nodes[DEMO_NODE_ID];

  useEffect(() => {
    if (currentNode && !editable) {
      setDraftContent(currentNode.content);
      setDraftTitle(currentNode.title);
      setDraftSummary(currentNode.planningSummary ?? currentNode.content);
    }
  }, [currentNode, editable]);

  const navigateStage = useCallback((stage: Stage) => {
    if (stage === "node") setHasReachedNode(true);
    navigate(stagePaths[stage]);
  }, [navigate]);

  useEffect(() => {
    if (location.pathname.includes("/projects/demo/node") || location.pathname.includes("/projects/demo/validate")) {
      setHasReachedNode(true);
    }
  }, [location.pathname]);

  const uploadTender = useCallback((file: File) => {
    void runAction("upload", async () => {
      const result = await api.uploadTender(file);
      setUploadState("uploaded");
      setUploadedFileName(result.fileName);
      await refresh();
    });
  }, [api, refresh, runAction]);

  const refreshAfterTask = useCallback(async (
    taskId: string,
    setter: (task: TaskStatusResult) => void,
  ) => {
    const epoch = taskEpochRef.current;
    let attempts = 0;
    const poll = async (): Promise<void> => {
      if (epoch !== taskEpochRef.current) return;
      let task: TaskStatusResult;
      try {
        task = await api.getTask(taskId);
      } catch (error) {
        if (epoch !== taskEpochRef.current) return;
        throw error;
      }
      if (epoch !== taskEpochRef.current) return;
      setter(task);
      const finished = task.status === "REVIEW_REQUIRED"
        || task.status === "SUCCEEDED"
        || task.status === "FAILED"
        || task.status === "CANCELLED";
      if (finished || attempts >= 80) {
        await refresh();
        return;
      }
      attempts += 1;
      window.setTimeout(() => void poll(), 150);
    };
    await poll();
  }, [api, refresh]);

  const beginParsing = useCallback(() => {
    void runAction("continue", async () => {
      if (uploadState !== "uploaded") {
        throw new Error("请先导入招标文件。");
      }
      const taskRef = await api.startParsing(DEMO_PROJECT_ID);
      setParsingTask({
        ...idleParsingTask,
        ...taskRef,
        progress: 0,
        message: "任务已进入本地演示队列。",
      });
      navigateStage("parse");
      await refreshAfterTask(taskRef.taskId, setParsingTask);
    });
  }, [api, navigateStage, refreshAfterTask, runAction, uploadState]);

  const approveParsing = useCallback(() => {
    void runAction("approveParsing", async () => {
      if (parsingTask.status !== "REVIEW_REQUIRED") {
        throw new Error("请等待解析任务进入人工确认状态。");
      }
      const confirmedRequirementIds = snapshot?.requirements.map((item) => item.id) ?? [];
      await api.approveParsing(DEMO_PROJECT_ID, {
        confirmedRequirementIds,
        note: "总控演示：已确认 Requirement 与 Tender Fact。",
      });
      setParsingTask(await api.getTask(parsingTask.taskId));
      await refresh();
      navigateStage("basis");
    });
  }, [api, navigateStage, parsingTask, refresh, runAction, snapshot?.requirements]);

  const generateNode = useCallback(() => {
    void runAction("generateNode", async () => {
      const node = snapshot?.documentTree.nodes[DEMO_NODE_ID];
      if (!node) {
        throw new Error("应急响应与质量保障方案节点不存在。");
      }
      const taskRef = await api.generateNode({
        projectId: DEMO_PROJECT_ID,
        nodeId: DEMO_NODE_ID,
        requirementIds: node.requirementIds,
        evidenceIds: node.evidenceIds,
      });
      const initialTask: TaskStatusResult = {
        ...taskRef,
        progress: 0,
        message: "节点生成任务已进入本地演示队列。",
      };
      setGenerationTask(initialTask);
      await refreshAfterTask(taskRef.taskId, setGenerationTask);
    });
  }, [api, refreshAfterTask, runAction, snapshot]);

  const saveDraft = useCallback(() => {
    void runAction("saveDraft", async () => {
      if (!currentNode) return;
      const layers = getDownstreamLayers(currentNode.id);
      const downstream = layers.flat();
      const upstream = snapshot?.documentTree.nodes[currentNode.id]?.parentId ? [snapshot.documentTree.nodes[currentNode.id].parentId!] : [];
      setPropagation({ status: "syncing", nodeIds: downstream, sourceId: currentNode.id, downstreamIds: downstream, upstreamIds: upstream, activeLayer: layers[0] ?? [], syncedIds: [], layerIndex: layers.length ? 0 : -1 });
      if (propagationIntervalRef.current) window.clearInterval(propagationIntervalRef.current);
      if (layers.length > 1) {
        let layerIndex = 0;
        const layerDuration = Math.max(260, Math.floor(1_800 / layers.length));
        propagationIntervalRef.current = window.setInterval(() => {
          layerIndex += 1;
          if (layerIndex >= layers.length) {
            if (propagationIntervalRef.current) window.clearInterval(propagationIntervalRef.current);
            propagationIntervalRef.current = undefined;
            return;
          }
          setPropagation((current) => ({ ...current, activeLayer: layers[layerIndex], syncedIds: layers.slice(0, layerIndex).flat(), layerIndex }));
        }, layerDuration);
      }
      const savesFullContent = location.pathname.includes("/projects/demo/node") && currentNode.id === DEMO_NODE_ID;
      await api.updateDocumentNode({
        projectId: DEMO_PROJECT_ID,
        nodeId: currentNode.id,
        ...(savesFullContent ? { content: draftContent } : {}),
        title: draftTitle,
        planningSummary: draftSummary,
        revisionStatus: "manually_edited",
      });
      await new Promise<void>((resolve) => {
        propagationTimerRef.current = window.setTimeout(resolve, 1_800);
      });
      await Promise.all(downstream.map((nodeId) => api.updateDocumentNode({
        projectId: DEMO_PROJECT_ID,
        nodeId,
        planningSummary: `已根据“${draftTitle || currentNode.title}”同步更新：${snapshot?.documentTree.nodes[nodeId]?.planningSummary ?? "保持与上游章节一致。"}`,
        revisionStatus: "auto_synced",
        syncNote: `由“${draftTitle || currentNode.title}”的修改自动传播。`,
      })));
      setEditable(false);
      await refresh();
      if (propagationIntervalRef.current) window.clearInterval(propagationIntervalRef.current);
      propagationIntervalRef.current = undefined;
      setPropagation({ status: "completed", nodeIds: downstream, sourceId: currentNode.id, downstreamIds: downstream, upstreamIds: upstream, activeLayer: [], syncedIds: downstream, layerIndex: layers.length - 1 });
    });
  }, [api, currentNode, draftContent, draftSummary, draftTitle, location.pathname, refresh, runAction, snapshot?.documentTree.nodes]);

  const selectNode = useCallback((nodeId: string) => {
    if (propagation.status === "syncing") return;
    if (editable && nodeId !== selectedNodeId && !window.confirm("当前修改尚未保存。是否放弃修改并切换章节？")) return;
    setEditable(false);
    setSelectedNodeId(nodeId);
  }, [editable, propagation.status, selectedNodeId]);

  const approveDocumentReview = useCallback(() => {
    void runAction("approveDocumentReview", async () => {
      const confirmedIssueIds = snapshot?.validationReport.checks
        .filter((issue) => issue.status !== "confirmed")
        .map((issue) => issue.id) ?? [];
      await api.approveDocumentReview(DEMO_PROJECT_ID, {
        confirmedIssueIds,
        note: "总控演示：已完成人工正文和风险审核。",
      });
      await refresh();
    });
  }, [api, refresh, runAction, snapshot?.validationReport.checks]);

  const approveSubmission = useCallback(() => {
    void runAction("approveSubmission", async () => {
      await api.approveSubmission(DEMO_PROJECT_ID, {
        note: "总控演示：已完成最终提交确认。",
      });
      await refresh();
    });
  }, [api, refresh, runAction]);

  const downloadArtifact = useCallback(() => {
    void runAction("download", async () => {
      const blob = await api.downloadArtifact(DEMO_PROJECT_ID);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = demoArtifactMeta.fileName;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    });
  }, [api, runAction]);

  const resetDemo = useCallback(() => {
    void runAction("reset", async () => {
      taskEpochRef.current += 1;
      await api.resetDemo();
      if (propagationTimerRef.current) window.clearTimeout(propagationTimerRef.current);
      if (propagationIntervalRef.current) window.clearInterval(propagationIntervalRef.current);
      propagationIntervalRef.current = undefined;
      setParsingTask(idleParsingTask);
      setGenerationTask(undefined);
      setValidationTask(undefined);
      setUploadState("idle");
      setUploadedFileName(undefined);
      setSelectedRequirementId("req-response");
      setSelectedNodeId(DEMO_NODE_ID);
      setEditable(false);
      setDraftTitle("");
      setDraftSummary("");
      setPropagation({ status: "idle", nodeIds: [], downstreamIds: [], upstreamIds: [], activeLayer: [], syncedIds: [], layerIndex: -1 });
      setHasReachedNode(false);
      await refresh();
      navigateStage("workbench");
    });
  }, [api, navigateStage, refresh, runAction]);

  const pageProps = useMemo(() => ({
    snapshot,
    parsing,
    parsingTask,
    generationTask,
    validationTask,
    uploadState,
    uploadedFileName,
  }), [generationTask, parsing, parsingTask, snapshot, uploadState, uploadedFileName, validationTask]);

  if (loadError) {
    return <ErrorScreen message={loadError} onRetry={() => { setLoadError(undefined); void refresh(); }} />;
  }

  if (!snapshot || !parsing || !currentNode) {
    return <LoadingScreen message="正在加载脱敏演示项目…" />;
  }

  const hasUploadedTender = uploadState === "uploaded";
  const isParsingApproved = snapshot.gates.tenderParsing.status === "APPROVED";
  const primaryNode = snapshot.documentTree.nodes[DEMO_NODE_ID];
  const isNodeReady = Boolean(primaryNode && ["generated", "edited", "confirmed"].includes(primaryNode.status));
  const maxAvailableStage: Stage = !hasUploadedTender
    ? "workbench"
    : isNodeReady
      ? "validate"
      : hasReachedNode
        ? "node"
        : isParsingApproved
          ? "basis"
          : parsingTask.status === "REVIEW_REQUIRED" || snapshot.gates.tenderParsing.status === "REVIEW_REQUIRED"
            ? "confirm"
            : "parse";

  return (
    <Routes>
      <Route
        path="/workbench"
        element={
          <WorkbenchPage
            snapshot={snapshot}
            continueFeedback={feedback.continue}
            uploadFeedback={feedback.upload}
            uploadState={uploadState}
            uploadedFileName={uploadedFileName}
            maxAvailableStage={maxAvailableStage}
            resetFeedback={feedback.reset}
            onContinue={beginParsing}
            onReset={resetDemo}
            onNavigate={navigateStage}
            onFileSelected={uploadTender}
          />
        }
      />
      <Route
        path="/projects/demo/parse"
        element={
          hasUploadedTender ? (
            <ParsePage
              parsing={parsing}
              task={pageProps.parsingTask}
              facts={snapshot.tenderFacts}
              requirements={snapshot.requirements}
              gate={snapshot.gates.tenderParsing}
              selectedRequirementId={selectedRequirementId}
              approveFeedback={feedback.approveParsing}
              maxAvailableStage={maxAvailableStage}
              resetFeedback={feedback.reset}
              onSelectRequirement={setSelectedRequirementId}
              onApprove={() => navigateStage("confirm")}
              onReset={resetDemo}
              onNavigate={navigateStage}
            />
          ) : <Navigate to="/workbench" replace />
        }
      />
      <Route
        path="/projects/demo/confirm"
        element={
          hasUploadedTender && (parsingTask.status === "REVIEW_REQUIRED" || snapshot.gates.tenderParsing.status !== "PENDING") ? (
            <ConfirmPage
              facts={snapshot.tenderFacts}
              requirements={snapshot.requirements}
              gate={snapshot.gates.tenderParsing}
              feedback={feedback.approveParsing}
              maxAvailableStage={maxAvailableStage}
              resetFeedback={feedback.reset}
              selectedRequirementId={selectedRequirementId}
              onSelectRequirement={setSelectedRequirementId}
              onConfirm={approveParsing}
              onReset={resetDemo}
              onNavigate={navigateStage}
            />
          ) : <Navigate to={hasUploadedTender ? "/projects/demo/parse" : "/workbench"} replace />
        }
      />
      <Route
        path="/projects/demo/basis"
        element={
          hasUploadedTender && isParsingApproved ? (
            <BasisPage
              tree={snapshot.documentTree}
              basis={snapshot.generationBasis}
              facts={snapshot.tenderFacts}
              evidence={snapshot.evidence}
              selectedNodeId={selectedNodeId}
              onSelectNode={selectNode}
              draftTitle={draftTitle}
              draftSummary={draftSummary}
              editing={editable}
              propagation={propagation}
              onStartEdit={() => setEditable(true)}
              onCancelEdit={() => { setEditable(false); setDraftTitle(currentNode.title); setDraftSummary(currentNode.planningSummary ?? currentNode.content); }}
              onTitleChange={setDraftTitle}
              onSummaryChange={setDraftSummary}
              onSave={saveDraft}
              onContinue={() => { setSelectedNodeId(DEMO_NODE_ID); navigateStage("node"); }}
              maxAvailableStage={maxAvailableStage}
              resetFeedback={feedback.reset}
              onReset={resetDemo}
              onNavigate={navigateStage}
            />
          ) : <Navigate to={hasUploadedTender ? "/projects/demo/parse" : "/workbench"} replace />
        }
      />
      <Route
        path="/projects/demo/node"
        element={
          hasUploadedTender && isParsingApproved ? (
            <NodePage
              node={currentNode}
              tree={snapshot.documentTree}
              requirements={snapshot.requirements}
              evidence={snapshot.evidence}
              basis={snapshot.generationBasis}
              generationTask={generationTask}
              content={draftContent}
              editable={editable}
              selectedNodeId={selectedNodeId}
              propagation={propagation}
              onSelectNode={selectNode}
              draftTitle={draftTitle}
              draftSummary={draftSummary}
              onTitleChange={setDraftTitle}
              onSummaryChange={setDraftSummary}
              generateFeedback={feedback.generateNode}
              saveFeedback={feedback.saveDraft}
              maxAvailableStage={maxAvailableStage}
              resetFeedback={feedback.reset}
              onGenerate={generateNode}
              onStartEdit={() => setEditable(true)}
              onCancelEdit={() => {
                setDraftContent(currentNode.content);
                setEditable(false);
              }}
              onChange={setDraftContent}
              onSave={saveDraft}
              onReset={resetDemo}
              onNavigate={navigateStage}
            />
          ) : <Navigate to={hasUploadedTender ? "/projects/demo/parse" : "/workbench"} replace />
        }
      />
      <Route
        path="/projects/demo/validate"
        element={
          hasUploadedTender && isParsingApproved && isNodeReady ? (
            <ValidatePage
              report={snapshot.validationReport}
              gates={snapshot.gates}
              artifact={demoArtifactMeta}
              reviewFeedback={feedback.approveDocumentReview}
              submissionFeedback={feedback.approveSubmission}
              downloadFeedback={feedback.download}
              resetFeedback={feedback.reset}
              maxAvailableStage={maxAvailableStage}
              onApproveReview={approveDocumentReview}
              onApproveSubmission={approveSubmission}
              onDownload={downloadArtifact}
              onReset={resetDemo}
              onNavigate={navigateStage}
            />
          ) : <Navigate to={hasUploadedTender && isParsingApproved ? "/projects/demo/node" : hasUploadedTender ? "/projects/demo/parse" : "/workbench"} replace />
        }
      />
      <Route path="*" element={<Navigate to="/workbench" replace />} />
    </Routes>
  );
}
