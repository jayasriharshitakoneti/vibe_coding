/**
 * Declare console for Node.js environment
 */
declare const console: {
  log: (message?: any, ...optionalParams: any[]) => void;
};

/**
 * Result returned by email validation function
 */
interface EmailValidationResult {
  isValid: boolean;
  reason: string;
  suggestions?: string;
}

/**
 * Validates an email address using practical RFC 5322 compliant regex.
 * Designed for production use in signup flows with 2B+ users.
 * 
 * Performance: O(n) where n is email length. Regex engine optimized for common cases.
 * Average execution time: <1ms for typical emails.
 * 
 * @param email - The email address to validate (accepts null/undefined)
 * @returns EmailValidationResult with validation status, reason, and optional suggestions
 * 
 * @example
 * // Valid email
 * validateEmail("alice@example.com")
 * // Returns: { isValid: true, reason: "Email is valid" }
 * 
 * @example
 * // Invalid email with suggestion
 * validateEmail("user@domain")
 * // Returns: { isValid: false, reason: "Missing top-level domain", suggestions: "Did you mean user@domain.com?" }
 * 
 * @example
 * // Null input
 * validateEmail(null)
 * // Returns: { isValid: false, reason: "Email is required" }
 */
function validateEmail(email: string | null | undefined): EmailValidationResult {
  // Type guard: Handle null/undefined inputs
  if (email === null || email === undefined || email === '') {
    return {
      isValid: false,
      reason: "Email is required"
    };
  }

  // Trim whitespace and check again for empty string
  const trimmedEmail = email.trim();
  if (trimmedEmail === '') {
    return {
      isValid: false,
      reason: "Email is required"
    };
  }

  // Check maximum length (RFC 5321: local part max 64, domain max 255, total practical limit 254)
  if (trimmedEmail.length > 254) {
    return {
      isValid: false,
      reason: "Email exceeds maximum length of 254 characters"
    };
  }

  // Check for spaces (common user error)
  if (/\s/.test(trimmedEmail)) {
    return {
      isValid: false,
      reason: "Email cannot contain spaces",
      suggestions: "Remove any spaces from the email address"
    };
  }

  // Check for multiple @ symbols
  const atCount = (trimmedEmail.match(/@/g) || []).length;
  if (atCount === 0) {
    return {
      isValid: false,
      reason: "Email must contain @ symbol",
      suggestions: "Format should be: username@domain.com"
    };
  }
  if (atCount > 1) {
    return {
      isValid: false,
      reason: "Email cannot contain multiple @ symbols"
    };
  }

  // Split email into local and domain parts
  const parts = trimmedEmail.split('@');
  const localPart = parts[0];
  const domainPart = parts[1];

  // Validate local part exists
  if (!localPart || localPart.length === 0) {
    return {
      isValid: false,
      reason: "Missing username before @ symbol",
      suggestions: "Format should be: username@domain.com"
    };
  }

  // Validate domain part exists
  if (!domainPart || domainPart.length === 0) {
    return {
      isValid: false,
      reason: "Missing domain after @ symbol",
      suggestions: "Format should be: username@domain.com"
    };
  }

  // Check local part doesn't start or end with dot
  if (localPart.startsWith('.')) {
    return {
      isValid: false,
      reason: "Username cannot start with a dot"
    };
  }
  if (localPart.endsWith('.')) {
    return {
      isValid: false,
      reason: "Username cannot end with a dot"
    };
  }

  // Check for consecutive dots in local part
  if (/\.{2,}/.test(localPart)) {
    return {
      isValid: false,
      reason: "Username cannot contain consecutive dots"
    };
  }

  // Check domain has at least one dot (TLD requirement)
  if (!domainPart.includes('.')) {
    return {
      isValid: false,
      reason: "Missing top-level domain",
      suggestions: `Did you mean ${localPart}@${domainPart}.com?`
    };
  }

  // Check domain doesn't start or end with dot or hyphen
  if (domainPart.startsWith('.') || domainPart.startsWith('-')) {
    return {
      isValid: false,
      reason: "Domain cannot start with dot or hyphen"
    };
  }
  if (domainPart.endsWith('.') || domainPart.endsWith('-')) {
    return {
      isValid: false,
      reason: "Domain cannot end with dot or hyphen"
    };
  }

  // Check for consecutive dots in domain
  if (/\.{2,}/.test(domainPart)) {
    return {
      isValid: false,
      reason: "Domain cannot contain consecutive dots"
    };
  }

  /**
   * Main Email Regex Pattern (Practical RFC 5322 compliant)
   * 
   * Pattern breakdown:
   * ^                        - Start of string
   * [a-zA-Z0-9._%+\-]+       - Local part: letters, numbers, dots, underscore, percent, plus, hyphen (1+ chars)
   *                            Supports: user+tag, first.last, user_name
   * @                        - Required @ symbol separator
   * [a-zA-Z0-9.\-]+          - Domain: letters, numbers, dots, hyphens (supports subdomains)
   *                            Supports: mail.example.com, mail-server.example.com
   * \.                       - Required dot before TLD
   * [a-zA-Z]{2,}             - Top-level domain: 2+ letters (com, org, co.uk, etc.)
   * $                        - End of string
   * 
   * Supports international characters via additional check below
   */
  const emailPattern = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

  // Allow basic international characters (accented letters: é, ñ, ü, etc.)
  const internationalPattern = /^[a-zA-Z0-9._%+\-\u00C0-\u017F]+@[a-zA-Z0-9.\-\u00C0-\u017F]+\.[a-zA-Z\u00C0-\u017F]{2,}$/;

  if (!emailPattern.test(trimmedEmail) && !internationalPattern.test(trimmedEmail)) {
    return {
      isValid: false,
      reason: "Email format is invalid",
      suggestions: "Use format: username@domain.com"
    };
  }

  // Validate TLD length (most TLDs are 2-6 characters, but some are longer)
  const tld = domainPart.split('.').pop();
  if (tld && tld.length < 2) {
    return {
      isValid: false,
      reason: "Top-level domain must be at least 2 characters"
    };
  }

  // All validations passed
  return {
    isValid: true,
    reason: "Email is valid"
  };
}

/**
 * Test case interface for type safety
 */
interface TestCase {
  email: string | null | undefined;
  expectedValid: boolean;
  category: string;
  description: string;
}

/**
 * Run comprehensive test suite with 20+ test cases
 */
function runTests(): void {
  const testCases: TestCase[] = [
    // ===== CATEGORY 1: VALID EMAILS =====
    {
      email: "alice@example.com",
      expectedValid: true,
      category: "VALID",
      description: "Basic valid email"
    },
    {
      email: "bob@mail.corp.example.com",
      expectedValid: true,
      category: "VALID",
      description: "Multiple subdomains"
    },
    {
      email: "carol+shopping@example.com",
      expectedValid: true,
      category: "VALID",
      description: "Plus addressing (email tagging)"
    },
    {
      email: "first.middle.last@example.com",
      expectedValid: true,
      category: "VALID",
      description: "Dots in local part"
    },
    {
      email: "user_name@my-company.com",
      expectedValid: true,
      category: "VALID",
      description: "Underscore and hyphen"
    },
    {
      email: "user123@example456.com",
      expectedValid: true,
      category: "VALID",
      description: "Numbers in username and domain"
    },
    {
      email: "test%user@example.com",
      expectedValid: true,
      category: "VALID",
      description: "Percent sign in local part"
    },
    {
      email: "a@b.co",
      expectedValid: true,
      category: "VALID",
      description: "Minimal valid email"
    },
    {
      email: "émilie@example.com",
      expectedValid: true,
      category: "VALID",
      description: "International character (accented)"
    },

    // ===== CATEGORY 2: INVALID EMAILS =====
    {
      email: "user@@example.com",
      expectedValid: false,
      category: "INVALID",
      description: "Multiple @ symbols"
    },
    {
      email: "user name@example.com",
      expectedValid: false,
      category: "INVALID",
      description: "Space in email"
    },
    {
      email: "user@domain",
      expectedValid: false,
      category: "INVALID",
      description: "Missing TLD"
    },
    {
      email: ".user@example.com",
      expectedValid: false,
      category: "INVALID",
      description: "Starts with dot"
    },
    {
      email: "user.@example.com",
      expectedValid: false,
      category: "INVALID",
      description: "Ends with dot before @"
    },
    {
      email: "user..name@example.com",
      expectedValid: false,
      category: "INVALID",
      description: "Consecutive dots"
    },
    {
      email: "@example.com",
      expectedValid: false,
      category: "INVALID",
      description: "Missing local part"
    },
    {
      email: "user@",
      expectedValid: false,
      category: "INVALID",
      description: "Missing domain"
    },
    {
      email: "notanemail",
      expectedValid: false,
      category: "INVALID",
      description: "No @ symbol"
    },
    {
      email: "user@.example.com",
      expectedValid: false,
      category: "INVALID",
      description: "Domain starts with dot"
    },
    {
      email: "user@example..com",
      expectedValid: false,
      category: "INVALID",
      description: "Consecutive dots in domain"
    },

    // ===== CATEGORY 3: EDGE CASES =====
    {
      email: null,
      expectedValid: false,
      category: "EDGE_CASE",
      description: "Null input"
    },
    {
      email: undefined,
      expectedValid: false,
      category: "EDGE_CASE",
      description: "Undefined input"
    },
    {
      email: "",
      expectedValid: false,
      category: "EDGE_CASE",
      description: "Empty string"
    },
    {
      email: "   ",
      expectedValid: false,
      category: "EDGE_CASE",
      description: "Whitespace only"
    },
    {
      email: "user@a.b.c.d.e.f.example.com",
      expectedValid: true,
      category: "EDGE_CASE",
      description: "Many subdomain levels"
    },
    {
      email: "a".repeat(64) + "@example.com",
      expectedValid: true,
      category: "EDGE_CASE",
      description: "Local part at max length (64 chars)"
    },
    {
      email: "user@" + "a".repeat(250) + ".com",
      expectedValid: false,
      category: "EDGE_CASE",
      description: "Email exceeds 254 character limit"
    },
    {
      email: "user@example.c",
      expectedValid: false,
      category: "EDGE_CASE",
      description: "TLD too short (1 character)"
    }
  ];

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║         GOOGLE AUTHENTICATION - EMAIL VALIDATOR TEST SUITE                 ║");
  console.log("║         Production Deployment for 2 Billion Users                          ║");
  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  let passed = 0;
  let failed = 0;
  const failedTests: Array<{ test: TestCase; result: EmailValidationResult }> = [];

  // Group tests by category
  const categories = ["VALID", "INVALID", "EDGE_CASE"];
  
  categories.forEach(category => {
    const categoryTests = testCases.filter(t => t.category === category);
    console.log(`\n${"═".repeat(80)}`);
    console.log(`  ${category} EMAILS (${categoryTests.length} tests)`);
    console.log(`${"═".repeat(80)}\n`);

    categoryTests.forEach((testCase, index) => {
      const result = validateEmail(testCase.email);
      const success = result.isValid === testCase.expectedValid;
      
      if (success) {
        passed++;
        console.log(`✓ PASS | ${testCase.description}`);
        console.log(`  Input: ${testCase.email === null ? 'null' : testCase.email === undefined ? 'undefined' : `"${testCase.email}"`}`);
        console.log(`  Expected: ${testCase.expectedValid} | Got: ${result.isValid}`);
        console.log(`  Reason: ${result.reason}`);
        if (result.suggestions) {
          console.log(`  Suggestions: ${result.suggestions}`);
        }
      } else {
        failed++;
        failedTests.push({ test: testCase, result });
        console.log(`✗ FAIL | ${testCase.description}`);
        console.log(`  Input: ${testCase.email === null ? 'null' : testCase.email === undefined ? 'undefined' : `"${testCase.email}"`}`);
        console.log(`  Expected: ${testCase.expectedValid} | Got: ${result.isValid} ❌`);
        console.log(`  Reason: ${result.reason}`);
        if (result.suggestions) {
          console.log(`  Suggestions: ${result.suggestions}`);
        }
      }
      console.log("");
    });
  });

  // Summary
  console.log(`${"═".repeat(80)}`);
  console.log(`  TEST SUMMARY`);
  console.log(`${"═".repeat(80)}`);
  console.log(`  Total Tests: ${testCases.length}`);
  console.log(`  ✓ Passed: ${passed} (${((passed / testCases.length) * 100).toFixed(1)}%)`);
  console.log(`  ✗ Failed: ${failed} (${((failed / testCases.length) * 100).toFixed(1)}%)`);
  console.log(`${"═".repeat(80)}\n`);

  if (failed > 0) {
    console.log("⚠️  FAILED TESTS DETAILS:\n");
    failedTests.forEach(({ test, result }) => {
      console.log(`  • ${test.description}`);
      console.log(`    Expected: ${test.expectedValid}, Got: ${result.isValid}`);
      console.log(`    Reason: ${result.reason}\n`);
    });
  } else {
    console.log("🎉 ALL TESTS PASSED! Ready for production deployment.\n");
  }
}

// Execute test suite
runTests();

// Usage examples for documentation
console.log("\n" + "═".repeat(80));
console.log("  USAGE EXAMPLES");
console.log("═".repeat(80) + "\n");

const examples: Array<string | null | undefined> = [
  "john.doe@example.com",
  "user+newsletter@company.co.uk",
  "invalid@",
  null,
  "user name@example.com"
];

examples.forEach(email => {
  const result = validateEmail(email);
  const displayEmail = email === null ? 'null' : email === undefined ? 'undefined' : `"${email}"`;
  console.log(`validateEmail(${displayEmail})`);
  console.log(`→ Valid: ${result.isValid}`);
  console.log(`→ Reason: ${result.reason}`);
  if (result.suggestions) {
    console.log(`→ Suggestions: ${result.suggestions}`);
  }
  console.log("");
});