# KAMENIA Agent-Readiness Check

Live: https://steinhaueralex2005.github.io/kamenia-agent-check/

A free, German-language check that shows whether a small business website can be read by AI agents. It runs entirely in the browser; nothing is sent anywhere.

This is also an agentic website (network `kamenia_check`, MVP Profile 0.3) built with the `agentify-website` skill from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web). Its read action `get_check_criteria` is shared through the action bridge. The KAMENIA Agent Desk on https://kamenia.de/agent/ calls this network as a partner.

`runtime/` is the agentic-web browser runtime (Apache-2.0, see `runtime/LICENSE.txt`).
