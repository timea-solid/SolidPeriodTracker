import { graph, parse, sym } from "rdflib";
import type { TrackerStore } from "../account/pod.ts";

const vcard = "http://www.w3.org/2006/vcard/ns#";
const storagePredicate = sym("http://www.w3.org/ns/pim/space#storage");
const vocabulary =
  "https://timea.solidcommunity.net/apps/PeriodTracker/data/PeriodTrackerVocabulary.ttl";
const vocabularyVersion = "1.0.0";

export async function loadRegistrationProfile(
  store: TrackerStore,
  webId: string,
): Promise<{ name: string | null; storages: string[] }> {
  await store.fetcher.load(webId);
  const person = sym(webId);
  const profile = sym(webId.split("#")[0]);
  const name =
    [vcard + "nickname", vcard + "fn"]
      .flatMap((predicate) => store.each(person, sym(predicate), null, profile))
      .find((value) => value.termType === "Literal" && value.value.trim())
      ?.value.trim() ?? null;
  const storages = store
    .each(person, storagePredicate, null, profile)
    .map((value) => {
      if (value.termType !== "NamedNode")
        throw new Error("The Solid storage address is invalid.");
      const url = new URL(value.value);
      if (
        (url.protocol !== "https:" && url.protocol !== "http:") ||
        !url.pathname.endsWith("/") ||
        url.search ||
        url.hash
      ) {
        throw new Error("The Solid storage address is invalid.");
      }
      return url.href;
    });
  if (!storages.length)
    throw new Error("No Solid storage is listed in your profile.");
  return { name, storages: [...new Set(storages)] };
}

export async function registerPod(
  storage: string,
  fetch: (url: string, init?: RequestInit) => Promise<Response>,
  checkSession: () => void,
  created = new Date(),
): Promise<'created' | 'existing'> {
  const root = new URL(storage);
  if (
    (root.protocol !== "https:" && root.protocol !== "http:") ||
    !root.pathname.endsWith("/") ||
    root.search ||
    root.hash
  ) {
    throw new Error("The Solid storage address is invalid.");
  }
  const app = new URL("apps/", root).href;
  const tracker = new URL("PeriodTracker/", app).href;
  const metadata = new URL('registration.ttl', tracker).href

  async function request(url: string, init?: RequestInit): Promise<Response> {
    checkSession();
    const response = await fetch(url, init);
    checkSession();
    return response;
  }

  async function ensureContainer(url: string): Promise<void> {
    const response = await request(url);
    if (response.ok) return;
    if (response.status !== 404)
      throw new Error(`Unable to read Pod resource (HTTP ${response.status}).`);
    const headers = {
      "Content-Type": "text/turtle",
      "If-None-Match": "*",
      Link: '<http://www.w3.org/ns/ldp#BasicContainer>; rel="type"',
    };
    const write = await request(url, { method: "PUT", headers, body: "" });
    if (!write.ok && write.status !== 412)
      throw new Error(`Unable to create Pod resource (HTTP ${write.status}).`);
  }

  await ensureContainer(app);
  await ensureContainer(tracker);
  const content = `@prefix dcterms: <http://purl.org/dc/terms/> .\n@prefix owl: <http://www.w3.org/2002/07/owl#> .\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .\n<> dcterms:conformsTo <${vocabulary}>; owl:versionInfo "${vocabularyVersion}"; dcterms:created "${created.toISOString()}"^^xsd:dateTime .\n`;
  const write = await request(metadata, {
    method: "PUT",
    headers: { "Content-Type": "text/turtle", "If-None-Match": "*" },
    body: content,
  });
  if (write.status === 412) {
    const existing = await request(metadata)
    if (!existing.ok) {
      throw new Error(`Unable to verify Pod access (HTTP ${existing.status}).`)
    }
    return 'existing'
  }
  if (!write.ok)
    throw new Error(`Unable to create Pod resource (HTTP ${write.status}).`);
  const verification = await request(metadata);
  if (!verification.ok)
    throw new Error(
      `Unable to verify Pod access (HTTP ${verification.status}).`,
    );
  const contents = await verification.text();
  checkSession();
  const data = graph();
  parse(contents, data, metadata, "text/turtle");
  const subject = sym(metadata);
  const ontology = data.any(
    subject,
    sym("http://purl.org/dc/terms/conformsTo"),
  );
  const version = data.any(
    subject,
    sym("http://www.w3.org/2002/07/owl#versionInfo"),
  );
  const date = data.any(subject, sym("http://purl.org/dc/terms/created"));
  if (
    ontology?.value !== vocabulary ||
    version?.value !== vocabularyVersion ||
    date?.value !== created.toISOString()
  ) {
    throw new Error("The registration metadata could not be verified.");
  }
  return 'created'
}
