import { onSettled } from "solid-js";
import type { DocumentSession } from "@culmen/core/engines/document-session";

export interface DocumentFieldProps {
  session: DocumentSession;
  label: string;
  placeholder: string | undefined;
  readOnly: boolean;
}

export function DocumentField(props: DocumentFieldProps) {
  let field!: HTMLDivElement;
  onSettled(() => props.session.mount(field));
  return (
    <div
      ref={field}
      class="culmen-prose culmen-markdown culmen-document-editor__field"
      role="textbox"
      aria-multiline="true"
      aria-label={props.label}
      aria-placeholder={props.placeholder}
      aria-readonly={props.readOnly ? "true" : undefined}
      tabindex="0"
    />
  );
}
