import "./query-builder.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeQueryBuilder } from "@culmen/conformance/query-builder";
import spec from "@culmen/core/specs/query-builder";

describeQueryBuilder(renderMarkup(spec), { scripted: false });
