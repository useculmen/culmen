import { screenProblems as findProblems } from "@culmen/test";

export const screenProblems = () => findProblems({ scrollers: ".scroll, .orders, .runs, .run" });
