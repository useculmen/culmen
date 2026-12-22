declare module "pathkit-wasm" {
  interface Path {
    copy(): Path;
    op(other: Path, operation: object): Path;
    simplify(): Path;
    stroke(options: { width: number; join: object; cap: object }): Path;
    toSVGString(): string;
  }

  interface PathKit {
    FromSVGString(path: string): Path;
    NewPath(): Path;
    PathOp: Record<"DIFFERENCE" | "INTERSECT" | "UNION", object>;
    StrokeCap: Record<"ROUND", object>;
    StrokeJoin: Record<"ROUND", object>;
  }

  export default function PathKitInit(options: { wasmBinary: Uint8Array }): Promise<PathKit>;
}
