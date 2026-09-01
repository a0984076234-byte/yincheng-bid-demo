import { BrowserRouter } from "react-router-dom";
import { DemoController } from "./DemoController";

export function AppRouter() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <DemoController />
    </BrowserRouter>
  );
}
