export function getAllowedFrontendOrigins() {
  const configuredOrigins = process.env.FRONTEND_ALLOWED_ORIGINS
    ?.split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

  const origins = configuredOrigins?.length
    ? configuredOrigins
    : [process.env.FRONTEND_ORIGIN || 'http://localhost:5173'];

  return [...new Set(origins.map(origin => new URL(origin).origin))];
}
