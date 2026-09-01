import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type PropsWithChildren,
} from "react";
import type { DemoAction, DemoState } from "../domain/types";

const initialState: DemoState = {
  projectId: "demo-project-001",
  stage: "workbench",
  parsingTaskId: undefined,
  generationTaskId: undefined,
  validationTaskId: undefined,
  selectedRequirementId: undefined,
  selectedNodeId: "node-emergency-quality",
  gates: {
    tenderParsing: "PENDING",
    documentReview: "PENDING",
    submission: "PENDING",
  },
  draftContent: "",
  draftDirty: false,
};

function reducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case "setStage":
      return { ...state, stage: action.stage };
    case "setSelectedRequirement":
      return { ...state, selectedRequirementId: action.requirementId };
    case "setSelectedNode":
      return { ...state, selectedNodeId: action.nodeId };
    case "setTask":
      return { ...state, [`${action.taskType}TaskId`]: action.taskId } as DemoState;
    case "setGate":
      return { ...state, gates: { ...state.gates, [action.gate]: action.status } };
    case "setDraft":
      return { ...state, draftContent: action.content, draftDirty: action.dirty };
    case "reset":
      return initialState;
    default:
      return state;
  }
}

type DemoContextValue = {
  state: DemoState;
  dispatch: Dispatch<DemoAction>;
};

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) {
    throw new Error("useDemo must be used inside DemoProvider");
  }
  return value;
}
