import { setImmediate as letOthersRun } from "node:timers/promises";
import { transformAsync } from "@babel/core";
import type { Plugin } from "vite";

export const compile = async (path: string, source: string) => {
  const result = await transformAsync(source, {
    cwd: import.meta.dirname,
    filename: path,
    babelrc: false,
    configFile: false,
    sourceMaps: true,
    parserOpts: { plugins: path.endsWith("x") ? ["typescript", "jsx"] : ["typescript"] },
    plugins: [["babel-plugin-react-compiler", { target: "19", panicThreshold: "all_errors" }]],
  });
  return { code: result!.code!, map: result!.map ?? null };
};

const compiled =
  /\/packages\/react\/src\/(?!.*(?:\.test|\.stories|\/example)\.tsx?$|story-support\/)[^?]*\.tsx?$/;

let turn: Promise<unknown> = Promise.resolve();

const compileInTurn = (path: string, source: string) => {
  const result = turn.then(() => letOthersRun()).then(() => compile(path, source));
  turn = result.catch(() => undefined);
  return result;
};

export const reactCompiler = (): Plugin => ({
  name: "react-compiler",
  enforce: "pre",
  transform: {
    filter: { id: compiled },
    handler: (source, id) => compileInTurn(id, source),
  },
});
