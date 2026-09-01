import type {
  TaskRef,
  TaskStatus,
  TaskStatusResult,
  TaskStageLog,
} from "../domain/types";

type TaskCompletion = () => void;

type CreateTaskOptions = {
  durationMs: number;
  stopAtReview?: boolean;
  runningMessage: string;
  successMessage: string;
  reviewMessage: string;
  stages?: Array<{
    afterMs: number;
    phase: string;
    label: string;
    message: string;
    progress: number;
  }>;
  onReview?: TaskCompletion;
  onSuccess?: TaskCompletion;
};

type TaskRecord = TaskStatusResult & {
  timerIds: ReturnType<typeof setTimeout>[];
  options: CreateTaskOptions;
};

/**
 * 浏览器内的本地任务状态模拟器。
 * 它只模拟正式后端的异步任务语义，不发起 HTTP 请求。
 */
export class TaskSimulator {
  private readonly tasks = new Map<string, TaskRecord>();

  private sequence = 0;

  create(taskType: TaskRef["taskType"], options: CreateTaskOptions): TaskRef {
    const taskId = `demo-task-${String(++this.sequence).padStart(3, "0")}`;
    const record: TaskRecord = {
      taskId,
      taskType,
      status: "PENDING",
      progress: 0,
      message: "任务已进入本地演示队列。",
      timerIds: [],
      options,
    };

    this.tasks.set(taskId, record);
    this.schedule(record);

    return this.toRef(record);
  }

  get(taskId: string): TaskStatusResult | undefined {
    const task = this.tasks.get(taskId);
    return task ? this.toStatus(task) : undefined;
  }

  approveReview(taskId: string): TaskStatusResult | undefined {
    const task = this.tasks.get(taskId);
    if (!task || task.status !== "REVIEW_REQUIRED") {
      return task ? this.toStatus(task) : undefined;
    }

    task.status = "SUCCEEDED";
    task.progress = 100;
    task.message = task.options.successMessage;
    this.invoke(task.options.onSuccess);
    return this.toStatus(task);
  }

  fail(taskId: string, message: string): TaskStatusResult | undefined {
    const task = this.tasks.get(taskId);
    if (!task) {
      return undefined;
    }

    this.clearTimers(task);
    task.status = "FAILED";
    task.message = message;
    task.error = message;
    return this.toStatus(task);
  }

  reset(): void {
    for (const task of this.tasks.values()) {
      this.clearTimers(task);
    }
    this.tasks.clear();
    this.sequence = 0;
  }

  private schedule(task: TaskRecord): void {
    const runningTimer = setTimeout(() => {
      if (task.status !== "PENDING") return;
      task.status = "RUNNING";
      task.progress = task.options.stages?.[0]?.progress ?? 30;
      task.phase = task.options.stages?.[0]?.phase;
      task.message = task.options.stages?.[0]?.message ?? task.options.runningMessage;
      task.recentLogs = task.options.stages?.[0]
        ? [{ id: task.options.stages[0].phase, label: task.options.stages[0].label, progress: task.options.stages[0].progress }]
        : undefined;
    }, 80);

    const stageTimers = (task.options.stages ?? []).slice(1).map((stage) => setTimeout(() => {
      if (task.status !== "RUNNING") return;
      task.phase = stage.phase;
      task.progress = stage.progress;
      task.message = stage.message;
      const nextLog: TaskStageLog = { id: stage.phase, label: stage.label, progress: stage.progress };
      task.recentLogs = [...(task.recentLogs ?? []), nextLog].slice(-3);
    }, stage.afterMs));

    const progressTimers = Array.from(
      { length: Math.floor(task.options.durationMs / 400) - 1 },
      (_, index) => {
        const afterMs = (index + 1) * 400;
        return setTimeout(() => {
          if (task.status !== "RUNNING") return;
          const interpolated = Math.min(96, Math.round((afterMs / task.options.durationMs) * 100));
          task.progress = Math.max(task.progress, interpolated);
        }, afterMs);
      },
    );

    const completionTimer = setTimeout(() => {
      if (task.status !== "RUNNING") {
        return;
      }

      task.progress = 100;
      task.phase = task.options.stages?.at(-1)?.phase;
      task.message = task.options.stages?.at(-1)?.message ?? task.options.successMessage;
      if (task.options.stopAtReview) {
        task.status = "REVIEW_REQUIRED";
        task.message = task.options.reviewMessage;
        this.invoke(task.options.onReview);
        return;
      }

      task.status = "SUCCEEDED";
      task.message = task.options.successMessage;
      this.invoke(task.options.onSuccess);
    }, task.options.durationMs);

    task.timerIds.push(runningTimer, ...stageTimers, ...progressTimers, completionTimer);
  }

  private invoke(callback?: TaskCompletion): void {
    try {
      callback?.();
    } catch {
      // Mock 回调异常不应让页面出现未处理的 Promise 错误。
    }
  }

  private clearTimers(task: TaskRecord): void {
    for (const timerId of task.timerIds) {
      clearTimeout(timerId);
    }
    task.timerIds = [];
  }

  private toRef(task: TaskRecord): TaskRef {
    return {
      taskId: task.taskId,
      taskType: task.taskType,
      status: task.status,
    };
  }

  private toStatus(task: TaskRecord): TaskStatusResult {
    return {
      taskId: task.taskId,
      taskType: task.taskType,
      status: task.status,
      progress: task.progress,
      message: task.message,
      error: task.error,
      phase: task.phase,
      recentLogs: task.recentLogs,
    };
  }
}

export function isTerminalTaskStatus(status: TaskStatus): boolean {
  return status === "SUCCEEDED" || status === "FAILED" || status === "CANCELLED";
}
