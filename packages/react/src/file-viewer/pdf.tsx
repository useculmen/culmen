"use client";

export function Pdf({ name, url }: { name: string; url: string }) {
  return (
    <iframe
      className="culmen-file-viewer__frame"
      title={name}
      src={`${url}#navpanes=0&view=FitH`}
    />
  );
}
