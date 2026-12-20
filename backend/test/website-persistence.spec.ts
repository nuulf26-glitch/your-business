import { WebsiteController } from '../src/routes';
import { publicationDifferencePaths } from '../src/website-policy';

describe('website draft and publish persistence', () => {
  function createFixture(withWebsite = true) {
    const published = { brandName: 'LUNE', sections: [{ id: 'live-hero', type: 'hero', title: 'Live version' }] };
    const website: any = withWebsite ? { id: 'website', businessId: 'business', draft: published, published, revision: 1, publishedAt: new Date('2026-01-01T00:00:00Z') } : {};
    const business = { id: 'business', ownerId: 'owner', slug: 'lune', name: 'LUNE', category: 'retail', website };
    const websiteVersion = { create: jest.fn().mockResolvedValue({ id: 'version-1' }) };
    const websiteStore = () => ({
      findUnique: jest.fn(async () => withWebsite || website.id ? website : null),
      create: jest.fn(async ({ data }: any) => { Object.assign(website, { id: 'website', businessId: 'business', ...data }); return website; }),
      updateMany: jest.fn(async ({ where, data }: any) => {
        if (!website.id || website.revision !== where.revision) return { count: 0 };
        Object.assign(website, { ...data, revision: website.revision + (data.revision?.increment || 0) });
        return { count: 1 };
      }),
    });
    const tx = {
      website: websiteStore(),
      websiteVersion,
    };
    const db: any = {
      subscription: { findUnique: jest.fn().mockResolvedValue({ status: 'ACTIVE', billingType: 'ONE_TIME' }) },
      business: {
        findFirst: jest.fn(async ({ where }: any) => where.ownerId === 'owner' ? business : null),
        findUnique: jest.fn(async ({ where }: any) => where.slug === business.slug ? business : null),
      },
      website: {
        ...websiteStore(),
      },
      $transaction: jest.fn(async (callback: (value: any) => Promise<unknown>) => callback({ ...tx, subscription:db.subscription, website: websiteStore() })),
    };
    return { controller: new WebsiteController(db), db, website, websiteVersion, business };
  }

  it('keeps an inactive owner’s edits private and rejects publication', async () => {
    const { controller, db, website, websiteVersion } = createFixture();
    db.subscription.findUnique.mockResolvedValue({ status: 'INACTIVE', billingType: 'ONE_TIME' });
    const req = { user: { id: 'owner' } } as any;
    const draft = { model: { brandName: 'LUNE', sections: [{ id: 'hero', type: 'hero', title: 'Private draft' }] } } as any;
    await controller.saveDraft(req, draft);
    await expect(controller.publish(req, draft)).rejects.toThrow('Subscription required to publish');
    expect(website.draft.sections[0].title).toBe('Private draft');
    expect(website.published.sections[0].title).toBe('Live version');
    expect(websiteVersion.create).not.toHaveBeenCalled();
  });

  it('keeps draft edits private until publish, then stores a public snapshot and version', async () => {
    const { controller, db, website, websiteVersion, business } = createFixture();
    const draft = { editorVersion: 2, brandName: 'LUNE', sections: [{ id: 'hero', type: 'hero', title: 'Unpublished draft' }] };
    await controller.saveDraft({ user: { id: 'owner' } } as any, { model: draft } as any);

    expect(db.business.findFirst).toHaveBeenCalledWith({ where: { ownerId: 'owner' } });
    expect(website.draft.sections[0].title).toBe('Unpublished draft');
    expect(website.published.sections[0].title).toBe('Live version');
    expect(await controller.publicSite({ params: { slug: 'lune' } } as any)).toMatchObject({ published: true, website: { brandName: 'LUNE', sections: [{ title: 'Live version' }] } });

    const nextDraft = { editorVersion: 2, brandName: 'LUNE', sections: [{ id: 'hero', type: 'hero', title: 'Published design' }] };
    await controller.publish({ user: { id: 'owner' } } as any, { model: nextDraft } as any);

    expect(website.published.sections[0].title).toBe('Published design');
    expect(website.revision).toBe(3);
    expect(websiteVersion.create).toHaveBeenCalledWith({ data: { websiteId: 'website', snapshot: website.draft } });
    expect(website.draft).not.toHaveProperty('editorMode');
    expect(business.slug).toBe('lune');

    const liveSnapshot = website.published;
    const liveTimestamp = website.publishedAt;
    await controller.saveDraft({ user: { id: 'owner' } } as any, { model: { ...nextDraft, sections: [{ id: 'hero', type: 'hero', title: 'Next unpublished edit' }] } } as any);
    expect(website.draft.sections[0].title).toBe('Next unpublished edit');
    expect(website.published).toBe(liveSnapshot);
    expect(website.publishedAt).toBe(liveTimestamp);
    const publicAfterDraftSave: any = await controller.publicSite({ params: { slug: 'lune' } } as any);
    expect(publicAfterDraftSave.website.sections[0].title).toBe('Published design');
  });

  it('publishes the current design atomically even when no prior draft row exists', async () => {
    const { controller, website, websiteVersion, db } = createFixture(false);
    const model = { editorVersion: 2, brandName: 'NEW', sections: [{ id: 'hero', type: 'hero', title: 'First publish' }] };
    await controller.publish({ user: { id: 'owner' } } as any, { model } as any);
    expect(website.published.sections[0].title).toBe('First publish');
    expect(website.draft.sections[0].title).toBe('First publish');
    expect(website.publishedAt).toBeInstanceOf(Date);
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(websiteVersion.create).toHaveBeenCalledWith({ data: { websiteId: 'website', snapshot: website.draft } });
  });

  it('does not let a different account save or publish this business website', async () => {
    const { controller, db } = createFixture();
    await expect(controller.saveDraft({ user: { id: 'another-owner' } } as any, { model: { brandName: 'Injected', sections: [] } } as any)).rejects.toThrow('Create a business first');
    await expect(controller.publish({ user: { id: 'another-owner' } } as any, { model: { brandName: 'Injected', sections: [{ id: 'hero', type: 'hero' }] } } as any)).rejects.toThrow('Create a business before publishing');
    expect(db.website.updateMany).not.toHaveBeenCalled();
    expect(db.website.create).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('reports only persisted public field paths for the signed-in owner on staging', async () => {
    const { controller, website, db } = createFixture();
    website.draft = { brandName: 'LUNE', sections: [{ id: 'hero', type: 'hero', title: 'Private draft copy' }], privateNote: 'do not return' };
    website.published = { brandName: 'LUNE', sections: [{ id: 'hero', type: 'hero', title: 'Live copy' }] };
    const previous = process.env.PUBLIC_APP_URL;
    process.env.PUBLIC_APP_URL = 'https://getcyb-staging-web.onrender.com';
    try {
      const result = await controller.publicationDiagnostic({ user: { id: 'owner' } } as any);
      expect(result).toEqual({ status: 'Unpublished changes', hasDraft: true, hasPublished: true, hasPublishedAt: true, changedPathCount: 1, changedPaths: ['sections[0].title'], truncated: false });
      expect(JSON.stringify(result)).not.toContain('Private draft copy');
      expect(JSON.stringify(result)).not.toContain('Live copy');
      expect(JSON.stringify(result)).not.toContain('do not return');
      expect(db.business.findFirst).toHaveBeenCalledWith({ where: { ownerId: 'owner' } });
    } finally {
      if (previous === undefined) delete process.env.PUBLIC_APP_URL; else process.env.PUBLIC_APP_URL = previous;
    }
  });

  it('does not expose publication diagnostics outside the staging host', async () => {
    const { controller, db } = createFixture();
    const previous = process.env.PUBLIC_APP_URL;
    process.env.PUBLIC_APP_URL = 'https://getcyb.fit';
    try {
      await expect(controller.publicationDiagnostic({ user: { id: 'owner' } } as any)).rejects.toThrow();
      expect(db.business.findFirst).not.toHaveBeenCalled();
    } finally {
      if (previous === undefined) delete process.env.PUBLIC_APP_URL; else process.env.PUBLIC_APP_URL = previous;
    }
  });

  it('does not diagnose another account website', async () => {
    const { controller, db } = createFixture();
    const previous = process.env.PUBLIC_APP_URL;
    process.env.PUBLIC_APP_URL = 'https://getcyb-staging-web.onrender.com';
    try {
      await expect(controller.publicationDiagnostic({ user: { id: 'another-owner' } } as any)).rejects.toThrow('Create a business first');
      expect(db.website.findUnique).not.toHaveBeenCalled();
    } finally {
      if (previous === undefined) delete process.env.PUBLIC_APP_URL; else process.env.PUBLIC_APP_URL = previous;
    }
  });

  it('ignores section aliases and JSON object key order but detects actual public content changes', () => {
    const published = { brandName: 'LUNE', pages: [{ id: 'home', sections: [{ id: 'hero', style: { color: '#000', fontSize: 56 }, title: 'Live' }] }] };
    const same = { pages: [{ sections: [{ title: 'Live', style: { fontSize: 56, color: '#000' }, id: 'hero' }], id: 'home' }], sections: [{ id: 'compat', title: 'legacy alias' }], brandName: 'LUNE' };
    expect(publicationDifferencePaths(same, published)).toEqual([]);
    const changed = { ...same, pages: [{ ...same.pages[0], sections: [{ ...same.pages[0].sections[0], title: 'Draft' }] }] };
    expect(publicationDifferencePaths(changed, published)).toEqual(['pages[0].sections[0].title']);
    expect(publicationDifferencePaths({ brandName: 'LUNE', sections: [] }, { brandName: 'LUNE', sections: 'not-an-array' as any })).toEqual(['sections']);
  });
});
