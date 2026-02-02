# My Personal Prompt Engineering Template

---

## Template Structure

This is my reusable template for creating effective prompts based on what I learned from the Prompt Engineering Battle assignment. Use this for any coding task, technical implementation, or problem-solving with AI.

---

## THE TEMPLATE

```
ROLE: [Who is the AI? Be specific about expertise level and context]
Example: "You are a senior software engineer at [Company] who specializes in [Domain]"

CONTEXT: [Why does this matter? What's the business/user impact?]
Example: "This will be used by [X users/systems] and needs to handle [specific scale/requirement]"

TASK: [What exactly needs to be built? One clear sentence]
Example: "Create a [specific thing] that [does specific action]"

REQUIREMENTS:

MUST HAVE (DO):
1. [Specific feature or constraint]
2. [Specific technical requirement]
3. [Specific quality standard]
4. [Include test cases / validation]
5. [Type safety / documentation requirement]
[Add more as needed - aim for 5-10 items]

MUST NOT (DO NOT):
1. [Specific thing to avoid]
2. [Library/approach not allowed]
3. [Common mistake to prevent]
4. [Quality issue to avoid]
[Add 3-5 critical constraints]

TECHNICAL SPECIFICATIONS:
- Technology/Language: [TypeScript, React, Python, etc.]
- Data structures: [Specify if important: "Use Map for O(1) lookups"]
- API/Interface: [Exact function signatures or component props]
- Performance: [Any time/space complexity requirements]

EXAMPLES:

Valid/Success Cases:
1. [Specific example with expected output]
2. [Another example]
3. [Edge case example]

Invalid/Failure Cases:
1. [What should fail and why]
2. [Another failure case]

EDGE CASES TO HANDLE:
1. [Null/undefined/empty inputs]
2. [Extreme values - very large/small]
3. [Error conditions - network failures, storage full, etc.]
4. [Concurrent access / race conditions if applicable]
[List 5-10 specific edge cases]

DESIGN DECISIONS:
[If you've thought about the design, include your decisions here]
1. [Decision about data structure choice]
2. [Decision about algorithm approach]
3. [Decision about error handling strategy]
4. [Decision about edge case behavior]

SUCCESS CRITERIA:
1. [Specific measurable outcome - "All X test cases pass"]
2. [Quality standard - "Zero TypeScript errors"]
3. [Performance target - "Operations complete in O(1) time"]
4. [User experience goal - "Works on first try"]
[Aim for 5-7 clear criteria]

OUTPUT FORMAT:
[Specify exactly what you want back]
- For code: "Provide complete implementation with comments"
- For artifacts: "Create as [artifact type] that renders immediately"
- For analysis: "Provide structured response with examples"

QUESTIONS FOR ME:
[Optional but recommended for complex tasks]
Before implementing, please ask me these questions:
1. [Design question about approach]
2. [Question about edge case handling]
3. [Question about user experience]
4. [Question about trade-offs]
```

---
