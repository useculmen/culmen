import "@culmen/css/link.css";
import "@culmen/css/qr-code.css";
import { Link } from "../link/link.tsx";
import { QrCode } from "./qr-code.tsx";

const invitation = "https://example.com/invite/7f3a";

export function Example() {
  return (
    <>
      <QrCode value={invitation} label="QR code that opens your invitation" />
      <Link href={invitation}>Open your invitation</Link>
    </>
  );
}
