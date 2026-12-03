export async function chatRequest(path = '', options = {}) {
  const response = await fetch(`/api/chats${path}`, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : {},
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    const error = new Error(typeof data?.detail === 'string' ? data.detail : 'Unable to load or save chat history.')
    error.status = response.status
    throw error
  }
  return response.json()
}
