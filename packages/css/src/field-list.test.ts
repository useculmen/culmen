import "./field-list.css";
import "./text-field.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeFieldList } from "@culmen/conformance/field-list";
import spec from "@culmen/core/specs/field-list";

describeFieldList(renderMarkup(spec), { scripted: false });
