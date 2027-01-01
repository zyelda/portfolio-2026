export const namaRepo = (url: string) => /^https:\/\/github\.com\/[^/]+\/([^/?#]+)/.exec(url)?.[1] ?? null;
