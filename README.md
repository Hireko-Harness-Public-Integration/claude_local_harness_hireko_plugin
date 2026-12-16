# Hireko for Claude Code

Find a job by title in Claude, then open its **Results** page in [Hireko](https://hireko.ai). Sign in to the recruiter dashboard to find the participant, play an available interview video or read the **AI Summary**. The skill looks up job records. Playback and summaries stay in Hireko.

## Try the lookup skill

Use the `hireko-recruiting` skill. In Claude Code, type `/hireko-open-plugin:hireko-recruiting` followed by your request.

- “Find our Data Engineer openings.”
- “Show the creation dates and IDs for the two Platform Engineer jobs.”
- “Give me the Hireko Results link for the opening I selected.”

## Recording and consent

Hireko conducts AI interviews. Before the interview starts, participants must accept Hireko’s Terms and Conditions. The linked terms explain that Hireko may record audio and video for evaluation. The Claude plugin does not start a recording or access the camera or microphone.

The plugin itself is in [`claude-plugin/`](claude-plugin/). Its [README](claude-plugin/README.md) covers the tools, how sign-in works, and exactly what data is sent where.

## Install

For local sign-in, add this marketplace in Claude Code.

```bash
claude plugin marketplace add Hireko-Harness-Public-Integration/claude_local_harness_hireko_plugin
claude plugin install hireko-open-plugin@hireko-open-plugin
```

Then ask Claude to sign in to Hireko (the `login` tool, or `/HirekoOpenPlugin`). Your browser opens your company's usual Hireko login page; you sign in there with your Hireko company name and your usual recruiter login. The plugin runs a small local helper, so it needs Node.js 20 or newer.

## Support

- Hireko: [hireko.ai](https://hireko.ai) · [Privacy policy](https://hireko.ai/privacy)
- Support: `developer_hireko@hireko.ai`
- License: [MIT](LICENSE)
