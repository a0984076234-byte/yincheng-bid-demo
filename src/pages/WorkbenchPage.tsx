import { useEffect, useRef, useState } from "react";
import { DEMO_FILE_NAME } from "../data";
import type { ProjectSnapshot, Stage } from "../domain/types";
import { AppShell } from "../layouts/AppShell";
import { ActionButton, type ActionFeedback } from "../components";

type UploadState = "idle" | "uploaded";

export type WorkbenchPageProps = {
  snapshot: ProjectSnapshot;
  continueFeedback?: ActionFeedback;
  uploadFeedback?: ActionFeedback;
  uploadState?: UploadState;
  uploadedFileName?: string;
  maxAvailableStage: Stage;
  resetFeedback?: ActionFeedback;
  onContinue: () => void;
  onReset: () => void;
  onNavigate: (stage: Stage) => void;
  onFileSelected?: (file: File) => void | Promise<void>;
};

function createDemoFile() {
  return new File(
    ["银城物业服务项目\n脱敏招标文件演示载荷"],
    DEMO_FILE_NAME,
    { type: "application/pdf" },
  );
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileType(fileName: string) {
  return fileName.split(".").pop()?.toUpperCase() ?? "FILE";
}

export function WorkbenchPage({
  snapshot: _snapshot,
  continueFeedback,
  uploadFeedback,
  uploadState,
  uploadedFileName,
  maxAvailableStage,
  resetFeedback,
  onContinue,
  onReset,
  onNavigate,
  onFileSelected,
}: WorkbenchPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File>();
  const [localUploadState, setLocalUploadState] = useState<UploadState>(uploadState ?? "idle");

  useEffect(() => {
    if (uploadState === "idle") {
      setSelectedFile(undefined);
      setLocalUploadState("idle");
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [uploadState]);

  const effectiveUploadState = uploadState ?? localUploadState;
  const effectiveFileName = uploadedFileName ?? selectedFile?.name;
  const isDemoFile = effectiveFileName === DEMO_FILE_NAME;
  const fileSize = selectedFile ? formatFileSize(selectedFile.size) : "—";
  const canStart = effectiveUploadState === "uploaded" && Boolean(effectiveFileName) && uploadFeedback !== "loading";

  const handleFile = (file?: File) => {
    if (!file) return;
    setSelectedFile(file);
    setLocalUploadState("uploaded");
    void onFileSelected?.(file);
  };

  const chooseLocalFile = () => inputRef.current?.click();

  return (
    <AppShell
      stage="workbench"
      title="导入招标书"
      subtitle="使用脱敏样例演示从招标条款到投标响应的审校流程。"
      maxAvailableStage={maxAvailableStage}
      showReset={effectiveUploadState === "uploaded"}
      resetBusy={resetFeedback === "loading"}
      onReset={onReset}
      onNavigate={onNavigate}
    >
      <section className={`task-surface intake-surface ${canStart ? "is-ready" : ""}`} aria-label="招标文件导入">
        <input
          ref={inputRef}
          className="sr-only"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />

        {effectiveUploadState === "uploaded" && effectiveFileName ? (
          <div className="selected-file" role="status">
            <span className="file-mark" aria-hidden="true">✓</span>
            <div>
              <small>文件已就绪</small>
              <strong>{effectiveFileName}</strong>
              <span>{isDemoFile ? "内置演示样例" : `${getFileType(effectiveFileName)} · ${fileSize} · 将加载内置样例`}</span>
            </div>
          </div>
        ) : (
          <div className="empty-file">
            <span className="file-outline" aria-hidden="true" />
            <strong>选择演示入口</strong>
            <span>全程在浏览器中运行。选择本地文件时，仅使用文件名和大小，解析结果来自内置样例。</span>
          </div>
        )}

        <div className="surface-actions">
          {effectiveUploadState === "uploaded" ? (
            <>
              <ActionButton variant="secondary" onClick={chooseLocalFile}>重新选择</ActionButton>
              <ActionButton feedback={continueFeedback} disabled={!canStart} onClick={onContinue}>开始模拟解析</ActionButton>
            </>
          ) : (
            <>
              <ActionButton variant="secondary" onClick={chooseLocalFile}>选择本地文件</ActionButton>
              <ActionButton feedback={uploadFeedback} onClick={() => handleFile(createDemoFile())}>载入脱敏演示文件</ActionButton>
            </>
          )}
        </div>
      </section>
    </AppShell>
  );
}
