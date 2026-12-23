import "./emoji-picker.css";
import { describeEmojiPicker } from "@culmen/conformance/emoji-picker";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/emoji-picker";

describeEmojiPicker(renderMarkup(spec), { scripted: false });
