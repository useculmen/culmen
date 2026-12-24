"use client";

import "@culmen/css/image-cropper.css";
import { ImageCropper } from "./index.ts";

export function Example() {
  return <ImageCropper label="Cover photo" src="/mountains.jpg" alt="Mountains under a low sun" />;
}
