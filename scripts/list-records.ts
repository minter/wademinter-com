export interface AtprotoRecord {
  uri: string;
  value?: { path?: string };
}

// Reads every page of a collection. Throws rather than returning a partial list, because the
// sync script publishes a new copy of any post that is missing from it.
export async function listRecords(repo: string, collection: string, limit = 100): Promise<AtprotoRecord[]> {
  const records: AtprotoRecord[] = [];
  let cursor: string | undefined;

  do {
    const url = new URL('https://bsky.social/xrpc/com.atproto.repo.listRecords');
    url.search = new URLSearchParams({ repo, collection, limit: String(limit), ...(cursor ? { cursor } : {}) }).toString();
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Could not list ${collection} records (${response.status}): ${await response.text()}`);
    }
    const page = await response.json() as { records: AtprotoRecord[]; cursor?: string };
    records.push(...page.records);
    cursor = page.records.length > 0 ? page.cursor : undefined;
  } while (cursor);

  return records;
}
