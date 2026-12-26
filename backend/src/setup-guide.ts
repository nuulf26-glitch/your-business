import { Prisma } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';
import { DbService } from './database';

export const setupGuideType = 'setup-guide';
const categories = ['store', 'restaurant', 'salon', 'services', 'portfolio', 'general'];
const guideIds = ['dashboard', 'setup', 'creation', 'editor', 'products', 'payments', 'orders', 'bookings', 'publishing'];

export async function readSetupGuide(db: DbService, business: any, user: any) {
  const businessId = business.id;
  const [records, product] = await Promise.all([
    db.businessRecord.findMany({
      where: { businessId, type: { in: [setupGuideType, 'merchantPaymentManualOptions'] } },
      select: { id: true, type: true, data: true },
    }),
    db.product.findFirst({
      where: { businessId, OR: [{ data: { path: ['status'], equals: 'active' } }, { data: { path: ['status'], equals: Prisma.AnyNull } }] },
      select: { id: true },
    }),
  ]);
  const prefix = `setup:${businessId}:${user.id}:`;
  const progress = Object.fromEntries(records.filter(row => row.type === setupGuideType && row.id.startsWith(prefix))
    .map(row => [row.id.slice(prefix.length), row.data]));
  const settings = business.settings || {};
  const catalog = settings.businessCatalog || settings.catalog || {};
  const commerce = settings.commerceSettings || {};
  const draft = business.website?.draft || {};
  const manual = records.find(row => row.type === 'merchantPaymentManualOptions')?.data as any;
  const storedCategory = catalog.businessCategory || settings.businessCategory || business.category;
  const category = categories.includes(storedCategory) ? storedCategory : 'store';
  const offering = ({ restaurant: 'menu', salon: 'services', services: 'services', portfolio: 'projects' } as Record<string, string>)[category];
  const servicesWithStaff = catalog.services?.some((service: any) =>
    service.active !== false && Number.isInteger(Number(service.duration)) &&
    Number(service.duration) >= 5 && Number(service.duration) <= 480 &&
    catalog.staff?.some((member: any) => member.active !== false && member.serviceIds?.includes(service.id)));
  const hasHours = Object.values(catalog.hours || {}).some((day: any) => day && !day.closed && day.open && day.close && day.open < day.close);
  return {
    businessId,
    name: user.fullName || business.name,
    category,
    newCustomer: records.some(row => row.type === setupGuideType && row.id === `setup-eligible:${user.id}`),
    progress,
    complete: {
      info: !!business.name?.trim() && !!(settings.businessEmail || settings.contactEmail || settings.phone || settings.contactPhone),
      branding: !!(draft.logo || settings.logoUrl || settings.logo),
      website: !!(draft.pages?.some((page: any) => page.sections?.length) || draft.sections?.length || business.website?.published),
      offerings: offering ? !!catalog[offering]?.some((item: any) => item.name?.trim() && item.active !== false) : !!product,
      payments: !!(manual?.bankTransfer?.enabled || manual?.externalPaymentLink?.enabled),
      shipping: !!(commerce.shippingZones?.some((zone: any) => zone.enabled !== false) || commerce.pickupEnabled),
      bookings: hasHours && (category === 'restaurant' ? !!catalog.tables?.some((item: any) => item.active !== false && Number(item.capacity) >= 1) : !!servicesWithStaff),
      preview: !!progress.preview && !!(draft.pages?.length || draft.sections?.length || business.website?.published),
      publish: !!business.website?.published,
    },
  };
}

export async function writeSetupGuide(db: DbService, business: any, userId: string, input: Record<string, unknown>) {
  const { key, status, step } = input;
  let data: { status: string; step?: string; revision?: number };
  if (key === 'welcome' && status === 'dismissed') {
    data = { status };
  } else if (key === 'preview' && Number.isInteger(input.revision) && input.revision === business.website?.revision) {
    data = { status: 'complete', revision: input.revision as number };
  } else if (typeof key === 'string' && guideIds.includes(key) && (status === 'paused' || status === 'complete')
    && typeof step === 'string' && /^[a-z-]{1,44}$/.test(step)) {
    data = { status, step };
  } else {
    throw new BadRequestException('Invalid setup guide progress.');
  }
  const id = `setup:${business.id}:${userId}:${key}`;
  await db.businessRecord.upsert({
    where: { id },
    create: { id, businessId: business.id, type: setupGuideType, data },
    update: { data },
  });
  return data;
}

export function setupGuideEligibility(userId: string) {
  return { id: `setup-eligible:${userId}`, type: setupGuideType, data: { status: 'eligible' } };
}
