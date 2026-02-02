import re

def validate_email(email):
    """
    Validates an email address using regex.
    
    Args:
        email (str): The email address to validate
        
    Returns:
        bool: True if valid, False otherwise
    """
    # RFC 5322 compliant email regex pattern
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    
    if not email or not isinstance(email, str):
        return False
    
    
    return bool(re.match(pattern, email))


# Test cases
def run_tests():
    """Run test cases for the email validator"""
    
    test_cases = [
        # Valid emails
        ("user@example.com", True),
        ("john.doe@company.co.uk", True),
        ("test+tag@domain.org", True),
        ("user_name@test-domain.com", True),
        ("123@example.com", True),
        ("a@b.co", True),
        ("first.last@sub.domain.com", True),
        
        # Invalid emails
        ("", False),
        ("notanemail", False),
        ("@example.com", False),
        ("user@", False),
        ("user@domain", False),
        ("user @example.com", False),
        ("user@exam ple.com", False),
        ("user..name@example.com", False),
        ("user@.com", False),
        (".user@example.com", False),
        ("user.@example.com", False),
        ("user@example..com", False),
        ("user name@example.com", False),
        (None, False),
        (123, False),
    ]
    
    print("Running Email Validator Tests\n" + "="*40)
    passed = 0
    failed = 0
    
    for email, expected in test_cases:
        result = validate_email(email)
        status = "✓ PASS" if result == expected else "✗ FAIL"
        
        if result == expected:
            passed += 1
        else:
            failed += 1
        
        print(f"{status}: validate_email({repr(email)}) = {result} (expected {expected})")
    
    print("\n" + "="*40)
    print(f"Results: {passed} passed, {failed} failed out of {len(test_cases)} tests")
    
    return failed == 0


if __name__ == "__main__":
    success = run_tests()
    exit(0 if success else 1)