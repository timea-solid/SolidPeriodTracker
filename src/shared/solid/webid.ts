import { sym } from 'rdflib'
import { space, vcard } from '../../data/prefixes.js'
import type { TrackerStore } from './pod.ts'

const storagePredicate = sym(space + 'storage')

export function getWebIdProfileDocument (webId: string) {
  return sym(webId.split('#')[0])
}

export async function readWebIdProfile (store: TrackerStore, webId: string) {
  await store.fetcher.load(webId)
  const person = sym(webId)
  const profile = getWebIdProfileDocument(webId)
  const name =
    [vcard + 'nickname', vcard + 'fn']
      .flatMap((predicate) => store.each(person, sym(predicate), null, profile))
      .find((value) => value.termType === 'Literal' && value.value.trim())
      ?.value.trim() ?? null
  const storages = store.each(person, storagePredicate, null, profile)
  return { name, storages }
}

export async function loadWebIdProfile (
  store: TrackerStore,
  webId: string
): Promise<{ name: string | null; storages: string[] }> {
  const profile = await readWebIdProfile(store, webId)
  const storages = profile.storages.map((value) => {
    if (value.termType !== 'NamedNode') { throw new Error('The Solid storage address is invalid.') }
    const url = new URL(value.value)
    if (
      (url.protocol !== 'https:' && url.protocol !== 'http:') ||
      !url.pathname.endsWith('/') ||
      url.search ||
      url.hash
    ) {
      throw new Error('The Solid storage address is invalid.')
    }
    return url.href
  })
  if (!storages.length) { throw new Error('No Solid storage is listed in your profile.') }
  return { name: profile.name, storages: [...new Set(storages)] }
}
