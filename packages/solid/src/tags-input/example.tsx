import "@culmen/css/tags-input.css";
import { TagsInput } from "./tags-input.tsx";

export function Example() {
  return (
    <TagsInput
      label="Keywords"
      description="Press Enter or a comma after each one."
      placeholder="Add a keyword"
    />
  );
}
