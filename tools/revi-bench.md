# Revi local model benchmark

Install Node.js 22 or later. In LM Studio load a chat model and start the Developer server on port 1234. No browser CORS setting is needed. On Windows double-click revi-bench.cmd. It runs 20 prompts and offers to continue to 10,000. Stop with Ctrl+C. Repeating the command resumes and retries errors.

From the folder containing the script you can also run

    node revi-bench.mjs --limit 20
    node revi-bench.mjs --limit 10000

If multiple models are available, supply --model "model-id". Use --out "run-two" to compare another model or settings. Use --port for a different local port. Only loopback is supported. The server must allow local requests without a token.

See ReviBenchmark in your user home folder for report.md and answers.jsonl. The report updates after the first prompt, every 100 and at completion. The last entry per ID counts. Timing includes any cold start. A truncated answer counts as an error. Keep reports local.

This measures the chat model with synthetic messages and a short Revi prompt. It bypasses site routing, retrieval, voice and tool execution. It tests file content and honest action limitations. It does not create files or click site controls. Exact checks can reject otherwise reasonable wording. Read the review rows for relevance, warmth and usefulness. The prompt variations repeat templates. Scores do not predict performance on every real conversation.
