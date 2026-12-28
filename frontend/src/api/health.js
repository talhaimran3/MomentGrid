const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

export async function checkHealth() {
  const response = await fetch(`${baseUrl}/api/health`);
  if (!response.ok) {
    throw new Error('Backend health request failed');
  }
  return response.json();
}
