import "@culmen/css/image-cropper.css";
import { describeImageCropper } from "@culmen/conformance/image-cropper";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ImageCropper } from "./image-cropper.tsx";

describeImageCropper((props, container) => {
  const dispose = render(() => <ImageCropper {...props} />, container);
  flush();
  return dispose;
});
