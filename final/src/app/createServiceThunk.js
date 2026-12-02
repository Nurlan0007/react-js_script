import { createAsyncThunk } from '@reduxjs/toolkit';

/**
 * createAsyncThunk wrapper used by every slice.
 * - passes the signed-in user's uid (from the session slice) to the service call
 * - converts errors to plain { message, code, fields } objects (Redux state must be serializable)
 */
export function createServiceThunk(type, callService) {
  return createAsyncThunk(type, async (arg, { getState, signal, rejectWithValue }) => {
    try {
      return await callService(arg, { uid: getState().session.uid, signal, getState });
    } catch (err) {
      return rejectWithValue({
        message: err.message || 'Something went wrong. Please try again.',
        code: err.code || 'ERROR',
        fields: err.fields ?? null,
      });
    }
  });
}

/** Error of a rejected thunk as a plain object. */
export const toErrorPayload = (action) =>
  action.payload ?? { message: action.error?.message || 'Unexpected error.', code: 'ERROR', fields: null };
