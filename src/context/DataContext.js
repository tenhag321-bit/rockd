/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from 'react';

export const DataContext = createContext(null);

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within AppContext');
  return context;
}