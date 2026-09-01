import type { ExportArtifact } from "../domain/types";
import artifactDataUrl from "./demo-response-matrix.docx?inline";

/**
 * 将 Vite 构建时内联的预置 DOCX 资源转换为 Blob。
 * 这里不发起 fetch，Mock API 在断网情况下仍可导出文件。
 */
export function createDemoArtifactBlob(): Blob {
  const base64 = artifactDataUrl.slice(artifactDataUrl.indexOf(",") + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

export const demoArtifactMeta: ExportArtifact = {
  fileName: "demo-response-matrix.docx",
  kind: "docx",
  size: 38259,
};
