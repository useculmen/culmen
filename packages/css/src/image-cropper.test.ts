import "./image-cropper.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeImageCropper } from "@culmen/conformance/image-cropper";
import spec from "@culmen/core/specs/image-cropper";

describeImageCropper(renderMarkup(spec), { scripted: false });
