import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonPage,
  IonContent,
  IonIcon,
} from '@ionic/react';
import {
  eyeOutline,
  eyeOffOutline,
  mailOutline,
  lockClosedOutline,
  alertCircleOutline,
  schoolOutline,
  flaskOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import useAuth from '../../hooks/useAuth';
import { EruditorLogo } from '../../components/EruditorLogo';
import './Login.css';

const Login: React.FC = () => {
  const history = useHistory();
  const { currentUser, isReady, error: initError } = useAppContext();
  const { login, isLoading: authLoading, error } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (currentUser && isReady) {
      history.replace('/tabs/home');
    }
  }, [currentUser, isReady, history]);

  const validateForm = (): boolean => {
    let isValid = true;
    setEmailError('');
    setPasswordError('');

    if (!email.trim()) {
      setEmailError('Email é obrigatório');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Email inválido');
      isValid = false;
    }

    if (!password) {
      setPasswordError('Senha é obrigatória');
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError('Senha deve ter no mínimo 6 caracteres');
      isValid = false;
    }

    return isValid;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    const success = await login({ email: email.trim(), password });

    if (success) {
      history.replace('/tabs/home');
    }
  };

  const handleQuickLogin = async (testEmail: string) => {
    setEmail(testEmail);
    setPassword('senha123');

    const success = await login({ email: testEmail, password: 'senha123' });

    if (success) {
      history.replace('/tabs/home');
    }
  };

  if (!isReady && !initError) {
    return (
      <IonPage>
        <IonContent fullscreen>
          <div className="login-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
            <div className="login-spinner" style={{
              width: 40,
              height: 40,
              borderWidth: 3,
              borderColor: 'rgba(0, 168, 107, 0.2)',
              borderTopColor: 'var(--eruditor-accent-primary)'
            }} />
            <p style={{ color: 'var(--eruditor-text-secondary)', marginTop: 16 }}>
              Inicializando...
            </p>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  if (initError) {
    return (
      <IonPage>
        <IonContent fullscreen>
          <div className="login-container" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
            <IonIcon
              icon={alertCircleOutline}
              style={{ fontSize: 48, color: 'var(--eruditor-error)', marginBottom: 16 }}
            />
            <h2 style={{ color: 'var(--eruditor-text-primary)', margin: '0 0 8px' }}>
              Erro de Inicialização
            </h2>
            <p style={{ color: 'var(--eruditor-text-secondary)', fontSize: 14, margin: '0 0 16px', lineHeight: 1.5 }}>
              Não foi possível iniciar o banco de dados.
            </p>
            <div style={{
              background: 'var(--eruditor-bg-secondary)',
              borderRadius: 'var(--eruditor-border-radius-md)',
              padding: 12,
              maxWidth: 300,
              margin: '0 auto',
            }}>
              <p style={{ color: 'var(--eruditor-error)', fontSize: 12, margin: 0, wordBreak: 'break-all' }}>
                {initError}
              </p>
            </div>
            <button
              className="login-button-secondary"
              style={{ marginTop: 16, maxWidth: 200 }}
              onClick={() => window.location.reload()}
            >
              Tentar novamente
            </button>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonContent fullscreen>
        <div className="login-container">
          <header className="login-header">
            <EruditorLogo variant="default" size={64} />
            <h1 className="login-title">Eruditor</h1>
            <p className="login-subtitle">Tecendo seu conhecimento</p>
          </header>

          <form className="login-form" onSubmit={handleLogin} noValidate>
            {error && (
              <div className="login-error">
                <IonIcon icon={alertCircleOutline} className="login-error-icon" />
                <p className="login-error-text">{error}</p>
              </div>
            )}

            <div className="login-form-group">
              <label className="login-label" htmlFor="login-email">Email</label>
              <div className="login-input-icon">
                <input
                  id="login-email"
                  type="email"
                  className={`login-input ${emailError ? 'login-input-error' : ''}`}
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError('');
                  }}
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  disabled={authLoading}
                />
                <IonIcon icon={mailOutline} />
              </div>
              {emailError && (
                <p className="login-error-text" style={{ marginTop: 4, fontSize: 12 }}>
                  {emailError}
                </p>
              )}
            </div>

            <div className="login-form-group">
              <label className="login-label" htmlFor="login-password">Senha</label>
              <div className="login-input-icon">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`login-input ${passwordError ? 'login-input-error' : ''}`}
                  placeholder="Sua senha"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                  }}
                  autoComplete="current-password"
                  disabled={authLoading}
                />
                <IonIcon
                  icon={showPassword ? eyeOffOutline : eyeOutline}
                  onClick={() => !authLoading && setShowPassword(!showPassword)}
                  style={{
                    cursor: authLoading ? 'default' : 'pointer',
                    pointerEvents: 'auto',
                    opacity: authLoading ? 0.5 : 1,
                  }}
                />
              </div>
              {passwordError && (
                <p className="login-error-text" style={{ marginTop: 4, fontSize: 12 }}>
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={authLoading}
            >
              {authLoading ? (
                <>
                  <span className="login-spinner" />
                  Entrando...
                </>
              ) : (
                'Entrar'
              )}
            </button>

            <button
              type="button"
              className="login-button-secondary"
              disabled={authLoading}
              onClick={() => history.push('/signup')}
            >
              Criar Conta
            </button>

            <button
              type="button"
              className="login-forgot-link"
              disabled={authLoading}
              onClick={() => history.push('/forgot-password')}
            >
              Esqueceu sua senha?
            </button>

            <div className="login-divider">
              <div className="login-divider-line" />
              <span className="login-divider-text">Acesso rápido</span>
              <div className="login-divider-line" />
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="login-button-quick"
                onClick={() => handleQuickLogin('maria@eruditor.com')}
                disabled={authLoading}
              >
                <IonIcon icon={schoolOutline} style={{ fontSize: 18, marginRight: 6 }} />
                <span>Maria (Estudante)</span>
              </button>
              <button
                className="login-button-quick"
                onClick={() => handleQuickLogin('joao@eruditor.com')}
                disabled={authLoading}
              >
                <IonIcon icon={flaskOutline} style={{ fontSize: 18, marginRight: 6 }} />
                <span>João (Pesquisador)</span>
              </button>
            </div>
          </form>

          <footer className="login-footer">
            <p className="login-version">
              Eruditor v1.0.0 · MVP
            </p>
          </footer>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;
