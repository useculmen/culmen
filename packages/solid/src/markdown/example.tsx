import "@culmen/css/markdown.css";
import { Markdown } from "./markdown.tsx";

export function Example() {
  return <Markdown>{"## Example\n\n- First item\n- Second item\n\nThis is **bold**."}</Markdown>;
}
