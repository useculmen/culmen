import "@culmen/css/attachments.css";
import { attachmentsFixture, describeAttachments } from "@culmen/conformance/attachments";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { FileIconProvider } from "../file-icon/file-icon.tsx";
import { Attachments } from "./attachments.tsx";

describeAttachments(
  (props, container) => {
    const dispose = render(
      () => (
        <FileIconProvider sprite="">
          <Attachments attachments={attachmentsFixture} {...props} />
        </FileIconProvider>
      ),
      container,
    );
    flush();
    return dispose;
  },
  (props, container) => {
    const [attachments, setAttachments] = createSignal(props.attachments);
    const dispose = render(() => <Attachments {...props} attachments={attachments()} />, container);
    flush();
    return {
      update: (next) => {
        setAttachments(next);
        flush();
      },
      dispose,
    };
  },
);
