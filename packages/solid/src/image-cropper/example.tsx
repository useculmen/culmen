import "@culmen/css/image-cropper.css";
import { ImageCropper } from "./image-cropper.tsx";

export function Example() {
  return <ImageCropper label="Cover photo" src="/mountains.jpg" alt="Mountains under a low sun" />;
}
