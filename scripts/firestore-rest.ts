/**
 * A tiny Firestore REST client for scripts, so they need no Firebase Admin SDK. With the emulator,
 * the token "owner" bypasses security rules; with a real project, an OAuth token of a project owner
 * (`gcloud auth print-access-token`) does.
 */

type Value =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values?: Value[] } }
  | { mapValue: { fields?: Record<string, Value> } };

export type Fields = Record<string, unknown>;

function encode(value: unknown): Value {
  if (value === null) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  return { mapValue: { fields: encodeFields(value as Fields) } };
}

function encodeFields(data: Fields): Record<string, Value> {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encode(value)]));
}

function decode(value: Value): unknown {
  if ("nullValue" in value) return null;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("stringValue" in value) return value.stringValue;
  if ("arrayValue" in value) return (value.arrayValue.values ?? []).map(decode);
  return decodeFields(value.mapValue.fields ?? {});
}

function decodeFields(fields: Record<string, Value>): Fields {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decode(value)]));
}

export interface Doc {
  id: string;
  data: Fields;
}

export const EMULATOR_PROJECT = "demo-food-planner";

export function firestore({
  project,
  emulator,
  token,
}: {
  project: string;
  emulator: boolean;
  token: string;
}) {
  const host = emulator ? "http://127.0.0.1:8080" : "https://firestore.googleapis.com";
  const base = `${host}/v1/projects/${project}/databases/(default)/documents`;
  const url = (path: string) => `${base}/${path.split("/").map(encodeURIComponent).join("/")}`;

  async function call(method: string, target: string, body?: unknown) {
    const response = await fetch(target, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error(`${method} ${target}: ${response.status} ${await response.text()}`);
    }
    return response.json() as Promise<Record<string, unknown>>;
  }

  return {
    /** Every document in a top-level collection. */
    async list(collection: string): Promise<Doc[]> {
      const docs: Doc[] = [];
      let pageToken = "";
      do {
        const params = new URLSearchParams({ pageSize: "300" });
        if (pageToken) params.set("pageToken", pageToken);
        const page = await call("GET", `${url(collection)}?${params.toString()}`);
        for (const doc of (page.documents ?? []) as {
          name: string;
          fields?: Record<string, Value>;
        }[]) {
          docs.push({ id: doc.name.split("/").at(-1)!, data: decodeFields(doc.fields ?? {}) });
        }
        pageToken = (page.nextPageToken as string | undefined) ?? "";
      } while (pageToken);
      return docs;
    },

    /**
     * Writes `data` to a document. With `mask`, only those field paths change: masked paths that
     * are not in `data` are deleted, and the rest of the document stays.
     */
    async set(path: string, data: Fields, mask?: string[]) {
      const params = new URLSearchParams();
      for (const field of mask ?? []) params.append("updateMask.fieldPaths", field);
      const query = mask ? `?${params.toString()}` : "";
      await call("PATCH", `${url(path)}${query}`, { fields: encodeFields(data) });
    },

    async delete(path: string) {
      await call("DELETE", url(path));
    },
  };
}
