/**
 * Shared helpers for the state of one request (list, details, dashboard).
 *
 * status:
 *   'idle'       nothing loaded yet
 *   'loading'    first load for this key, nothing to show yet
 *   'refreshing' same key is being reloaded, the old data stays on screen
 *   'succeeded'  data is ready
 *   'failed'     see `error`
 *
 * key       which data was requested (filters, product id...)
 * requestId id of the newest request; responses of older requests are ignored
 */
export function createRequestState() {
  return { status: 'idle', key: null, requestId: null, error: null, cacheMeta: null };
}

export function requestPending(request, key, requestId) {
  const hasData = request.status === 'succeeded' || request.status === 'refreshing';
  request.status = hasData && request.key === key ? 'refreshing' : 'loading';
  request.key = key;
  request.requestId = requestId;
  request.error = null;
}

export function requestSucceeded(request, cacheMeta) {
  request.status = 'succeeded';
  request.error = null;
  request.cacheMeta = cacheMeta ?? null;
}

export function requestFailed(request, action) {
  // Aborted = the user left the page or changed the filters. It is not an error.
  if (action.meta.aborted) {
    request.status = request.status === 'refreshing' ? 'succeeded' : 'idle';
    return;
  }
  request.status = 'failed';
  request.error = action.payload ?? { message: action.error.message, code: 'ERROR' };
}

/** True when the response belongs to an older request and must be ignored. */
export function isStaleResponse(request, action) {
  return request.requestId !== action.meta.requestId;
}

/** Reads a request from a component's point of view: is this the data I asked for? */
export function readRequest(request, key) {
  const isCurrent = request.key === key;
  return {
    isCurrent,
    loading: !isCurrent || request.status === 'idle' || request.status === 'loading',
    refreshing: isCurrent && request.status === 'refreshing',
    error: isCurrent ? request.error : null,
    cacheMeta: isCurrent ? request.cacheMeta : null,
  };
}
