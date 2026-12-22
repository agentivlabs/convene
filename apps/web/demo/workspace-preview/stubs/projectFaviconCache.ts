import {
  createProjectFaviconCache,
  type ProjectFaviconEntry,
} from "@t3tools/client-runtime/project-favicon-cache";

const entries = new Map<string, ProjectFaviconEntry>();

export const projectFaviconCache = createProjectFaviconCache({
  storage: {
    list: async () => [...entries.values()],
    put: async (key, entry) => {
      entries.set(key, entry);
    },
    remove: async (key) => {
      entries.delete(key);
    },
  },
  load: async () => null,
});
