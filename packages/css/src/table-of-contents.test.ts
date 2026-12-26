import "./table-of-contents.css";
import {
  describeTableOfContents,
  renderTableOfContentsMarkup,
} from "@culmen/conformance/table-of-contents";

describeTableOfContents(renderTableOfContentsMarkup, { scripted: false });
