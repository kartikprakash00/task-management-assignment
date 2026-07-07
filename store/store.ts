import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { authReducer } from "@/store/authSlice";
import { tasksReducer } from "@/store/tasksSlice";

export const rootReducer = combineReducers({
  auth: authReducer,
  tasks: tasksReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
