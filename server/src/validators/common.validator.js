/**
 * Schema dùng chung cho UUID, số tiền nguyên và phân trang.
 */
import { z } from "zod";

export const uuid = z.string().uuid();
export const money = z
  .union([z.string().regex(/^\d{1,15}$/), z.number().int().min(0).max(999999999999999)])
  .transform(String);
export const positiveMoney = money.refine((v) => BigInt(v) > 0n, "Số tiền phải lớn hơn 0");
export function pageOf(url) {
  return z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
    })
    .parse({
      page: url.searchParams.get("page") || undefined,
      limit: url.searchParams.get("limit") || undefined,
    });
}
