import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonChip,
  IonAlert,
  IonToast,
  IonAvatar,
  IonNote,
} from '@ionic/react';
import {
  arrowBackOutline,
  createOutline,
  checkmarkOutline,
  closeOutline,
  logOutOutline,
  personOutline,
  mailOutline,
  bookOutline,
  schoolOutline,
  flaskOutline,
  ribbonOutline,
  bulbOutline,
  ellipseOutline,
  trashOutline,
  moonOutline,
  sunnyOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import { useThemeContext } from '../../contexts/ThemeContext';
import useAuth from '../../hooks/useAuth';
import userService from '../../services/userService';
import logService from '../../services/logService';
import notificationService from '../../services/notificationService';
import cardService from '../../services/cardService';
import areaService from '../../services/areaService';
import { User } from '../../models';
import './Profile.css';

const PROFILE_OPTIONS = [
  { value: 'estudante', label: 'Estudante', icon: schoolOutline },
  { value: 'professor', label: 'Professor', icon: bookOutline },
  { value: 'pesquisador', label: 'Pesquisador', icon: flaskOutline },
  { value: 'autodidata', label: 'Autodidata', icon: bulbOutline },
  { value: 'outro', label: 'Outro', icon: ellipseOutline },
];

const GENDER_OPTIONS = [
  { value: 'M', label: 'Masculino' },
  { value: 'F', label: 'Feminino' },
  { value: 'NI', label: 'Não informado' },
];

const Profile: React.FC = () => {
  const history = useHistory();
  const { currentUser, setCurrentUser } = useAppContext();
  const { logout } = useAuth();
  const { theme, isDark, toggleTheme } = useThemeContext();

  const [isEditing, setIsEditing] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | 'NI'>('NI');
  const [profileType, setProfileType] = useState<'estudante' | 'professor' | 'pesquisador' | 'autodidata' | 'outro'>('estudante');
  const [interestsText, setInterestsText] = useState('');
  const [interestsList, setInterestsList] = useState<string[]>([]);

  const [stats, setStats] = useState({ cards: 0, areas: 0, connections: 0, notifications: 0 });

  const [showSaveAlert, setShowSaveAlert] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState('success');

  React.useEffect(() => {
    if (currentUser) {
      loadUserData();
    }
  }, [currentUser]);

  const loadUserData = async (user?: User) => {
    const userData = user || currentUser;
    if (!userData) return;

    setFirstName(userData.firstName);
    setLastName(userData.lastName);
    setGender(userData.gender);
    setProfileType(userData.profileType);

    try {
      const interests = JSON.parse(userData.interests || '[]');
      setInterestsList(interests);
      setInterestsText(interests.join(', '));
    } catch {
      setInterestsList([]);
      setInterestsText('');
    }

    try {
      const userCards = await cardService.findByUser(userData.id);
      const userAreas = await areaService.findByUser(userData.id);
      const notifications = await notificationService.findByUser(userData.id);

      const connectionSet = new Set<string>();
      for (const card of userCards) {
        const allConnections = await import('../../services/connectionService').then(m =>
          m.default.getConnectionsForCard(card.id)
        );
        allConnections.forEach(c => connectionSet.add(c.id));
      }

      setStats({
        cards: userCards.length,
        areas: userAreas.length,
        connections: connectionSet.size,
        notifications: notifications.length,
      });
    } catch {
    }
  };

  const handleEnterEditMode = () => {
    loadUserData();
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    loadUserData();
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!currentUser) return;

    if (!firstName.trim()) {
      setToastMessage('O nome é obrigatório');
      setToastColor('danger');
      setShowToast(true);
      return;
    }
    if (!lastName.trim()) {
      setToastMessage('O sobrenome é obrigatório');
      setToastColor('danger');
      setShowToast(true);
      return;
    }

    try {
      const updatedInterests = interestsText
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      await userService.update(currentUser.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender,
        profileType,
        interests: JSON.stringify(updatedInterests),
      });

      const updatedUser = await userService.findById(currentUser.id);
      if (updatedUser) {
        setCurrentUser(updatedUser);
        await loadUserData(updatedUser);
      }

      await logService.create({
        eventType: 'USER_LOGIN',
        description: `Perfil de ${firstName.trim()} ${lastName.trim()} atualizado`,
        userId: currentUser.id,
      });

      setToastMessage('Perfil atualizado com sucesso!');
      setToastColor('success');
      setShowToast(true);
      setIsEditing(false);
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      setToastMessage('Erro ao salvar perfil');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleDeleteAccount = async () => {
    if (!currentUser) return;

    try {
      await userService.delete(currentUser.id);
      await logService.create({
        eventType: 'USER_LOGIN',
        description: `Conta de ${currentUser.email} excluída`,
        userId: currentUser.id,
      });
      setShowDeleteAlert(false);
      await logout();
      history.push('/login');
    } catch (error) {
      console.error('Erro ao excluir conta:', error);
      setToastMessage('Erro ao excluir conta');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleLogout = async () => {
    setShowLogoutAlert(false);
    await logout();
    history.push('/login');
  };

  const getProfileIcon = () => {
    const option = PROFILE_OPTIONS.find(o => o.value === profileType);
    return option ? option.icon : personOutline;
  };

  const getProfileLabel = () => {
    const option = PROFILE_OPTIONS.find(o => o.value === profileType);
    return option ? option.label : 'Não definido';
  };

  const getGenderLabel = () => {
    const option = GENDER_OPTIONS.find(o => o.value === gender);
    return option ? option.label : 'Não informado';
  };

  const getInitials = (): string => {
    const first = (firstName || currentUser?.firstName || '')[0] || '';
    const last = (lastName || currentUser?.lastName || '')[0] || '';
    return (first + last).toUpperCase() || '?';
  };

  if (!currentUser) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => history.goBack()}>
                <IonIcon icon={arrowBackOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
            <IonTitle>Conta</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent fullscreen>
          <div className="profile-empty">
            <p>Usuário não encontrado. Faça login novamente.</p>
            <IonButton onClick={() => history.push('/login')}>Ir para Login</IonButton>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>Conta</IonTitle>
          <IonButtons slot="end">
            {isEditing ? (
              <>
                <IonButton onClick={handleCancelEdit}>
                  <IonIcon icon={closeOutline} slot="icon-only" />
                </IonButton>
                <IonButton onClick={handleSave} strong>
                  <IonIcon icon={checkmarkOutline} slot="icon-only" />
                </IonButton>
              </>
            ) : (
              <IonButton onClick={handleEnterEditMode}>
                <IonIcon icon={createOutline} slot="icon-only" />
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="profile-container">
          <div className="profile-header">
            <IonAvatar className="profile-avatar">
              <div className="profile-avatar-placeholder">
                {getInitials()}
              </div>
            </IonAvatar>
            <h2 className="profile-name">
              {isEditing ? (
                <span className="profile-name-edit">
                  {firstName} {lastName}
                </span>
              ) : (
                `${currentUser.firstName} ${currentUser.lastName}`
              )}
            </h2>
            <div className="profile-type-badge">
              <IonIcon icon={getProfileIcon()} />
              <span>{getProfileLabel()}</span>
            </div>
          </div>

          <div className="profile-stats">
            <div className="profile-stat-item">
              <span className="profile-stat-number">{stats.cards}</span>
              <span className="profile-stat-label">Cartões</span>
            </div>
            <div className="profile-stat-divider" />
            <div className="profile-stat-item">
              <span className="profile-stat-number">{stats.areas}</span>
              <span className="profile-stat-label">Áreas</span>
            </div>
            <div className="profile-stat-divider" />
            <div className="profile-stat-item">
              <span className="profile-stat-number">{stats.connections}</span>
              <span className="profile-stat-label">Conexões</span>
            </div>
          </div>

          <div className="profile-section">
            <h3 className="profile-section-title">Informações Pessoais</h3>

            <div className="profile-field">
              <label className="profile-label">Nome</label>
              {isEditing ? (
                <IonInput
                  value={firstName}
                  onIonInput={(e) => setFirstName(e.detail.value || '')}
                  placeholder="Seu nome"
                  className="profile-input"
                  maxlength={50}
                />
              ) : (
                <p className="profile-value">{currentUser.firstName}</p>
              )}
            </div>

            <div className="profile-field">
              <label className="profile-label">Sobrenome</label>
              {isEditing ? (
                <IonInput
                  value={lastName}
                  onIonInput={(e) => setLastName(e.detail.value || '')}
                  placeholder="Seu sobrenome"
                  className="profile-input"
                  maxlength={50}
                />
              ) : (
                <p className="profile-value">{currentUser.lastName}</p>
              )}
            </div>

            <div className="profile-field">
              <label className="profile-label">
                <IonIcon icon={mailOutline} />
                Email
              </label>
              <p className="profile-value profile-email">{currentUser.email}</p>
              <IonNote className="profile-hint">O email não pode ser alterado</IonNote>
            </div>

            <div className="profile-field">
              <label className="profile-label">Gênero</label>
              {isEditing ? (
                <IonSelect
                  value={gender}
                  onIonChange={(e) => setGender(e.detail.value)}
                  interface="action-sheet"
                  className="profile-select"
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <IonSelectOption key={opt.value} value={opt.value}>
                      {opt.label}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              ) : (
                <p className="profile-value">{getGenderLabel()}</p>
              )}
            </div>

            <div className="profile-field">
              <label className="profile-label">Perfil</label>
              {isEditing ? (
                <IonSelect
                  value={profileType}
                  onIonChange={(e) => setProfileType(e.detail.value as typeof profileType)}
                  interface="action-sheet"
                  className="profile-select"
                >
                  {PROFILE_OPTIONS.map((opt) => (
                    <IonSelectOption key={opt.value} value={opt.value}>
                      {opt.label}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              ) : (
                <div className="profile-value-with-icon">
                  <IonIcon icon={getProfileIcon()} />
                  <span>{getProfileLabel()}</span>
                </div>
              )}
            </div>

            <div className="profile-field">
              <label className="profile-label">Áreas de Interesse</label>
              {isEditing ? (
                <>
                  <IonInput
                    value={interestsText}
                    onIonInput={(e) => setInterestsText(e.detail.value || '')}
                    placeholder="Ex: Filosofia, História, Ciência..."
                    className="profile-input"
                  />
                  <IonNote className="profile-hint">Separe por vírgulas</IonNote>
                </>
              ) : (
                <div className="profile-interests">
                  {interestsList.length > 0 ? (
                    interestsList.map((interest, index) => (
                      <IonChip key={index} className="profile-interest-chip">
                        {interest}
                      </IonChip>
                    ))
                  ) : (
                    <p className="profile-empty-text">Nenhuma área de interesse definida</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="profile-section">
            <h3 className="profile-section-title">Aparência</h3>
            <div className="profile-field">
              <label className="profile-label">Tema</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                <IonIcon
                  icon={isDark ? moonOutline : sunnyOutline}
                  style={{ fontSize: 22, color: 'var(--eruditor-text-secondary)' }}
                />
                <IonButton
                  fill="outline"
                  onClick={toggleTheme}
                  style={{
                    '--border-color': 'var(--eruditor-accent-primary)',
                    '--color': 'var(--eruditor-accent-primary)',
                  } as React.CSSProperties}
                >
                  {isDark ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
                </IonButton>
              </div>
            </div>
          </div>

          <div className="profile-actions">
            <IonButton
              expand="block"
              fill="outline"
              color="danger"
              onClick={() => setShowLogoutAlert(true)}
            >
              <IonIcon icon={logOutOutline} slot="start" />
              Sair da Conta
            </IonButton>

            <IonButton
              expand="block"
              fill="clear"
              color="danger"
              onClick={() => setShowDeleteAlert(true)}
              style={{ fontSize: 13, opacity: 0.7 }}
            >
              <IonIcon icon={trashOutline} slot="start" />
              Excluir Conta
            </IonButton>
          </div>
        </div>
      </IonContent>

      <IonAlert
        isOpen={showLogoutAlert}
        onDidDismiss={() => setShowLogoutAlert(false)}
        header="Sair da Conta"
        message="Tem certeza que deseja sair?"
        buttons={[
          { text: 'Cancelar', role: 'cancel', cssClass: 'secondary' },
          { text: 'Sair', handler: handleLogout },
        ]}
      />

      <IonAlert
        isOpen={showDeleteAlert}
        onDidDismiss={() => setShowDeleteAlert(false)}
        header="Excluir Conta"
        message="Todos os seus dados serão permanentemente excluídos. Esta ação não pode ser desfeita."
        buttons={[
          { text: 'Cancelar', role: 'cancel', cssClass: 'secondary' },
          {
            text: 'Excluir Tudo',
            role: 'destructive',
            cssClass: 'danger',
            handler: handleDeleteAccount,
          },
        ]}
      />

      <IonToast
        isOpen={showToast}
        onDidDismiss={() => setShowToast(false)}
        message={toastMessage}
        duration={2000}
        color={toastColor}
        position="bottom"
      />
    </IonPage>
  );
};

export default Profile;
