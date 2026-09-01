import type {
  GateName,
  GateRecord,
  GateResult,
  GateSet,
  GateStatus,
} from "../domain/types";

const gateLabels: Record<GateName, string> = {
  tenderParsing: "Tender Parsing Gate",
  documentReview: "Document Review Gate",
  submission: "Submission Gate",
};

function now(): string {
  return new Date().toISOString();
}

function cloneGateSet(gates: GateSet): GateSet {
  return JSON.parse(JSON.stringify(gates)) as GateSet;
}

/** 三个 Gate 独立存储，避免一个布尔值代表整条审核链。 */
export class GateSimulator {
  private gates: GateSet;

  constructor(initial: GateSet) {
    this.gates = cloneGateSet(initial);
  }

  getSnapshot(): GateSet {
    return cloneGateSet(this.gates);
  }

  markReviewRequired(gate: GateName, note: string): GateResult {
    const record = this.gates[gate];
    if (record.status === "PENDING") {
      record.status = "REVIEW_REQUIRED";
    }
    record.note = note;
    return this.toResult(gate, record);
  }

  approve(gate: GateName, note?: string): GateResult {
    const record = this.gates[gate];
    if (record.status === "PENDING") {
      record.status = "REVIEW_REQUIRED";
    }
    record.status = "APPROVED";
    record.confirmedAt = now();
    record.note = note ?? `已完成 ${gateLabels[gate]} 人工确认。`;
    return this.toResult(gate, record);
  }

  setStatus(gate: GateName, status: GateStatus, note?: string): GateResult {
    const record = this.gates[gate];
    record.status = status;
    record.note = note;
    if (status === "APPROVED") {
      record.confirmedAt = now();
    } else {
      delete record.confirmedAt;
    }
    return this.toResult(gate, record);
  }

  reset(initial: GateSet): void {
    this.gates = cloneGateSet(initial);
  }

  private toResult(gate: GateName, record: GateRecord): GateResult {
    return {
      gate,
      status: record.status,
      confirmedAt: record.confirmedAt,
      note: record.note,
    };
  }
}
