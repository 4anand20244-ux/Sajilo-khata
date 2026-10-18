/**
 * Shape of the envelope the API wraps every response in.
 *
 * `ResponseInterceptor` on the server returns
 * `{ success, message, data, meta }`, so `res.data` in axios is that whole
 * envelope: rows live at `res.data.data` and paging info at `res.data.meta`.
 */
export type PageMeta = {
  total: number
  page: number
  limit: number
  totalPages: number
}

export type ApiEnvelope<T> = {
  success: boolean
  message: string
  data: T
  meta?: PageMeta
}
