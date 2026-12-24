import "@culmen/css/link.css";
import "@culmen/css/visually-hidden.css";
import { Link } from "../link/link.tsx";
import { VisuallyHidden } from "./visually-hidden.tsx";

export function Example() {
  return (
    <Link href="https://example.com/pricing" target="_blank" rel="noreferrer">
      Pricing<VisuallyHidden> (opens in a new tab)</VisuallyHidden>
    </Link>
  );
}
