"use strict";
/**
 * URL-safe slug generator
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateSlug = generateSlug;
function generateSlug(name, options = {}) {
    const maxLength = options.maxLength ?? 50;
    const separator = options.separator ?? '-';
    const lowercase = options.lowercase ?? true;
    let slug = name
        // Replace accented characters
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        // Convert to lowercase if enabled
        .toLowerCase()
        // Replace spaces and underscores with separator
        .replace(/[\s_]+/g, separator)
        // Remove invalid characters
        .replace(/[^a-z0-9-]/gi, '')
        // Replace multiple separators with single
        .replace(new RegExp(`${separator}+`, 'g'), separator)
        // Trim separators from start and end
        .replace(new RegExp(`^${separator}|${separator}$`, 'g'), '');
    // Apply case preference
    if (!lowercase) {
        slug = slug.toLowerCase();
    }
    // Truncate to maxLength, avoiding cutting in middle of word
    if (slug.length > maxLength) {
        slug = slug.substring(0, maxLength);
        const lastSep = slug.lastIndexOf(separator);
        if (lastSep > maxLength * 0.5) {
            slug = slug.substring(0, lastSep);
        }
    }
    return slug;
}
