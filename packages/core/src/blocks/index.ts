import type { ActionSpec } from "../contract.ts";
import * as all from "./all.ts";

export interface BlockSpec {
  name: string;
  summary: string;
  components: readonly string[];
  actions?: Readonly<Record<string, ActionSpec>>;
}

export const blocks = all satisfies { readonly [K in keyof typeof all]: BlockSpec };
