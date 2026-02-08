/**
 * Parse challenge markdown to structured data
 */
export interface ParsedChallenge {
    title: string;
    bounty: number;
    currency: string;
    difficulty: string;
    deadline: string;
    topics: string[];
    description: string;
    requirements: string[];
    bonusPoints: string[];
    judgingCriteria: Record<string, number>;
    codeExamples: Array<{
        language: string;
        code: string;
    }>;
}
export declare function parseChallenge(markdown: string): ParsedChallenge;
