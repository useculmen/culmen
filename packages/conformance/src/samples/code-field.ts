import type { CodeCompletion, CodeProblem } from "@culmen/core/engines/code";

export const query = `-- Revenue by customer this year
select c.name, sum(o.total) as revenue
from orders o
join customers c on c.id = o.customer_id
where o.created_at >= '2026-01-01'
group by c.name
order by revenue desc
limit 20`;

export const columns: readonly CodeCompletion[] = [
  { label: "customer_id", detail: "integer" },
  { label: "created_at", detail: "timestamp" },
  { label: "country", detail: "text" },
  { label: "total", detail: "numeric" },
  { label: "count", insert: "count()", detail: "function" },
  { label: "sum", insert: "sum()", detail: "function" },
];

export const wrongQuery = `select name, totl
from orders
where created_at > '2026-01-01'`;

export const queryProblems: readonly CodeProblem[] = [
  { line: 1, column: 14, message: "There is no column totl. Did you mean total?" },
  { line: 2, column: 6, message: "This reads the whole table. Add a limit", level: "warning" },
];

export const formula = 'IF([Amount] > 1000, ROUND([Amount] * 0.9, 2), "No discount")';

export const formulaFunctions: readonly CodeCompletion[] = [
  { label: "IF", insert: "IF()", detail: "condition, then, else" },
  { label: "ROUND", insert: "ROUND()", detail: "number, digits" },
  { label: "SUM", insert: "SUM()", detail: "numbers" },
];

export const settings = `{
  "retries": 3,
  "timeout": 2500,
  "regions": ["eu-west", "ap-south"],
  "notify": {
    "email": true
  }
}`;
