import "@culmen/css/breadcrumb.css";
import { Breadcrumb } from "./breadcrumb.tsx";

export function Example() {
  return (
    <Breadcrumb.Root>
      <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
      <Breadcrumb.Item href="/projects">Projects</Breadcrumb.Item>
      <Breadcrumb.Item current>Settings</Breadcrumb.Item>
    </Breadcrumb.Root>
  );
}
