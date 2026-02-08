"use strict";
/**
 * Local test runner for validating submissions
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateSubmission = validateSubmission;
async function validateSubmission(code, testCases, options = {}) {
    const startTime = Date.now();
    const failures = [];
    const timeout = options.timeout ?? 5000;
    const entryPoint = options.entryPoint ?? 'solution';
    // Create function from code string
    let fn;
    try {
        // Wrap code in module pattern
        const wrappedCode = `
      ${code}
      return typeof ${entryPoint} === 'function' ? ${entryPoint} : null;
    `;
        fn = new Function(wrappedCode)();
        if (!fn) {
            throw new Error(`Entry point '${entryPoint}' not found in code`);
        }
    }
    catch (error) {
        return {
            passed: false,
            total: testCases.length,
            failures: testCases.map(tc => ({
                name: tc.name,
                expected: tc.expected,
                actual: undefined,
                error: `Code compilation failed: ${error}`,
            })),
            duration: Date.now() - startTime,
        };
    }
    // Run each test case
    for (const tc of testCases) {
        const caseTimeout = tc.timeout ?? timeout;
        try {
            const actual = await Promise.race([
                Promise.resolve(fn(tc.input)),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), caseTimeout)),
            ]);
            if (!deepEqual(actual, tc.expected)) {
                failures.push({
                    name: tc.name,
                    expected: tc.expected,
                    actual,
                });
            }
        }
        catch (error) {
            failures.push({
                name: tc.name,
                expected: tc.expected,
                actual: undefined,
                error: String(error),
            });
        }
    }
    return {
        passed: failures.length === 0,
        total: testCases.length,
        failures,
        duration: Date.now() - startTime,
    };
}
function deepEqual(a, b) {
    if (a === b)
        return true;
    if (typeof a !== typeof b)
        return false;
    if (a === null || b === null)
        return a === b;
    if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length)
            return false;
        return a.every((val, i) => deepEqual(val, b[i]));
    }
    if (typeof a === 'object' && typeof b === 'object') {
        const keysA = Object.keys(a);
        const keysB = Object.keys(b);
        if (keysA.length !== keysB.length)
            return false;
        return keysA.every(key => deepEqual(a[key], b[key]));
    }
    return false;
}
