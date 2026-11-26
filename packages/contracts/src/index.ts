export const ERROR_CODES = [
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "VALIDATION_ERROR",
  "CONFLICT",
  "SERVICE_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details: ApiErrorDetail[];
  };
  requestId: string;
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

export type Id = string;

export type Decimal = string;

export type BusinessDate = string;

export type UtcInstant = string;

export interface HealthResponse {
  status: "ok";
}
