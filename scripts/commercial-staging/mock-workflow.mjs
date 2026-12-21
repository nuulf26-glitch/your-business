// In-memory contract fixture. Never imports a vendor SDK or publishes externally.
import { resolveOwnedSite } from './acceptance.mjs';

export function createMockWorkflow() {
  const sites = [];
  const revisions = new Map();
  const published = new Map();
  const owned = (merchant, id) => {
    const key = resolveOwnedSite(merchant, id, sites);
    return { key, history: revisions.get(key) };
  };
  return {
    create(merchant, id, brief) {
      if (!merchant || !id || !brief || sites.some(s => s.localSiteId === id && s.merchantId === merchant)) {
        throw new Error('Invalid creation');
      }
      const key = 'mock-' + (sites.length + 1);
      sites.push({ merchantId: merchant, localSiteId: id, providerSiteId: key });
      revisions.set(key, [{ home: brief }]);
    },
    edit(merchant, id, page, text) {
      const { history } = owned(merchant, id);
      const current = history.at(-1);
      if (!Object.hasOwn(current, page)) throw new Error('Unknown page');
      history.push({ ...current, [page]: text });
    },
    read(merchant, id) {
      return structuredClone(owned(merchant, id).history.at(-1));
    },
    publish(merchant, id, authorized) {
      const { key, history } = owned(merchant, id);
      if (authorized !== true) throw new Error('Publishing authorization required');
      published.set(key, structuredClone(history.at(-1)));
    },
    readPublished(merchant, id) {
      return structuredClone(published.get(owned(merchant, id).key));
    }
  };
}
