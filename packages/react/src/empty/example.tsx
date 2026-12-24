"use client";

import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import { folderIcon } from "@culmen/icons";
import { Button } from "../button/index.ts";
import { Icon } from "../icon/index.ts";
import { Empty } from "./index.ts";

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
