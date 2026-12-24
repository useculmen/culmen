import "@culmen/css/file-upload.css";
import { createSignal } from "solid-js";
import { FileUpload } from "./file-upload.tsx";

export function Example() {
  const [files, setFiles] = createSignal<File[]>([]);
  return (
    <FileUpload
      label="Supporting documents"
      description="PDF or PNG, up to 10 MB each."
      accept=".pdf,.png"
      multiple
      value={files()}
      onValueChange={setFiles}
    />
  );
}
