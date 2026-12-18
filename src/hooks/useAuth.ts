import { useState, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import userService from '../services/userService';
import logService from '../services/logService';
import { User } from '../models';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  gender: 'M' | 'F' | 'NI';
  profileType: 'estudante' | 'professor' | 'pesquisador' | 'autodidata' | 'outro';
  interests: string[];
}

interface UseAuthReturn {
  login: (credentials: LoginCredentials) => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  logout: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export const useAuth = (): UseAuthReturn => {
  const { currentUser, setCurrentUser } = useAppContext();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (credentials: LoginCredentials): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const user = await userService.findByEmail(credentials.email);

      if (!user) {
        setError('Email não encontrado');
        setIsLoading(false);
        return false;
      }

      if (user.passwordHash !== credentials.password) {
        setError('Senha incorreta');
        setIsLoading(false);
        return false;
      }

      setCurrentUser(user);

      await logService.create({
        eventType: 'USER_LOGIN',
        description: `Usuário(a) ${user.firstName} ${user.lastName} fez login`,
        userId: user.id,
      });

      setIsLoading(false);
      return true;
    } catch (err) {
      setError('Erro ao realizar login. Tente novamente.');
      console.error('Login error:', err);

      if (credentials.email) {
        const user = await userService.findByEmail(credentials.email);
        if (user) {
          await logService.create({
            eventType: 'ERROR',
            description: `Erro no login: ${err instanceof Error ? err.message : 'Erro desconhecido'}`,
            details: JSON.stringify({ error: String(err) }),
            userId: user.id,
          });
        }
      }

      setIsLoading(false);
      return false;
    }
  }, [setCurrentUser]);

  const register = useCallback(async (data: RegisterData): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const existingUser = await userService.findByEmail(data.email);
      if (existingUser) {
        setError('Este email já está cadastrado');
        setIsLoading(false);
        return false;
      }

      const newUser = await userService.create({
        email: data.email,
        passwordHash: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        gender: data.gender,
        profileType: data.profileType,
        interests: JSON.stringify(data.interests),
      });

      setCurrentUser(newUser);

      await logService.create({
        eventType: 'USER_LOGIN',
        description: `Novo usuário(a) ${newUser.firstName} ${newUser.lastName} cadastrado e logado`,
        userId: newUser.id,
      });

      setIsLoading(false);
      return true;
    } catch (err) {
      setError('Erro ao criar conta. Tente novamente.');
      console.error('Register error:', err);
      setIsLoading(false);
      return false;
    }
  }, [setCurrentUser]);

  const logout = useCallback(async (): Promise<void> => {
    try {
      if (currentUser) {
        await logService.create({
          eventType: 'USER_LOGIN',
          description: `Usuário(a) ${currentUser.firstName} ${currentUser.lastName} fez logout`,
          userId: currentUser.id,
        });
      }
      setCurrentUser(null);
    } catch (err) {
      console.error('Logout error:', err);
      setCurrentUser(null);
    }
  }, [currentUser, setCurrentUser]);

  return {
    login,
    register,
    logout,
    isLoading,
    error,
  };
};

export default useAuth;
