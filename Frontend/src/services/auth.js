export async function authRequest(path, options = {}) {
  const response = await fetch(`/api/auth/${path}`, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : {},
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    const error = new Error(typeof data?.detail === 'string' ? data.detail : 'Unable to complete your request.')
    error.status = response.status
    throw error
  }
  return response.json()
}
