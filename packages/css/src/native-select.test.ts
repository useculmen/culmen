import "./field.css";
import "./native-select.css";
import { describeNativeSelect } from "@culmen/conformance/native-select";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/native-select";

describeNativeSelect(renderMarkup(spec), { scripted: false });
