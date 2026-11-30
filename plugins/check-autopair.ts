// bun plugins/check-autopair.ts — the panel pairs on its own (no click), once per session, and retries a 409.
// Runs shared/typeshelf-client.js against a stub DOM and a fake bridge; exits non-zero on failure.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(import.meta.dir, "shared", "typeshelf-client.js"), "utf8");

/** Runs the panel with a fake bridge answering pairing with `answers` in turn; returns what it saw. */
async function run(answers: number[]) {
  const el = () => ({ textContent: "", disabled: false, style: { display: "" }, addEventListener() {}, childNodes: [], insertBefore() {}, removeChild() {} });
  const els: Record<string, any> = { status: el(), pair: el(), check: el(), log: el() };
  const store = new Map<string, string>();
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
  const ticks: (() => void)[] = [];
  let pairs = 0;
  const docs: string[] = [];
  const transport = async (method: string, url: string, headers: Record<string, string>, body?: string) => {
    const path = new URL(url).pathname;
    if (path === "/v1/ping") return { status: 200, body: JSON.stringify({ app: "typeshelf", paired: headers.Authorization === "Bearer t" }) };
    if (path === "/v1/pair") {
      const status = answers[pairs++] ?? 403;
      return { status, body: status === 200 ? '{"token":"t"}' : "{}" };
    }
    docs.push(JSON.parse(body!).document);
    return { status: 200, body: '{"activated":[],"missing":[],"alreadyActive":[]}' };
  };
  const host = {
    listDocuments: async () => [{ id: 1, name: "a.psd" }],
    documentFonts: async () => [{ postscriptName: "X", family: "X", style: "", missing: true }],
    activeDocumentId: async () => 1,
    onChange() {},
  };
  const g = {
    document: { getElementById: (id: string) => els[id], createElement: el },
    setInterval: (f: () => void) => ticks.push(f),
    setTimeout,
    clearTimeout,
  };
  const { typeshelfClient, typeshelfPanel } = new Function(...Object.keys(g), `${source}; return { typeshelfClient, typeshelfPanel };`)(...Object.values(g));
  typeshelfPanel(typeshelfClient({ app: "photoshop", appVersion: "26", transport, storage }), host);
  const settle = () => new Promise((r) => setTimeout(r, 20));
  await settle();
  for (let i = 0; i < 3; i++) {
    ticks.forEach((t) => t()); // heartbeat
    await settle();
  }
  return { pairs, docs, status: els.status.textContent };
}

function check(name: string, ok: boolean, got: unknown) {
  if (!ok) {
    console.error(`FAIL ${name}:`, got);
    process.exitCode = 1;
  } else console.log(`ok   ${name}`);
}

const allowed = await run([200]);
check("pairs without a click and sends the open document", allowed.pairs === 1 && allowed.docs.includes("a.psd") && allowed.status === "Connected to Glyphyard", allowed);
const declined = await run([403]);
check("asks once per session after a decline", declined.pairs === 1 && declined.docs.length === 0, declined);
const busy = await run([409, 200]);
check("retries after 409 (another prompt open)", busy.pairs === 2 && busy.docs.includes("a.psd"), busy);
