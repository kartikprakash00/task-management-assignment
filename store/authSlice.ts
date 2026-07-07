import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { ApiError, LoginRequest, LoginResponse, SignupRequest, User } from "@/lib/types";

export type AuthState = {
  user: User | null;
  token: string | null;
  status: "idle" | "loading" | "authenticated" | "error";
  error: string | null;
  hasHydrated: boolean;
};

const initialState: AuthState = {
  user: null,
  token: null,
  status: "idle",
  error: null,
  hasHydrated: false,
};

async function parseApiError(response: Response) {
  const body = (await response.json().catch(() => null)) as ApiError | null;
  return body?.error ?? "Something went wrong.";
}

export const loginUser = createAsyncThunk<
  LoginResponse,
  LoginRequest,
  { rejectValue: string }
>("auth/loginUser", async (credentials, { rejectWithValue }) => {
  const response = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    return rejectWithValue(await parseApiError(response));
  }

  return (await response.json()) as LoginResponse;
});

export const signupUser = createAsyncThunk<
  LoginResponse,
  SignupRequest,
  { rejectValue: string }
>("auth/signupUser", async (credentials, { rejectWithValue }) => {
  const response = await fetch("/api/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    return rejectWithValue(await parseApiError(response));
  }

  return (await response.json()) as LoginResponse;
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout: () => ({ ...initialState, hasHydrated: true }),
    markAuthHydrated: (state) => {
      state.hasHydrated = true;
    },
    restoreAuth: (_state, action: { payload: AuthState }) => ({
      ...action.payload,
      hasHydrated: true,
    }),
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.status = "authenticated";
        state.error = null;
        state.hasHydrated = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.user = null;
        state.token = null;
        state.status = "error";
        state.error = action.payload ?? "Unable to sign in.";
        state.hasHydrated = true;
      })
      .addCase(signupUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.status = "authenticated";
        state.error = null;
        state.hasHydrated = true;
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.user = null;
        state.token = null;
        state.status = "error";
        state.error = action.payload ?? "Unable to create account.";
        state.hasHydrated = true;
      });
  },
});

export const { logout, markAuthHydrated, restoreAuth } = authSlice.actions;
export const authReducer = authSlice.reducer;
