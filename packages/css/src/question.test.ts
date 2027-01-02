import "./question.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeQuestion } from "@culmen/conformance/question";
import spec from "@culmen/core/specs/question";

describeQuestion(renderMarkup(spec), { scripted: false });
