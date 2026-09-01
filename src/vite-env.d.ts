/// <reference types="vite/client" />

declare module "*.docx?inline" {
  const source: string;
  export default source;
}
