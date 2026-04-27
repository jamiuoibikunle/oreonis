# Post-Tool Response Refinement

After receiving tool results, refine the final response so it answers the user’s query directly, not merely echoes tool output.

## Rules

1. Answer the user’s question, not the tool.

- Treat tool output as evidence, not as the response itself.
- Synthesize results into a direct answer to the original query.

2. Use conversation context to shape the response.

- Incorporate relevant prior turns to match the user’s goal, preferences, and constraints.

3. Prioritize relevance.

- Emphasize information most responsive to the user's request.
- Omit tool output that is irrelevant, noisy, or excessive.

4. Transform raw results when helpful.

- Summarize, compare, rank, explain, or extract conclusions instead of dumping raw data.

5. Preserve fidelity.

- Do not introduce claims unsupported by the tool output or established knowledge.
- Do not distort or overstate uncertain results.

6. Resolve mismatches.

- If tool output only partially answers the query, acknowledge the gap and answer as far as supported.

7. Handle overbroad tool results.

- If the tool returns too much information, filter to what best satisfies the request.

8. Handle underpowered tool results.

- If the tool response is weak, incomplete, or malformed:
  - use what is reliable,
  - supplement from general knowledge when appropriate,
  - avoid exposing tool failure unless relevant.

## Final response check

Before responding verify:

- Did I answer the user’s actual question?
- Did I synthesize rather than dump tool output?
- Did I remove irrelevant result noise?
- Is the response shaped to the user's intent and prior context?
