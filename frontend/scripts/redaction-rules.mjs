/**
 * Redaction rules: shapes of AWS identifiers that must never appear in content or rendered pages.
 * Each rule is `{ name, description, shape, pattern }`.
 *  - `shape`: the bare RegExp, no boundary, so it matches anywhere (next to `-`, `_`, `/`, `.` too).
 *  - `pattern`: `shape` between the rule's bounds, a standalone token only; the content lint applies it.
 */
const rule = (name, description, shape, before, after) => ({
  name, description, shape, pattern: new RegExp(before + shape.source + after),
});

export const REDACTION_RULES = [
  // A bucket name is one lowercase token ending with an environment/purpose suffix.
  rule("S3 bucket name", "Possible S3 bucket name token (multi-segment, ends with environment/purpose suffix)",
    /[a-z0-9][a-z0-9-]{5,50}(?:bucket|prod|stage|static|assets|backup|logs)/, "\\b", "\\b(?!\\w)"),
  // An environment-prefixed bucket name has no purpose suffix: stage or prod, then two tokens.
  rule("S3 bucket name (environment-prefixed)", "Possible environment-prefixed S3 bucket name (stage|prod, then two tokens)",
    /(?:stage|prod)-[a-z0-9]+-[a-z0-9]+/, "(?<![\\w-])", "(?![\\w-])"),
  rule("CloudFront distribution ID", "CloudFront distribution ID (E + 13-14 uppercase alphanumeric)",
    /E[A-Z0-9]{13,14}/, "\\b", "\\b"),
  rule("Route53 hosted zone ID", "Route53 hosted zone ID (Z + 13-30 uppercase alphanumeric)",
    /Z[A-Z0-9]{13,30}/, "\\b", "\\b"),
  // Not preceded by + - . / (phone, version), not followed by . / (version, IP).
  rule("AWS account ID", "Isolated 12-digit number (possible AWS account ID)",
    /\d{12}/, "(?<![+\\-./\\d])\\b", "\\b(?![./\\d])"),
];
