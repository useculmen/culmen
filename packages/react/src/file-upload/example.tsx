"use client";

import "@culmen/css/file-upload.css";
import { useState } from "react";
import { FileUpload } from "./index.ts";

export function Example() {
  const [files, setFiles] = useState<File[]>([]);
  return (
    <FileUpload
      label="Supporting documents"
      description="PDF or PNG, up to 10 MB each."
      accept=".pdf,.png"
      multiple
      value={files}
      onValueChange={setFiles}
    />
  );
}
