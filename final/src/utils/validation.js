/** Validation rules shared by forms and services. Each function returns an error message or null. */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  const value = String(email || '').trim();
  if (!value) return 'Email is required.';
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address, e.g. name@example.com.';
  return null;
}

/** Password rules required by the project: 8+ characters, a number and a special character. */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'number', label: 'At least one number', test: (p) => /\d/.test(p) },
  { id: 'special', label: 'At least one special character (!@#$…)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function checkPassword(password) {
  return PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(String(password || '')) }));
}

export function validatePassword(password) {
  const failed = checkPassword(password).find((rule) => !rule.passed);
  return failed ? `Password: ${failed.label.toLowerCase()}.` : null;
}

export function validatePasswordConfirmation(password, confirmation) {
  if (!confirmation) return 'Please confirm your password.';
  return password === confirmation ? null : 'Passwords do not match.';
}

/** Runs a map of { field: () => error } and returns only the fields with errors. */
export function collectErrors(checks) {
  return Object.fromEntries(
    Object.entries(checks)
      .map(([field, check]) => [field, check()])
      .filter(([, message]) => Boolean(message))
  );
}
