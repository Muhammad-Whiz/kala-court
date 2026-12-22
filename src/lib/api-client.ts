// Client-side helpers for calling Kala Court APIs.

export class ApiError extends Error {
  code: string
  status: number
  constructor(message: string, code: string, status: number) {
    super(message)
    this.code = code
    this.status = status
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    credentials: 'same-origin',
  })

  const payload = (await response.json().catch(() => null)) as
    | { data?: T; error?: { code: string; message: string } }
    | null

  if (!response.ok || payload?.error) {
    const err = payload?.error
    throw new ApiError(
      err?.message ?? 'Request failed',
      err?.code ?? 'UNKNOWN',
      response.status
    )
  }

  return payload?.data as T
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>('GET', path)
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return request<T>('POST', path, body ?? {})
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return request<T>('PATCH', path, body ?? {})
}

export function apiDelete<T>(path: string): Promise<T> {
  return request<T>('DELETE', path)
}

// Multipart upload helper for documents and evidence.
export async function apiUpload<T>(
  path: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', path)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () => {
      let payload: { data?: T; error?: { code: string; message: string } } = null
      try {
        payload = JSON.parse(xhr.responseText)
      } catch {
        /* ignore parse failure */
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload?.data) {
        resolve(payload.data)
      } else {
        const err = payload?.error
        reject(
          new ApiError(
            err?.message ?? 'Upload failed',
            err?.code ?? 'UNKNOWN',
            xhr.status
          )
        )
      }
    }
    xhr.onerror = () => reject(new ApiError('Network error during upload', 'NETWORK', 0))
    xhr.send(formData)
  })
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return 'Not set'
  const date = typeof value === 'string' ? new Date(value) : value
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return 'Not set'
  const date = typeof value === 'string' ? new Date(value) : value
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatMoney(
  amount: number,
  currency = 'PKR',
  locale = 'en-PK'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
