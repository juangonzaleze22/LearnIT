import { createContext, useContext } from 'react';

export const MobileHeaderActionsContext = createContext<HTMLDivElement | null>(null);
export const MobileHeaderBackContext = createContext<HTMLDivElement | null>(null);

export function useMobileHeaderActions() {
  return useContext(MobileHeaderActionsContext);
}

export function useMobileHeaderBack() {
  return useContext(MobileHeaderBackContext);
}
