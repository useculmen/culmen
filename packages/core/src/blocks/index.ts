import * as all from "./all.ts";

export interface BlockSpec {
  name: string;
  summary: string;
  components: readonly string[];
}

export const blocks: { readonly [K in keyof typeof all]: BlockSpec } = all;
