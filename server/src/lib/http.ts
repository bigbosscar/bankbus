import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/** Алдааг HTTP статустай буцаах зориулалттай error. */
export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) => new ApiError(400, message, details);
export const unauthorized = (message = 'Нэвтрэх шаардлагатай') => new ApiError(401, message);
export const forbidden = (message = 'Хандах эрхгүй') => new ApiError(403, message);
export const notFound = (message = 'Олдсонгүй') => new ApiError(404, message);
export const conflict = (message: string, details?: unknown) => new ApiError(409, message, details);

/** zod схемээр body/query-г шалгана. */
export function parse<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw badRequest(
      'Мэдээлэл буруу байна',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    );
  }
  return result.data;
}

/** ':id' төрлийн эерэг бүхэл параметрийг уншина. */
export function idParam(value: unknown, label = 'ID'): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest(`${label} буруу байна`);
  }
  return id;
}

/** Query-аас бүхэл тоо унших (default-тай). */
export function intQuery(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

/** async route-ийн алдааг express рүү дамжуулна (Express 5-д ч хэрэгтэй). */
export function route(
  handler: (req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1]) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}
