# Does a calculator tool make an LLM better at math?

A small, reproducible study: give three Llama models (3B / 8B / 70B) the **same
120 GSM8K problems, twice** -- once as plain chain-of-thought, once as a **ReAct
agent with a calculator tool** -- and measure whether the tool helps, and how
reliably each model actually uses it. Companion to
[karimnsemaan.me/work/agent-tool-eval](https://karimnsemaan.me/work/agent-tool-eval).

## The result

| Model | plain CoT | agent (+ tool) | tool helped | tool used |
| --- | --- | --- | --- | --- |
| Llama 3.2 **3B** | 64.2% | 60.0% | **-4.2 pt** | **23%** |
| Llama 3.1 **8B** | 60.8% | 65.0% | **+4.2 pt** | **44%** |
| Llama 3.3 **70B** | 97.5% | 92.5% | **-5.0 pt** | **100%** |

Two findings:

1. **The tool only helps the model in the middle.** It helps the 8B (+4.2 pt)
   but *hurts* both the 3B and the 70B. The 70B is already near-ceiling (97.5%),
   so the agent loop only adds failure surface; the 8B often gets *stuck* in the
   loop (it hits the step cap); the 3B mostly *ignores* the tool and answers raw.
2. **Tool-use reliability scales with capability:** 23% (3B) -> 44% (8B) -> 100%
   (70B). The model that would benefit most from the tool uses it the least.

## Reproduce it yourself

```bash
node reproduce.mjs
```

Recomputes the table above from `data/records.csv` (one row per attempt: model,
condition, correct, tool_calls, steps, failure). **No dependencies.**

## How it works

- The agent is a **ReAct loop**: the model writes `CALC: <expression>`, a SAFE
  shunting-yard evaluator (no `eval()`) returns `RESULT: <value>`, and it loops
  until `ANSWER: <number>` or a 6-step cap. Plain CoT is a single turn ending in
  `ANSWER:`.
- Final answers are graded by **exact numeric match** to the GSM8K gold; failures
  are tagged deterministically (`wrong_no_tool`, `wrong_with_tool`, `max_steps`,
  `empty_response`).
- The eval harness (GSM8K via the HuggingFace datasets-server, models via NVIDIA
  NIM at temperature 0) lives in the portfolio repo.

## Honest caveats

- **N = 120, single run, temperature 0.** One honest snapshot, not a population
  estimate.
- **Cross-model RAW accuracy is noisy** because format adherence differs (the 8B's
  plain accuracy is dragged down by format misses where it never emits `ANSWER:`).
  Read the **within-model plain-vs-agent delta** and the **tool-use rate** as the
  robust signals, not the cross-model accuracy ranking.
- **GSM8K only** (arithmetic word problems), where a calculator is the natural
  tool. The pattern may differ for other tools and tasks.

## Links

- Write-up + interactive demo: https://karimnsemaan.me/work/agent-tool-eval
- Sibling calibration toolkit: https://github.com/karimsemaan/calibration-kit (`@kas0235/calibration`)
- Portfolio: https://karimnsemaan.me

## License

MIT (c) 2026 Karim Semaan
