import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { seedDatabase } from '../database/seedService';
import { User } from '../models';

interface AppContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  isReady: boolean;
  error: string | null;
}

const AppContext = createContext<AppContextType>({
  currentUser: null,
  setCurrentUser: () => {},
  isReady: false,
  error: null,
});

export const useAppContext = () => useContext(AppContext);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        console.log('🚀 Inicializando Eruditor...');
        await seedDatabase();
        console.log('✅ Aplicação pronta');
        setIsReady(true);
      } catch (err) {
        console.error('❌ Erro:', err);
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
        setIsReady(false);
      }
    };
    init();
  }, []);

  return (
    <AppContext.Provider value={{ currentUser, setCurrentUser, isReady, error }}>
      {children}
    </AppContext.Provider>
  );
};
