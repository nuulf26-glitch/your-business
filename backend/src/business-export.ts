import { NotFoundException, PayloadTooLargeException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { DbService } from "./database";

const fields = new Set(
  "id name brandName title subtitle description sections pages type text content heading published draft revision createdAt updatedAt publishedAt data items productId quantity price sellingPrice stock sku variantId variantName status email phone customerName firstName lastName shippingAddress address city country postalCode start end date serviceName staffName guests timeZone message subject amountCents currency subtotal discount tax total shipping paymentStatus fulfillmentStatus trackingNumber".split(
    " ",
  ),
);
// Never spread raw JSON or legacy identifiers into a download.
export function exportFields(value: unknown, depth = 0): unknown {
  if (depth > 16) return null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((v) => exportFields(v, depth + 1));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => fields.has(key))
        .map(([key, v]) => [key, exportFields(v, depth + 1)]),
    );
  if (
    typeof value === "string" &&
    /(?:https?:\/\/\S*\?|bearer\s+|(?:sk|rk)_(?:test|live)_|whsec_|-----BEGIN .*KEY-----)/i.test(
      value,
    )
  )
    return "[redacted]";
  return value;
}
const types = [
  "bookings",
  "pickupOrders",
  "inquiries",
  "cmsEntry",
  "cmsCollection",
];
export async function businessExport(
  db: DbService,
  ownerId: string,
  id?: string,
) {
  return db.$transaction(
    async (tx) => {
      const b = await tx.business.findFirst({
        where: { ownerId, ...(id ? { id } : {}) },
        orderBy: { id: "asc" },
        select: { id: true, name: true, slug: true },
      });
      if (!b) throw new NotFoundException("Business not found");
      const where = { businessId: b.id };
      const limit = 4 * 1024 * 1024;
      const tooLarge = () =>
        new PayloadTooLargeException(
          "Export exceeds 4 MiB or 2000 records. Use individual reports or contact support for a larger export.",
        );
      // Bound the snapshot before materializing merchant JSON in Node.
      let bytes = 0,
        rows = 0;
      for (const table of [
        "Website",
        "Product",
        "Customer",
        "Order",
        "BusinessRecord",
      ]) {
        const filter =
          table === "BusinessRecord"
            ? Prisma.sql`AND type IN (${Prisma.join(types)})`
            : Prisma.empty;
        const [size] = await tx.$queryRaw<
          { n: number; bytes: number }[]
        >(Prisma.sql`
 SELECT COUNT(*)::int AS n, COALESCE(SUM(octet_length(row_to_json(r)::text)),0)::float8 AS bytes
 FROM (SELECT * FROM ${Prisma.raw('"' + table + '"')} WHERE "businessId"=${b.id} ${filter} LIMIT 2001) r`);
        rows += size.n;
        bytes += size.bytes;
        if (rows > 2000 || bytes > limit) throw tooLarge();
      }
      const result = {
        name: b.name,
        slug: b.slug,
        website: exportFields(await tx.website.findUnique({ where })),
        products: exportFields(await tx.product.findMany({ where })),
        customers: exportFields(await tx.customer.findMany({ where })),
        orders: exportFields(await tx.order.findMany({ where })),
        records: exportFields(
          await tx.businessRecord.findMany({
            where: { ...where, type: { in: types } },
          }),
        ),
      };
      if (Buffer.byteLength(JSON.stringify(result)) > limit) throw tooLarge();
      return result;
    },
    { isolationLevel: "RepeatableRead", timeout: 10000 },
  );
}
