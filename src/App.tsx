import { DemoProvider } from "./app/DemoProvider";
import { AppRouter } from "./app/router";

export default function App() {
  return (
    <DemoProvider>
      <AppRouter />
    </DemoProvider>
  );
}
