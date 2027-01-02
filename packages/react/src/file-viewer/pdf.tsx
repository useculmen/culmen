"use client";

export function Pdf({ fileName, url }: { fileName: string; url: string }) {
  return (
    <iframe
      className="culmen-file-viewer__frame"
      title={fileName}
      src={`${url}#navpanes=0&view=FitH`}
    />
  );
}
