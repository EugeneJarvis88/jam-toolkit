"use strict";
/**
 * Format code for submission (simple formatter, no deps)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatSolution = formatSolution;
function formatSolution(code, language, options = {}) {
    const indent = options.indent ?? 2;
    const maxLineLength = options.maxLineLength ?? 80;
    const trimTrailing = options.trimTrailing ?? true;
    let formatted = code;
    // Normalize line endings
    formatted = formatted.replace(/\r\n/g, '\n');
    // Trim trailing whitespace
    if (trimTrailing) {
        formatted = formatted.split('\n').map(line => line.trimEnd()).join('\n');
    }
    // Language-specific formatting
    switch (language.toLowerCase()) {
        case 'typescript':
        case 'javascript':
        case 'js':
        case 'ts':
            formatted = formatJS(formatted, indent);
            break;
        case 'python':
        case 'py':
            formatted = formatPython(formatted, indent);
            break;
        case 'json':
            try {
                const parsed = JSON.parse(formatted);
                formatted = JSON.stringify(parsed, null, indent);
            }
            catch {
                // Keep original if invalid JSON
            }
            break;
    }
    // Ensure single trailing newline
    formatted = formatted.trimEnd() + '\n';
    return formatted;
}
function formatJS(code, indent) {
    const lines = code.split('\n');
    const indentStr = ' '.repeat(indent);
    let level = 0;
    const result = [];
    for (const line of lines) {
        const trimmed = line.trim();
        // Decrease indent for closing braces
        if (trimmed.startsWith('}') || trimmed.startsWith(']') || trimmed.startsWith(')')) {
            level = Math.max(0, level - 1);
        }
        // Add indented line
        if (trimmed) {
            result.push(indentStr.repeat(level) + trimmed);
        }
        else {
            result.push('');
        }
        // Increase indent for opening braces
        const openBraces = (trimmed.match(/[{[(]/g) || []).length;
        const closeBraces = (trimmed.match(/[}\])]/g) || []).length;
        level += openBraces - closeBraces;
        level = Math.max(0, level);
    }
    return result.join('\n');
}
function formatPython(code, indent) {
    const lines = code.split('\n');
    const indentStr = ' '.repeat(indent);
    let level = 0;
    const result = [];
    for (const line of lines) {
        const trimmed = line.trim();
        // Python uses : for blocks
        if (trimmed) {
            // Dedent for certain keywords at start
            if (/^(else|elif|except|finally)/.test(trimmed)) {
                level = Math.max(0, level - 1);
            }
            result.push(indentStr.repeat(level) + trimmed);
            // Indent after :
            if (trimmed.endsWith(':')) {
                level++;
            }
        }
        else {
            result.push('');
        }
    }
    return result.join('\n');
}
