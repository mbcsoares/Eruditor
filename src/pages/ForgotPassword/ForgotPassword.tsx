import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonPage,
  IonContent,
  IonIcon,
} from '@ionic/react';
import {
  arrowBackOutline,
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  keyOutline,
  checkmarkCircleOutline,
  alertCircleOutline,
} from 'ionicons/icons';
import userService from '../../services/userService';
import { EruditorLogo } from '../../components/EruditorLogo';
import './ForgotPassword.css';

const ForgotPassword: React.FC = () => {
  const history = useHistory();

  const [step, setStep] = useState<'email' | 'code' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Informe seu email');
      return;
    }

    setIsLoading(true);
    try {
      const user = await userService.findByEmail(email.trim());
      if (!user) {
        setError('Email não encontrado');
        setIsLoading(false);
        return;
      }
      setUserId(user.id);
      setStep('code');
    } catch {
      setError('Erro ao verificar email');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!code.trim() || code.trim().length < 6) {
      setError('Digite o código de 6 dígitos');
      return;
    }

    setStep('reset');
  };

  const validateReset = (): boolean => {
    const errors: Record<string, string> = {};
    if (!newPassword) errors.newPassword = 'Nova senha é obrigatória';
    else if (newPassword.length < 6) errors.newPassword = 'Mínimo 6 caracteres';
    if (!confirmPassword) errors.confirmPassword = 'Confirme a senha';
    else if (newPassword !== confirmPassword) errors.confirmPassword = 'Senhas não conferem';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateReset() || !userId) return;

    setIsLoading(true);
    try {
      await userService.update(userId, { passwordHash: newPassword });
      setStep('done');
    } catch {
      setError('Erro ao redefinir senha');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <IonPage>
      <IonContent fullscreen>
        <div className="forgot-container">
            <header className="forgot-header">
            <button className="forgot-back-btn" onClick={() => step === 'email' ? history.goBack() : setStep('email')}>
              <IonIcon icon={arrowBackOutline} />
            </button>
            <EruditorLogo variant="default" size={64} />
            <h1 className="forgot-title">Recuperar Senha</h1>
          </header>

          {step === 'email' && (
            <form className="forgot-form" onSubmit={handleSendCode} noValidate>
              <p className="forgot-description">
                Informe seu email cadastrado para receber um código de verificação.
              </p>

              {error && (
                <div className="forgot-error">
                  <IonIcon icon={alertCircleOutline} className="forgot-error-icon" />
                  <p className="forgot-error-text">{error}</p>
                </div>
              )}

              <div className="forgot-form-group">
                <label className="forgot-label">Email</label>
                <div className="forgot-input-icon">
                  <input
                    type="email"
                    className="forgot-input"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(''); }}
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    disabled={isLoading}
                  />
                  <IonIcon icon={mailOutline} />
                </div>
              </div>

              <button
                type="submit"
                className="forgot-button"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="forgot-spinner" />
                    Verificando...
                  </>
                ) : (
                  'Enviar Código'
                )}
              </button>
            </form>
          )}

          {step === 'code' && (
            <form className="forgot-form" onSubmit={handleVerifyCode} noValidate>
              <div className="forgot-code-sent">
                <IonIcon icon={checkmarkCircleOutline} className="forgot-code-sent-icon" />
                <p className="forgot-code-sent-text">
                  Código enviado para <strong>{email}</strong>
                </p>
              </div>

              <p className="forgot-description">
                Digite o código de 6 dígitos enviado. (Modo teste: qualquer código de 6 dígitos funciona.)
              </p>

              {error && (
                <div className="forgot-error">
                  <IonIcon icon={alertCircleOutline} className="forgot-error-icon" />
                  <p className="forgot-error-text">{error}</p>
                </div>
              )}

              <div className="forgot-form-group">
                <label className="forgot-label">Código</label>
                <div className="forgot-input-icon">
                  <input
                    type="text"
                    className="forgot-input"
                    placeholder="000000"
                    value={code}
                    onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    disabled={isLoading}
                    maxLength={6}
                  />
                  <IonIcon icon={keyOutline} />
                </div>
              </div>

              <button
                type="submit"
                className="forgot-button"
                disabled={isLoading}
              >
                Verificar
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form className="forgot-form" onSubmit={handleReset} noValidate>
              <p className="forgot-description">
                Escolha uma nova senha para sua conta.
              </p>

              {error && (
                <div className="forgot-error">
                  <IonIcon icon={alertCircleOutline} className="forgot-error-icon" />
                  <p className="forgot-error-text">{error}</p>
                </div>
              )}

              <div className="forgot-form-group">
                <label className="forgot-label">Nova Senha</label>
                <div className="forgot-input-icon">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    className={`forgot-input ${fieldErrors.newPassword ? 'forgot-input-error' : ''}`}
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, newPassword: '' })); }}
                    autoComplete="new-password"
                    disabled={isLoading}
                  />
                  <IonIcon
                    icon={showNewPassword ? eyeOffOutline : eyeOutline}
                    onClick={() => !isLoading && setShowNewPassword(!showNewPassword)}
                    style={{ cursor: isLoading ? 'default' : 'pointer', pointerEvents: 'auto' }}
                  />
                </div>
                {fieldErrors.newPassword && <p className="forgot-error-field">{fieldErrors.newPassword}</p>}
              </div>

              <div className="forgot-form-group">
                <label className="forgot-label">Confirmar Senha</label>
                <div className="forgot-input-icon">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    className={`forgot-input ${fieldErrors.confirmPassword ? 'forgot-input-error' : ''}`}
                    placeholder="Repita a senha"
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, confirmPassword: '' })); }}
                    autoComplete="new-password"
                    disabled={isLoading}
                  />
                  <IonIcon
                    icon={showConfirmPassword ? eyeOffOutline : eyeOutline}
                    onClick={() => !isLoading && setShowConfirmPassword(!showConfirmPassword)}
                    style={{ cursor: isLoading ? 'default' : 'pointer', pointerEvents: 'auto' }}
                  />
                </div>
                {fieldErrors.confirmPassword && <p className="forgot-error-field">{fieldErrors.confirmPassword}</p>}
              </div>

              <button
                type="submit"
                className="forgot-button"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="forgot-spinner" />
                    Redefinindo...
                  </>
                ) : (
                  'Redefinir Senha'
                )}
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="forgot-done">
              <div className="forgot-done-icon">
                <IonIcon icon={checkmarkCircleOutline} />
              </div>
              <h2 className="forgot-done-title">Senha Redefinida!</h2>
              <p className="forgot-done-text">
                Sua senha foi alterada com sucesso.
              </p>
              <button
                className="forgot-button"
                onClick={() => history.push('/login')}
              >
                Voltar ao Login
              </button>
            </div>
          )}

          <div className="forgot-footer">
            <button
              className="forgot-footer-link"
              onClick={() => history.push('/login')}
            >
              Voltar ao Login
            </button>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ForgotPassword;
