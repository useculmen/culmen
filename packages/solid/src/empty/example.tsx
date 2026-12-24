import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import { folderIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { Empty } from "./empty.tsx";

export function Example() {
  return (
    <Empty
      media={<Icon icon={folderIcon} decorative />}
      title="No projects yet"
      description="Create a project to start tracking work."
      actions={<Button>Create project</Button>}
    />
  );
}
