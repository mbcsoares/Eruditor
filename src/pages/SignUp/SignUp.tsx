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
  personOutline,
  peopleOutline,
  alertCircleOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import useAuth from '../../hooks/useAuth';
import { EruditorLogo } from '../../components/EruditorLogo';
import './SignUp.css';

const GENDER_OPTIONS = [
  { value: 'NI' as const, label: 'Não informado' },
  { value: 'M' as const, label: 'Masculino' },
  { value: 'F' as const, label: 'Feminino' },
];

const PROFILE_OPTIONS = [
  { value: 'estudante' as const, label: 'Estudante' },
  { value: 'professor' as const, label: 'Professor' },
  { value: 'pesquisador' as const, label: 'Pesquisador' },
  { value: 'autodidata' as const, label: 'Autodidata' },
  { value: 'outro' as const, label: 'Outro' },
];

const SignUp: React.FC = () => {
  const history = useHistory();
  const { isReady } = useAppContext();
  const { register, isLoading: authLoading, error } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [gender, setGender] = useState<'M' | 'F' | 'NI'>('NI');
  const [profileType, setProfileType] = useState<'estudante' | 'professor' | 'pesquisador' | 'autodidata' | 'outro'>('estudante');
  const [interests, setInterests] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!firstName.trim()) errors.firstName = 'Nome é obrigatório';
    if (!lastName.trim()) errors.lastName = 'Sobrenome é obrigatório';
    if (!email.trim()) errors.email = 'Email é obrigatório';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Email inválido';
    if (!password) errors.password = 'Senha é obrigatória';
    else if (password.length < 6) errors.password = 'Mínimo 6 caracteres';
    if (!confirmPassword) errors.confirmPassword = 'Confirme a senha';
    else if (password !== confirmPassword) errors.confirmPassword = 'Senhas não conferem';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const interestsList = interests
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const success = await register({
      email: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      profileType,
      interests: interestsList,
    });

    if (success) {
      history.replace('/tabs/home');
    }
  };

  return (
    <IonPage>
      <IonContent fullscreen>
        <div className="signup-container">
            <header className="signup-header">
            <button className="signup-back-btn" onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} />
            </button>
            <EruditorLogo variant="default" size={64} />
            <h1 className="signup-title">Criar Conta</h1>
            <p className="signup-subtitle">Preencha seus dados para começar</p>
          </header>

          <form className="signup-form" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="signup-error">
                <IonIcon icon={alertCircleOutline} className="signup-error-icon" />
                <p className="signup-error-text">{error}</p>
              </div>
            )}

            <div className="signup-row">
              <div className="signup-form-group signup-form-group-half">
                <label className="signup-label">Nome *</label>
                <div className="signup-input-icon">
                  <input
                    type="text"
                    className={`signup-input ${fieldErrors.firstName ? 'signup-input-error' : ''}`}
                    placeholder="Seu nome"
                    value={firstName}
                    onChange={(e) => { setFirstName(e.target.value); setFieldErrors((prev) => ({ ...prev, firstName: '' })); }}
                    disabled={authLoading}
                  />
                  <IonIcon icon={personOutline} />
                </div>
                {fieldErrors.firstName && <p className="signup-error-field">{fieldErrors.firstName}</p>}
              </div>

              <div className="signup-form-group signup-form-group-half">
                <label className="signup-label">Sobrenome *</label>
                <div className="signup-input-icon">
                  <input
                    type="text"
                    className={`signup-input ${fieldErrors.lastName ? 'signup-input-error' : ''}`}
                    placeholder="Seu sobrenome"
                    value={lastName}
                    onChange={(e) => { setLastName(e.target.value); setFieldErrors((prev) => ({ ...prev, lastName: '' })); }}
                    disabled={authLoading}
                  />
                  <IonIcon icon={peopleOutline} />
                </div>
                {fieldErrors.lastName && <p className="signup-error-field">{fieldErrors.lastName}</p>}
              </div>
            </div>

            <div className="signup-form-group">
              <label className="signup-label">Email *</label>
              <div className="signup-input-icon">
                <input
                  type="email"
                  className={`signup-input ${fieldErrors.email ? 'signup-input-error' : ''}`}
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setFieldErrors((prev) => ({ ...prev, email: '' })); }}
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  disabled={authLoading}
                />
                <IonIcon icon={mailOutline} />
              </div>
              {fieldErrors.email && <p className="signup-error-field">{fieldErrors.email}</p>}
            </div>

            <div className="signup-form-group">
              <label className="signup-label">Senha *</label>
              <div className="signup-input-icon">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={`signup-input ${fieldErrors.password ? 'signup-input-error' : ''}`}
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, password: '' })); }}
                  autoComplete="new-password"
                  disabled={authLoading}
                />
                <IonIcon
                  icon={showPassword ? eyeOffOutline : eyeOutline}
                  onClick={() => !authLoading && setShowPassword(!showPassword)}
                  style={{ cursor: authLoading ? 'default' : 'pointer', pointerEvents: 'auto' }}
                />
              </div>
              {fieldErrors.password && <p className="signup-error-field">{fieldErrors.password}</p>}
            </div>

            <div className="signup-form-group">
              <label className="signup-label">Confirmar Senha *</label>
              <div className="signup-input-icon">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className={`signup-input ${fieldErrors.confirmPassword ? 'signup-input-error' : ''}`}
                  placeholder="Repita a senha"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, confirmPassword: '' })); }}
                  autoComplete="new-password"
                  disabled={authLoading}
                />
                <IonIcon
                  icon={showConfirmPassword ? eyeOffOutline : eyeOutline}
                  onClick={() => !authLoading && setShowConfirmPassword(!showConfirmPassword)}
                  style={{ cursor: authLoading ? 'default' : 'pointer', pointerEvents: 'auto' }}
                />
              </div>
              {fieldErrors.confirmPassword && <p className="signup-error-field">{fieldErrors.confirmPassword}</p>}
            </div>

            <div className="signup-row">
              <div className="signup-form-group signup-form-group-half">
                <label className="signup-label">Gênero</label>
                <select
                  className="signup-select"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'M' | 'F' | 'NI')}
                  disabled={authLoading}
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="signup-form-group signup-form-group-half">
                <label className="signup-label">Perfil</label>
                <select
                  className="signup-select"
                  value={profileType}
                  onChange={(e) => setProfileType(e.target.value as typeof profileType)}
                  disabled={authLoading}
                >
                  {PROFILE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="signup-form-group">
              <label className="signup-label">Interesses</label>
              <div className="signup-input-icon">
                <input
                  type="text"
                  className="signup-input"
                  placeholder="Ex: Tecnologia, Filosofia, Arte"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  disabled={authLoading}
                />
              </div>
              <p className="signup-hint">Separe por vírgula</p>
            </div>

            <button
              type="submit"
              className="signup-button"
              disabled={authLoading}
            >
              {authLoading ? (
                <>
                  <span className="signup-spinner" />
                  Criando...
                </>
              ) : (
                'Criar Conta'
              )}
            </button>
          </form>

          <div className="signup-footer">
            <p className="signup-footer-text">
              Já tem conta?{' '}
              <button
                className="signup-footer-link"
                onClick={() => history.push('/login')}
              >
                Faça login
              </button>
            </p>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default SignUp;
