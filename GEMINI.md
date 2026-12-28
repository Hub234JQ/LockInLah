# LockInLah: Gemini CLI and Antigravity

Read docs/AI-TEAM.md first and follow it. Several AIs (Claude, ChatGPT/Codex, Antigravity, Kiro and others) push to main at the same time.

In short:
1. Run `node tools/team.mjs start`, then `node tools/team.mjs desk "<task>"` to get your own up-to-date folder for this task (so several AIs can work on different tasks at once).
2. Claim your area: `node tools/team.mjs claim "<area>" --by <your AI name> --files <files>`.
3. Never undo or rewrite another AI's feature unless the owner asked for it.
4. Raise the version by exactly 1, run `node tools/site.mjs sync` and `node tools/team.mjs check`, merge origin/main, then push once. Never use --no-verify or force push.
5. If this laptop has AGENTS.md (private), read it too.

Your --by name: Gemini (Gemini CLI) or Antigravity (Antigravity app)
