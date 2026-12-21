import React, { createContext, useContext } from 'react';

export type FeatureFlags = {
  enableGpt5: boolean;
  model: string;
};

const defaultFlags: FeatureFlags = {
  enableGpt5: (process.env.REACT_APP_ENABLE_GPT5 ?? '').toLowerCase() === 'true',
  model: process.env.REACT_APP_GPT_MODEL || 'gpt-5',
};

const FeatureFlagsContext = createContext<{ flags: FeatureFlags; loading: boolean }>({ flags: defaultFlags, loading: false });

/**
 * Hoy los flags salen solo de variables de entorno. Antes se pedían a `/api/config`, un endpoint
 * que el backend no tiene: cada carga disparaba un 404 que se tragaba en silencio.
 */
export const FeatureFlagsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <FeatureFlagsContext.Provider value={{ flags: defaultFlags, loading: false }}>
    {children}
  </FeatureFlagsContext.Provider>
);

export const useFeatureFlags = () => useContext(FeatureFlagsContext);
