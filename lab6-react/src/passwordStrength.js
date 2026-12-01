export function calculatePasswordStrength(password) {
  if (password.length < 8) return 'too_short';
  const characterClasses = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/]
    .filter(pattern => pattern.test(password)).length;
  if (password.length >= 12 && characterClasses >= 3) return 'strong';
  return characterClasses >= 2 ? 'medium' : 'weak';
}
