interface BrowserFallbackState<T extends { id: string }> {
  created: T[];
  updated: Array<Partial<T> & Pick<T, "id">>;
  deletedIds: string[];
}

const EMPTY_BROWSER_FALLBACK_STATE = {
  created: [],
  updated: [],
  deletedIds: [],
} as const;

function canUseBrowserStorage() {
  return typeof window !== "undefined";
}

function readState<T extends { id: string }>(
  storageKey: string
): BrowserFallbackState<T> {
  if (!canUseBrowserStorage()) {
    return {
      created: [],
      updated: [],
      deletedIds: [],
    };
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return {
        created: [],
        updated: [],
        deletedIds: [],
      };
    }

    const parsed = JSON.parse(raw) as Partial<BrowserFallbackState<T>>;
    return {
      created: Array.isArray(parsed.created) ? parsed.created : [],
      updated: Array.isArray(parsed.updated) ? parsed.updated : [],
      deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
    };
  } catch {
    return {
      created: [],
      updated: [],
      deletedIds: [],
    };
  }
}

function writeState<T extends { id: string }>(
  storageKey: string,
  state: BrowserFallbackState<T>
) {
  if (!canUseBrowserStorage()) {
    return;
  }

  const isEmpty =
    state.created.length === 0 &&
    state.updated.length === 0 &&
    state.deletedIds.length === 0;

  if (isEmpty) {
    window.localStorage.removeItem(storageKey);
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(state));
}

function createLocalBrowserId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function mergeBrowserFallback<T extends { id: string }>(
  storageKey: string,
  items: T[]
): T[] {
  const fallback = readState<T>(storageKey);
  if (
    fallback.created.length === 0 &&
    fallback.updated.length === 0 &&
    fallback.deletedIds.length === 0
  ) {
    return items;
  }

  const deletedIds = new Set(fallback.deletedIds);
  const updatedById = new Map(
    fallback.updated.map((item) => [item.id, item] as const)
  );

  const mergedBase = items
    .filter((item) => !deletedIds.has(item.id))
    .map((item) => ({
      ...item,
      ...updatedById.get(item.id),
    }));

  const knownIds = new Set(mergedBase.map((item) => item.id));
  const createdOnly = fallback.created.filter((item) => !knownIds.has(item.id));

  return [...mergedBase, ...createdOnly];
}

export function createBrowserFallback<T extends { id: string }>(
  storageKey: string,
  prefix: string,
  item: Omit<T, "id">
): T {
  const fallback = readState<T>(storageKey);
  const createdItem = {
    ...item,
    id: createLocalBrowserId(prefix),
  } as T;

  writeState(storageKey, {
    ...fallback,
    created: [...fallback.created, createdItem],
  });

  return createdItem;
}

export function updateBrowserFallback<T extends { id: string }>(
  storageKey: string,
  id: string,
  patch: Partial<T>
): T {
  const fallback = readState<T>(storageKey);
  const createdIndex = fallback.created.findIndex((item) => item.id === id);

  if (createdIndex >= 0) {
    const updatedCreated = [...fallback.created];
    updatedCreated[createdIndex] = {
      ...updatedCreated[createdIndex],
      ...patch,
      id,
    };
    writeState(storageKey, {
      ...fallback,
      created: updatedCreated,
    });
    return updatedCreated[createdIndex];
  }

  const updatedIndex = fallback.updated.findIndex((item) => item.id === id);
  const nextPatch =
    updatedIndex >= 0
      ? { ...fallback.updated[updatedIndex], ...patch, id }
      : ({ ...patch, id } as Partial<T> & Pick<T, "id">);
  const updated = [...fallback.updated];

  if (updatedIndex >= 0) {
    updated[updatedIndex] = nextPatch;
  } else {
    updated.push(nextPatch);
  }

  writeState(storageKey, {
    ...fallback,
    updated,
    deletedIds: fallback.deletedIds.filter((entry) => entry !== id),
  });

  return {
    ...(patch as T),
    id,
  };
}

export function shouldUseBrowserFallback(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  return /failed \((4\d\d|5\d\d)\)/i.test(error.message) || /failed to fetch/i.test(error.message);
}

export function clearBrowserFallback(storageKey: string) {
  if (!canUseBrowserStorage()) {
    return;
  }

  window.localStorage.removeItem(storageKey);
}

export { canUseBrowserStorage, EMPTY_BROWSER_FALLBACK_STATE };
