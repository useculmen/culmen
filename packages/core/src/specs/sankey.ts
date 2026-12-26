import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Sankey",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "A flow diagram that shows how an amount moves from one stage to the next, with bands as wide as their share, such as visitors from their source to where they end.",
  behavior: [
    "Each row is one flow, from the node in `source` to the node in `target`. A node stands to the right of every node that flows into it, and is as high as what flows in or out of it, whichever is more.",
    "A flow that skips a stage is led around the nodes in between.",
    "A name wraps between words, is never cut and never lies over another name or a node. The largest nodes get their names first, and a name without room is left out. The tooltip, the keys and the data table still give it. A larger `--culmen-chart-height` makes room for more.",
    "The arrow keys go through the flows from left to right and top to bottom. Each one reads its value and the totals of both of its ends.",
    "A value of zero, a negative value or a missing one draws no flow, and neither does a row without a name for both ends. They stand at the end of the data table.",
    "A flow that leads back to where it began, also through other nodes, throws a RangeError. So do more than 200 flows.",
    "With `savable`, a menu above the plot saves the picture as a PNG or an SVG file, as Chart does.",
  ],
  parts: {
    root: { element: "figure" },
    flow: { element: "path" },
    node: { element: "rect" },
    label: { element: "text" },
    value: { element: "text" },
  },
  props: {},
  data: {
    "aria-label": { type: "string", required: true, holds: "What the diagram shows" },
    data: {
      type: "list",
      of: "row",
      most: 200,
      required: true,
      holds: "One row for each flow. No flow may lead back to where it began",
    },
    source: {
      type: "string",
      required: true,
      holds: "The field of a row that names where the flow comes from",
    },
    target: {
      type: "string",
      required: true,
      holds: "The field of a row that names where the flow goes",
    },
    value: {
      type: "string",
      required: true,
      holds: "The field of a row that holds how much flows",
    },
    sourceLabel: { type: "string", holds: "What source holds, such as From" },
    targetLabel: { type: "string", holds: "What target holds, such as To" },
    valueLabel: { type: "string", holds: "What value holds, such as Visitors" },
    savable: {
      type: "boolean",
      holds: "Whether people can save the diagram as a PNG or an SVG file",
    },
    fileName: {
      type: "string",
      holds:
        "What the saved file is called, without its ending. The name of the diagram unless set",
    },
    dataLabel: { type: "string", holds: "What the button that opens the data table says" },
  },
  other: {
    format: "Writes a value as text; default compact notation, such as 12K",
  },
  spoken: {
    "A person moves to another flow with the keys": {
      says: { holds: "Both ends of the flow, its value and the totals of its ends" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<figure class="culmen-chart culmen-sankey" aria-label="Visits from source to outcome"><div class="culmen-chart__plot" tabindex="0" role="application" aria-label="Flow diagram. The largest: Search to Pricing 500, Pricing to Left 440, and Pricing to Signed up 260."><svg class="culmen-chart__svg" aria-hidden="true" width="448" height="256" viewBox="0 0 448 256"><path class="culmen-sankey__flow" d="M12,0C115,0 115,0 218,0L230,0C333,0 333,0 436,0L436,42C333,42 333,42 230,42L218,42C115,42 115,42 12,42Z"></path><path class="culmen-sankey__flow" d="M12,42C115,42 115,60 218,60L218,200C115,200 115,182 12,182Z"></path><path class="culmen-sankey__flow" d="M12,200C115,200 115,200 218,200L218,256C115,256 115,256 12,256Z"></path><path class="culmen-sankey__flow" d="M230,60C333,60 333,42 436,42L436,165.2C333,165.2 333,183.2 230,183.2Z"></path><path class="culmen-sankey__flow" d="M230,183.2C333,183.2 333,183.2 436,183.2L436,256C333,256 333,256 230,256Z"></path><rect class="culmen-sankey__node" x="0" y="0" width="12" height="182"></rect><rect class="culmen-sankey__node" x="218" y="60" width="12" height="196"></rect><rect class="culmen-sankey__node" x="0" y="200" width="12" height="56"></rect><rect class="culmen-sankey__node" x="436" y="0" width="12" height="165.2"></rect><rect class="culmen-sankey__node" x="436" y="183.2" width="12" height="72.8"></rect><text class="culmen-sankey__label" x="18" y="87" text-anchor="start">Search</text><text class="culmen-sankey__value" x="18" y="103" text-anchor="start">650</text><text class="culmen-sankey__label" x="236" y="154" text-anchor="start">Pricing</text><text class="culmen-sankey__value" x="236" y="170" text-anchor="start">700</text><text class="culmen-sankey__label" x="18" y="224" text-anchor="start">Social</text><text class="culmen-sankey__value" x="18" y="240" text-anchor="start">200</text><text class="culmen-sankey__label" x="430" y="78.6" text-anchor="end">Left</text><text class="culmen-sankey__value" x="430" y="94.6" text-anchor="end">590</text><text class="culmen-sankey__label" x="430" y="215.6" text-anchor="end">Signed up</text><text class="culmen-sankey__value" x="430" y="231.6" text-anchor="end">260</text></svg></div><div class="culmen-chart__status" aria-live="off"></div><details class="culmen-chart__data"><summary class="culmen-chart__data-toggle">Show data</summary><table class="culmen-chart__table"><thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Visitors</th></tr></thead><tbody><tr><th scope="row">Search</th><td>Left</td><td>150</td></tr><tr><th scope="row">Search</th><td>Pricing</td><td>500</td></tr><tr><th scope="row">Social</th><td>Pricing</td><td>200</td></tr><tr><th scope="row">Pricing</th><td>Left</td><td>440</td></tr><tr><th scope="row">Pricing</th><td>Signed up</td><td>260</td></tr><tr><th scope="row">Social</th><td>Signed up</td><td>0</td></tr></tbody></table></details></figure>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-active"],
  cssVars: ["--culmen-chart-height", "--culmen-sankey-flow", "--culmen-sankey-node"],
  keyboard: {
    ArrowRight: "next flow, shown in the tooltip and announced",
    ArrowLeft: "previous flow",
    Home: "first flow",
    End: "last flow",
    Escape: "hide the tooltip",
  },
  a11y: {
    role: "application",
    wcag: ["1.1.1", "1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "4.1.3"],
  },
  searchWords: ["flow diagram", "alluvial", "energy flow", "user flow", "money flow"],
  useWhen: [
    "Showing where an amount comes from and where it goes, such as visits, money or energy",
    "Finding the paths that carry the most between several stages",
  ],
  doNotUseWhen: [
    "Steps of one path that lose people on the way: use Funnel",
    "How increases and decreases lead from one total to the next: use Chart with a waterfall",
    "Steps and decisions without amounts: use FlowCanvas or FlowWalkthrough",
    "Flows that lead back to an earlier stage: use Table",
  ],
});
