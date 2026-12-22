# Would this Playwright test catch an $8 mistake?

[Copy the checkout prompt](prompt-02.txt) or [read the test it produced](src/agent-02.ts).

An $80 ticket with SAVE10 should cost $72. There is no tax or shipping. Both pages say "Order confirmed". Only one shows the right amount on the receipt. This demo uses fictional orders and a local browser. No payment is processed.

## Run the same check on both pages

From this folder on Windows, use Node.js 26 and npm. The setup downloads Playwright and Chromium. The tests run locally without an AI account.

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
npx.cmd playwright install chromium --only-shell
node src/agent-02.ts /bug
$LASTEXITCODE
node src/agent-02.ts /fixed
$LASTEXITCODE
```

On /bug, expect $72.00, observe $80.00, and get exit 1. On /fixed, observe $72.00 and get exit 0. Check the actual message before counting a failure as evidence.

## Try the two-receipt puzzle

What happens if you change only the price of an older order? Make a prediction, then try it.

```powershell
npm.cmd run puzzle
npm.cmd test
```

The puzzle runs the unchanged second test against three local copies. The current receipt is always wrong at $80. The puzzle command succeeds when it reproduces the observed pattern, including a missed bug. To check a single receipt directly, use the commands above.

<details>
<summary>Why does the result change?</summary>

Adding a previous order alone keeps the test red. In the redesign, the old order inherits the selector `#paid`. Its $72 makes the test pass. Change that old amount to $65 and the same test fails. The current order never changed.

The [eight golden cases](src/golden.test.ts) specify what should happen for the current order. An $80 ticket with a 10% discount should display $72.00, in the visible Paid row of that order. We scope the check to the main receipt and keep the older order outside it. A correct order must pass even if the old price differs. A wrong or hidden current amount must be rejected even if the older amount matches. These expected outcomes come from the rule. Review them manually if the rule changes.

</details>

## What ran in the episode

| Setting | Recorded value |
| --- | --- |
| Agent environment | OpenAI Codex, two separate sessions on 2026-12-21 |
| Exact model ID, reasoning effort, client build and active skills | Not recorded for either original session |
| Inputs | Same local checkout, one generation per task, shared setup instructions |
| Short task | [Prompt 1](prompt-01.txt) and [saved test 1](src/agent-01.ts). The task leaves the price implicit. |
| Explicit task | [Prompt 2](prompt-02.txt) and [saved test 2](src/agent-02.ts). This task specifies $72 and visibility. |
| Replay verified on 2026-12-22 | Windows, Node.js 26.15.0, Playwright 1.66.1, Chromium 161.0.8219.4 headless |

The heading-only test is a teaching example. Both saved tests caught the $8 error. The hidden amount and two-receipt cases were added after reading the tests. These two examples cannot rank prompts, models or providers.

## Give the prompt to an agent

Use [the suggested task](prompt-02.txt). The separate setup instructions were to use local Playwright, import serve() from src/demo.ts, accept the demo route as the first argument, and leave the demo untouched. Save a new attempt beside the example under a different filename. For a fresh attempt, give the agent only the demo, selected prompt and setup files so it cannot read the answer first.

Replaying the saved tests needs no AI provider. A fresh generation may differ. Record your date, commit, provider, agent client and version, requested and observed model and reasoning effort, enabled skills, prompt, number of attempts, and results on both routes. If a setting is unknown, say so. Compare which defects the test detects and which valid examples it accepts.

For your own app, replace the action, the visible outcome, the independently known value and the two local scenarios. Ask yourself which customer or order the assertion actually reads.

## Reproduce the comparisons

- `npm.cmd run agents -- second` runs the saved test on the working receipt, the wrong amount and a hidden amount. The wrapper exits zero if the three individual outcomes match the demonstration.
- `npm.cmd run bench` compares a teaching example that checks only the heading with a check of the receipt amount. The heading passes on both pages.
- `npm.cmd run agents` also includes the first agent's test and its visibility repair. That first agent had been asked simply to apply SAVE10, order and verify confirmation. Both agents caught $80. Only the first missed a price hidden with CSS. We selected the hidden case after inspecting both tests.

The video demonstrates the displayed amount. A real charge and a stored order would need separate evidence. Local logs in reports/ may contain private paths.