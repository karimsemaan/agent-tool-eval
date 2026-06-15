#!/usr/bin/env node
/**
 * Reproduce: does a calculator TOOL make an LLM better at grade-school math, and
 * do weaker models actually use the tool?
 *
 * Recomputes, from data/records.csv, each model's accuracy in two conditions
 * (plain chain-of-thought vs a ReAct calculator-tool agent) on the SAME GSM8K
 * problems, plus how often the agent used the tool. No dependencies: accuracy
 * and rates are plain arithmetic over the raw records.
 *
 *   node reproduce.mjs
 */
import { readFileSync } from "node:fs";

const NAME = {
  "meta/llama-3.2-3b-instruct": "Llama 3.2 3B",
  "meta/llama-3.1-8b-instruct": "Llama 3.1 8B",
  "meta/llama-3.3-70b-instruct": "Llama 3.3 70B",
};
const ORDER = [
  "meta/llama-3.2-3b-instruct",
  "meta/llama-3.1-8b-instruct",
  "meta/llama-3.3-70b-instruct",
];

const lines = readFileSync(new URL("./data/records.csv", import.meta.url), "utf8")
  .trim()
  .split(/\r?\n/);
lines.shift(); // header: model,condition,correct,tool_calls,steps,failure

const rows = lines.map((l) => {
  const [model, condition, correct, tool_calls, steps, failure] = l.split(",");
  return {
    model,
    condition,
    correct: correct === "1",
    toolCalls: Number(tool_calls),
    failure: failure || null,
  };
});

const pct = (a, f) => (a.length ? (100 * a.filter(f).length) / a.length : 0);

console.log("Does a calculator tool help an LLM on GSM8K? (plain CoT vs ReAct agent)\n");
console.log("model            plain    agent    tool helped   tool used   top failure");
console.log("---------------  -------  -------  ------------  ----------  -----------");
for (const model of ORDER) {
  const plain = rows.filter((r) => r.model === model && r.condition === "plain");
  const agent = rows.filter((r) => r.model === model && r.condition === "agent");
  if (!plain.length && !agent.length) continue;
  const plainAcc = pct(plain, (r) => r.correct);
  const agentAcc = pct(agent, (r) => r.correct);
  const delta = agentAcc - plainAcc;
  const toolUsed = pct(agent, (r) => r.toolCalls > 0);
  // Most common agent failure.
  const fails = {};
  for (const r of agent) if (r.failure) fails[r.failure] = (fails[r.failure] || 0) + 1;
  const topFail = Object.entries(fails).sort((a, b) => b[1] - a[1])[0];
  console.log(
    `${NAME[model].padEnd(15)}  ${plainAcc.toFixed(1).padStart(5)}%  ` +
      `${agentAcc.toFixed(1).padStart(5)}%  ${(delta >= 0 ? "+" : "") + delta.toFixed(1) + "pt"}`.padEnd(26) +
      `${toolUsed.toFixed(0).padStart(4)}%      ${topFail ? `${topFail[0]} (${topFail[1]})` : "-"}`,
  );
}
console.log(
  "\nThe headline: the tool helps a model that needs it but hurts one that does not,\n" +
    "and weaker models do not reliably use the tool even when handed it. See README.md.",
);
