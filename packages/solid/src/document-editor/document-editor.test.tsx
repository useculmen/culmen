import "@culmen/css/document-editor.css";
import {
  describeDocumentEditor,
  type DocumentEditorContract,
} from "@culmen/conformance/document-editor";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { DocumentEditor } from "./document-editor.tsx";

describeDocumentEditor(
  (props, container) => render(() => <DocumentEditor {...props} />, container),
  (props, container) => {
    const [current, setCurrent] = createSignal<DocumentEditorContract>(props);
    const dispose = render(() => <DocumentEditor {...current()} />, container);
    flush();
    return {
      update: (next) => {
        setCurrent((previous) => ({ ...previous, ...next }));
        flush();
      },
      dispose,
    };
  },
);
