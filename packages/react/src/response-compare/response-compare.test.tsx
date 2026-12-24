import "@culmen/css/response-compare.css";
import { describeResponseCompare, responsesFixture } from "@culmen/conformance/response-compare";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ResponseCompare } from "./response-compare.tsx";

describeResponseCompare(
  ({ children: _children, class: className, ...props }, container) =>
    mount(
      <ResponseCompare
        aria-label="Responses"
        responses={responsesFixture}
        primary="deep"
        {...props}
        className={className}
      >
        {(response) => response.text}
      </ResponseCompare>,
      container,
    ),
  ({ children: _children, class: className, responses, ...props }, container) => {
    const { dispose, set } = mountWith(
      responses,
      (shown) => (
        <ResponseCompare aria-label="Responses" {...props} className={className} responses={shown}>
          {(response) => response.text}
        </ResponseCompare>
      ),
      container,
    );
    return { dispose, update: set };
  },
);
