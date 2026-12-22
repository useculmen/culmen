import "./generative-markdown.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeGenerativeMarkdown } from "@culmen/conformance/generative-markdown";
import spec from "@culmen/core/specs/generative-markdown";

describeGenerativeMarkdown(renderMarkup(spec));
