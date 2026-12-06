// solid-logic 6.0.0 does not include its advertised type declarations.
declare module 'solid-logic' {
  export const authn: { checkUser(): Promise<unknown> }
  export const authSession: import('./account/session.ts').Session & {
    authFetch(input: string, init?: RequestInit): Promise<Response>;
  }
  export const store: import('./shared/solid/pod.ts').TrackerStore
}
