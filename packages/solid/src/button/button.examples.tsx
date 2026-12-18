import { createSignal } from "solid-js";
import { Button } from "./button.tsx";

export function Variants() {
  return (
    <>
      <Button>Save</Button>
      <Button variant="outline">Edit first</Button>
      <Button variant="ghost">Cancel</Button>
    </>
  );
}

export function Sizes() {
  return (
    <>
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>
    </>
  );
}

export function Loading() {
  const [saving, setSaving] = createSignal(false);
  return (
    <Button loading={saving()} onClick={() => setSaving(true)}>
      Save changes
    </Button>
  );
}

export function Disabled() {
  return <Button disabled>Unavailable</Button>;
}

export function Submit() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Button type="submit">Send</Button>
    </form>
  );
}
