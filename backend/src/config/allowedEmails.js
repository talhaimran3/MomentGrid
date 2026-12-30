// Google accounts permitted to access this private workspace.
// These addresses are public while the repository is public.
const allowedEmails = new Set([
  'talhatlh3@gmail.com',
  'talhaimran.cce@gmail.com',
  'anistlh@gmail.com',
  'mirzatlh@gmail.com',
  'baigtlh3@gmail.com'
]);

export function listAllowedEmails() {\n  return [...allowedEmails];\n}\n\nexport function isAllowedEmail(email) {
  if (typeof email !== 'string') return false;
  return allowedEmails.has(email.trim().toLowerCase());
}
