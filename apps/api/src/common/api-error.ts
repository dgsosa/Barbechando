import { HttpException, HttpStatus } from "@nestjs/common";
import type { ApiErrorBody, ErrorCode } from "@barbechando/contracts";

export function apiError(
  code: ErrorCode,
  message: string,
  status: HttpStatus,
  details: ApiErrorBody["error"]["details"] = [],
  requestId = `req_${cryptoRandomId()}`,
): HttpException {
  return new HttpException(
    {
      error: { code, message, details },
      requestId,
    } satisfies ApiErrorBody,
    status,
  );
}

function cryptoRandomId(): string {
  return `mock_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
