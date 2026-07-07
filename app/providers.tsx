"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { Provider } from "react-redux";
import { markAuthHydrated, restoreAuth } from "@/store/authSlice";
import { restoreTasks } from "@/store/tasksSlice";
import { loadPersistedState, savePersistedState } from "@/lib/persistence";
import { applyTheme, getPreferredTheme, getStoredTheme, notifyThemeChange } from "@/lib/theme";
import { makeStore, type AppStore } from "@/store/store";

export function Providers({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());

  useLayoutEffect(() => {
    applyTheme(getStoredTheme() ?? getPreferredTheme());
    notifyThemeChange();
  }, []);

  useEffect(() => {
    const persistedState = loadPersistedState();

    if (persistedState?.auth) {
      store.dispatch(restoreAuth(persistedState.auth));
    } else {
      store.dispatch(markAuthHydrated());
    }

    if (persistedState?.tasks) {
      store.dispatch(restoreTasks(persistedState.tasks));
    }

    return store.subscribe(() => savePersistedState(store.getState()));
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
