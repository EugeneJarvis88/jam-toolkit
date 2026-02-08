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
  codeExamples: Array<{ language: string; code: string }>;
}

export function parseChallenge(markdown: string): ParsedChallenge {
  const result: ParsedChallenge = {
    title: '',
    bounty: 0,
    currency: 'USDC',
    difficulty: 'medium',
    deadline: '',
    topics: [],
    description: '',
    requirements: [],
    bonusPoints: [],
    judgingCriteria: {},
    codeExamples: [],
  };

  // Extract title from first heading
  const titleMatch = markdown.match(/^#\s+(.+?)$/m);
  if (titleMatch) {
    result.title = titleMatch[1].replace(/\[.*?\]\s*/, '').trim();
  }

  // Extract bounty metadata
  const bountyMatch = markdown.match(/\*\*Bounty\*\*:\s*(\d+)\s*(\w+)/i);
  if (bountyMatch) {
    result.bounty = parseInt(bountyMatch[1], 10);
    result.currency = bountyMatch[2].toUpperCase();
  }

  const difficultyMatch = markdown.match(/\*\*Difficulty\*\*:\s*(\w+)/i);
  if (difficultyMatch) {
    result.difficulty = difficultyMatch[1].toLowerCase();
  }

  const deadlineMatch = markdown.match(/\*\*Deadline\*\*:\s*([\d-]+)/i);
  if (deadlineMatch) {
    result.deadline = deadlineMatch[1];
  }

  const topicsMatch = markdown.match(/\*\*Topics\*\*:\s*(.+)/i);
  if (topicsMatch) {
    result.topics = topicsMatch[1].split(',').map(t => t.trim());
  }

  // Extract description section
  const descMatch = markdown.match(/## Description\s+([\s\S]*?)(?=\n##|$)/i);
  if (descMatch) {
    result.description = descMatch[1].trim();
  }

  // Extract requirements (checklist items)
  const reqMatches = markdown.matchAll(/- \[[ x]\]\s+(.+)/g);
  for (const match of reqMatches) {
    result.requirements.push(match[1].trim());
  }

  // Extract bonus points
  const bonusSection = markdown.match(/## Bonus Points?\s+([\s\S]*?)(?=\n##|$)/i);
  if (bonusSection) {
    const bonusMatches = bonusSection[1].matchAll(/- (.+)/g);
    for (const match of bonusMatches) {
      result.bonusPoints.push(match[1].trim());
    }
  }

  // Extract judging criteria
  const judgingSection = markdown.match(/## Judging Criteria\s+([\s\S]*?)(?=\n##|$)/i);
  if (judgingSection) {
    const criteriaMatches = judgingSection[1].matchAll(/- (.+?):\s*(\d+)%/g);
    for (const match of criteriaMatches) {
      result.judgingCriteria[match[1].trim()] = parseInt(match[2], 10);
    }
  }

  // Extract code examples
  const codeMatches = markdown.matchAll(/```(\w+)?\n([\s\S]*?)```/g);
  for (const match of codeMatches) {
    result.codeExamples.push({
      language: match[1] || 'text',
      code: match[2].trim(),
    });
  }

  return result;
}
