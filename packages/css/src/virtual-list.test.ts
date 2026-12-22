import "./virtual-list.css";
import { describeVirtualList, renderVirtualListMarkup } from "@culmen/conformance/virtual-list";

describeVirtualList(renderVirtualListMarkup, { scripted: false });
