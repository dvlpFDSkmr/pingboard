// types/index.ts
export type CheckInfo = {
  id: number;
  ok: boolean;
  statusCode: number | null;
  responseMs: number;
  error: string | null;
  createdAt: string;
};

export type MonitorView = {
  id: number;
  name: string;
  url: string;
  intervalMin: number;
  active: boolean;
  createdAt: string;
  status: "UP" | "DOWN" | "UNKNOWN";
  lastCheck: CheckInfo | null;
  recent: boolean[];
  uptimePercent: number | null;
  due: boolean;
};

export type FieldError = {
  field: string;
  message: string;
};
