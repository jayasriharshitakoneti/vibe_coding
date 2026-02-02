---

## CHALLENGE 3: CACHING LAYER

---

### VERSION 1 -> VERSION 2: KEY IMPROVEMENTS

**WHAT CHANGED:**
1. Separated into 3 feature sections (TTL, LRU, Persistence)
2. Specified data structure: "Use Map... Store {value, expiresAt, lastAccessed}"
3. Listed 6 API methods with signatures
4. Added example usage code
5. Listed 3 edge cases as questions
6. Added section asking Claude to ask ME design questions

**WHY IT MATTERED:**
- Data structure guidance changed O(n) array to O(1) Map
- API list ensured stats() method was included
- Example usage clarified expected behavior

**RESULTS:**
- Time complexity: O(n) -> O(1)

---

### VERSION 2 -> VERSION 3: KEY IMPROVEMENTS

**WHAT CHANGED:**
1. Interview roleplay: "Backend developer interview... explain your thinking"
2. Scenario context: "API hit 10,000 times/min... survives restarts"
3. Condensed requirements (removed repetition, kept essentials)
4. Incorporated MY 6 design decisions from V2's questions
5. Added implementation flow pseudocode for get() and set()
6. Added TypeScript requirements with specific interfaces
7. Organized tests into 6 categories

**WHY IT MATTERED:**
- Interview context made Claude explain algorithms in comments
- My decisions (doubly linked list, lazy expiration, etc.) guided implementation
- Implementation flow gave clear step-by-step logic
- TypeScript interfaces eliminated type errors

**RESULTS:**
- TypeScript errors: 4 -> 0
- Test organization: Random -> 6 clear categories
- Edge case handling: 6/6

**KEY INSIGHT:**  
Providing implementation flow pseudocode guided Claude's approach while still letting it write the actual code.

**Claude Link:**
Here is the link of the conversation I had with Claude Web to solve this Challenge 3:
https://claude.ai/share/410d6cb2-d1fa-4730-8b32-25cb51ba02d3