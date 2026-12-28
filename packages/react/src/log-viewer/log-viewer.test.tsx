import "@culmen/css/log-viewer.css";
import { describeLogViewer } from "@culmen/conformance/log-viewer";
import { mountWith } from "../story-support/mount.tsx";
import { LogViewer } from "./log-viewer.tsx";

describeLogViewer(({ class: className, lines, ...props }, container) => {
  const { dispose, set } = mountWith(
    lines,
    (given) => <LogViewer {...props} className={className} lines={given} />,
    container,
  );
  return { dispose, setLines: set };
});
