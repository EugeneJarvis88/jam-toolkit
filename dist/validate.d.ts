/**
 * Local test runner for validating submissions
 */
export interface TestCase {
    name: string;
    input: unknown;
    expected: unknown;
    timeout?: number;
}
export interface ValidationResult {
    passed: boolean;
    total: number;
    failures: Array<{
        name: string;
        expected: unknown;
        actual: unknown;
        error?: string;
    }>;
    duration: number;
}
export declare function validateSubmission(code: string, testCases: TestCase[], options?: {
    entryPoint?: string;
    timeout?: number;
}): Promise<ValidationResult>;
