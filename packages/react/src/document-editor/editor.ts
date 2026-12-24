import type { documentEditorMessages, TranslateGroup } from "@culmen/core";
import {
  createDocumentSession,
  type DocumentSession,
  type DocumentSessionOptions,
  type DocumentSessionState,
} from "@culmen/core/engines/document-session";
import { useEffect, useState, useSyncExternalStore } from "react";

export type EditorOptions = DocumentSessionOptions & {
  t: TranslateGroup<typeof documentEditorMessages>;
};

export function createEditor(first: EditorOptions) {
  let options = first;
  const session = createDocumentSession({
    options: () => options,
    t: (key, ...values) => options.t(key, ...values),
  });
  return {
    session,
    follow: (next: EditorOptions) => {
      options = next;
      session.follow(next);
    },
    upload: (file: File) => options.uploadImage!(file),
  };
}

export const useSession = <T>(
  session: DocumentSession,
  select: (state: DocumentSessionState) => T,
): T =>
  useSyncExternalStore(
    session.subscribe,
    () => select(session.read()),
    () => select(session.read()),
  );

export function useLoaded<Loaded extends object>(load: () => Promise<Loaded>, wanted: unknown) {
  const [loaded, setLoaded] = useState<Loaded>();
  useEffect(() => {
    if (wanted && !loaded) load().then(setLoaded, () => {});
  }, [load, wanted, loaded]);
  return loaded;
}
