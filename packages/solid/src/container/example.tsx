import "@culmen/css/container.css";
import "@culmen/css/text.css";
import { Text } from "../text/text.tsx";
import { Container } from "./container.tsx";

export function Example() {
  return (
    <Container size="sm">
      <Text as="p">A container keeps a page's content at a readable width and centers it.</Text>
    </Container>
  );
}
