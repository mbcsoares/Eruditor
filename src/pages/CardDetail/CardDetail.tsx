import React, { useState } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonImg,
  IonChip,
  IonBadge,
  IonAlert,
  IonToast,
  IonSkeletonText,
  IonModal,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  arrowBackOutline,
  createOutline,
  trashOutline,
  linkOutline,
  folderOpenOutline,
  calendarOutline,
  bookOutline,
  chevronForwardOutline,
  alarmOutline,
  closeOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import cardService from '../../services/cardService';
import logService from '../../services/logService';
import { Card, Area } from '../../models';
import { formatDate } from '../../utils/helpers';
import { loadImageAsBase64 } from '../../utils/imageHelper';
import notificationService from '../../services/notificationService';
import ReminderSelector from '../../components/ReminderSelector';
import './CardDetail.css';

interface CardDetails {
  card: Card;
  mainArea: Area | null;
  secondaryAreas: Area[];
  connectedCards: Card[];
  connectionCount: number;
}

const CardDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [details, setDetails] = useState<CardDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [imageSrc, setImageSrc] = useState<string | null>(null);

  const [showDeleteAlert, setShowDeleteAlert] = useState(false);

  const [scheduledFor, setScheduledFor] = useState<string | null>(null);
  const [showReminderSelector, setShowReminderSelector] = useState(false);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState('success');

  useIonViewWillEnter(() => {
    loadCardDetails();
  });

  const loadCardDetails = async () => {
    if (!id) return;

    setIsLoading(true);
    try {
      const data = await cardService.getCardWithDetails(id);
      setDetails(data);

      if (data?.card.imagePath) {
        try {
          const base64 = await loadImageAsBase64(data.card.imagePath);
          setImageSrc(base64);
        } catch {
          setImageSrc(null);
        }
      }

      if (currentUser) {
        const notifications = await notificationService.findByUser(currentUser.id);
        const cardReminder = notifications.find(
          (n) => n.type === 'REMINDER' && n.relatedCardId === id
        );
        setScheduledFor(cardReminder?.scheduledFor || null);
      }
    } catch (error) {
      console.error('Erro ao carregar detalhes do cartão:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = () => {
    history.push(`/tabs/card-create?edit=${id}`);
  };

  const handleDelete = async () => {
    if (!id || !currentUser) return;

    try {
      const card = await cardService.findById(id);

      await cardService.delete(id);

      await logService.create({
        eventType: 'CARD_DELETED',
        description: `Cartão "${card?.title || id}" excluído`,
        details: JSON.stringify({ cardId: id }),
        userId: currentUser.id,
      });

      setToastMessage('Cartão excluído com sucesso');
      setToastColor('success');
      setShowToast(true);

      setTimeout(() => {
        history.goBack();
      }, 800);
    } catch (error) {
      console.error('Erro ao excluir cartão:', error);
      setToastMessage('Erro ao excluir cartão');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleCardClick = (cardId: string) => {
    history.push(`/tabs/card-detail/${cardId}`);
  };

  const handleSaveReminder = async (newScheduledFor: string | null) => {
    if (!id || !currentUser) return;

    try {
      const allNotifications = await notificationService.findByUser(currentUser.id);
      const existingReminders = allNotifications.filter(
        (n) => n.type === 'REMINDER' && n.relatedCardId === id
      );
      for (const reminder of existingReminders) {
        await notificationService.delete(reminder.id);
      }

      if (newScheduledFor) {
        await notificationService.create({
          type: 'REMINDER',
          title: `Revisar: ${details?.card.title || 'Cartão'}`,
          message: `Hora de revisar o cartão "${details?.card.title || ''}"`,
          relatedCardId: id,
          scheduledFor: newScheduledFor,
          userId: currentUser.id,
        });
      }

      setScheduledFor(newScheduledFor);
      setShowReminderSelector(false);

      setToastMessage(
        newScheduledFor ? 'Lembrete salvo com sucesso!' : 'Lembrete removido'
      );
      setToastColor('success');
      setShowToast(true);
    } catch (error) {
      console.error('Erro ao salvar lembrete:', error);
      setToastMessage('Erro ao salvar lembrete');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const getContentPreview = (content: string, maxLength: number = 80): string => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength).trim() + '...';
  };

  if (isLoading) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => history.goBack()}>
                <IonIcon icon={arrowBackOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
            <IonTitle>Carregando...</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent fullscreen>
          <div className="carddetail-skeleton">
            <IonSkeletonText animated style={{ width: '80%', height: 28 }} />
            <IonSkeletonText animated style={{ width: '60%', height: 20 }} />
            <IonSkeletonText animated style={{ width: '100%', height: 120 }} />
            <IonSkeletonText animated style={{ width: '40%', height: 16 }} />
          </div>
        </IonContent>
      </IonPage>
    );
  }

  if (!details) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => history.goBack()}>
                <IonIcon icon={arrowBackOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
            <IonTitle>Cartão não encontrado</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent fullscreen>
          <div className="carddetail-empty">
            <IonIcon icon={bookOutline} className="carddetail-empty-icon" />
            <p>Este cartão não existe ou foi excluído.</p>
            <IonButton fill="clear" onClick={() => history.goBack()}>
              Voltar
            </IonButton>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  const { card, mainArea, secondaryAreas, connectedCards, connectionCount } = details;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>Detalhes</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={handleEdit}>
              <IonIcon icon={createOutline} slot="icon-only" />
            </IonButton>
            <IonButton onClick={() => setShowDeleteAlert(true)}>
              <IonIcon icon={trashOutline} slot="icon-only" color="danger" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="carddetail-container">

          {imageSrc && (
            <div className="carddetail-image-container">
              <IonImg src={imageSrc} alt={card.title} className="carddetail-image" />
            </div>
          )}

          <h1 className="carddetail-title">{card.title}</h1>

          <div className="carddetail-meta">
            <div className="carddetail-meta-item">
              <IonIcon icon={calendarOutline} />
              <span>Criado em {formatDate(card.createdAt, "dd 'de' MMMM 'de' yyyy")}</span>
            </div>
            {card.updatedAt !== card.createdAt && (
              <div className="carddetail-meta-item">
                <IonIcon icon={createOutline} />
                <span>Editado em {formatDate(card.updatedAt, "dd/MM/yyyy 'às' HH:mm")}</span>
              </div>
            )}
          </div>

          <div className="carddetail-section">
            <h3 className="carddetail-section-title">
              <IonIcon icon={folderOpenOutline} />
              Área Principal
            </h3>
            {mainArea ? (
              <IonChip
                style={{
                  '--background': mainArea.colorHex,
                  '--color': 'white',
                  fontWeight: 500,
                }}
              >
                {mainArea.name}
              </IonChip>
            ) : (
              <IonChip
                style={{
                  '--background': 'var(--eruditor-bg-tertiary)',
                  '--color': 'var(--eruditor-text-tertiary)',
                }}
              >
                Área Indefinida
              </IonChip>
            )}
          </div>

          {secondaryAreas.length > 0 && (
            <div className="carddetail-section">
              <h3 className="carddetail-section-title">
                <IonIcon icon={folderOpenOutline} />
                Áreas Secundárias
              </h3>
              <div className="carddetail-chips">
                {secondaryAreas.map((area) => (
                  <IonChip
                    key={area.id}
                    style={{
                      '--background': area.colorHex + '22',
                      '--color': area.colorHex,
                      borderColor: area.colorHex,
                      fontWeight: 500,
                    }}
                    outline
                  >
                    {area.name}
                  </IonChip>
                ))}
              </div>
            </div>
          )}

          <div className="carddetail-section">
            <h3 className="carddetail-section-title">
              <IonIcon icon={bookOutline} />
              Conteúdo
            </h3>
            <div className="carddetail-content">
              {card.content.split('\n').map((paragraph, index) => (
                paragraph.trim() ? (
                  <p key={index} className="carddetail-paragraph">{paragraph}</p>
                ) : (
                  <br key={index} />
                )
              ))}
            </div>
          </div>

          {card.referenceInfo && (
            <div className="carddetail-section">
              <h3 className="carddetail-section-title">
                <IonIcon icon={bookOutline} />
                Referência
              </h3>
              <div className="carddetail-reference">
                <p>{card.referenceInfo}</p>
              </div>
            </div>
          )}

          <div className="carddetail-section">
            <h3 className="carddetail-section-title">
              <IonIcon icon={linkOutline} />
              Conexões
              {connectionCount > 0 && (
                <IonBadge className="carddetail-connection-count">
                  {connectionCount}
                </IonBadge>
              )}
            </h3>

            {connectedCards.length > 0 ? (
              <div className="carddetail-connections-list">
                {connectedCards.map((connectedCard) => (
                  <button
                    key={connectedCard.id}
                    className="carddetail-connection-item"
                    onClick={() => handleCardClick(connectedCard.id)}
                  >
                    <div className="carddetail-connection-info">
                      <span className="carddetail-connection-title">
                        {connectedCard.title}
                      </span>
                      <span className="carddetail-connection-preview">
                        {getContentPreview(connectedCard.content)}
                      </span>
                    </div>
                    <IonIcon icon={chevronForwardOutline} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="carddetail-empty-text">
                Nenhuma conexão. Edite o cartão para conectar a outros.
              </p>
            )}
          </div>

          <div className="carddetail-section">
            <h3 className="carddetail-section-title">
              <IonIcon icon={alarmOutline} />
              Lembrete
            </h3>

            {scheduledFor ? (
              <div className="carddetail-reminder-active">
                <div className="carddetail-reminder-info">
                  <div className="carddetail-reminder-icon">
                    <IonIcon icon={alarmOutline} />
                  </div>
                  <div>
                    <p className="carddetail-reminder-date">
                      {formatDate(scheduledFor, "dd 'de' MMMM 'de' yyyy 'às' HH:mm")}
                    </p>
                    <p className="carddetail-reminder-status">
                      {new Date(scheduledFor) > new Date() ? 'Agendado' : 'Expirado'}
                    </p>
                  </div>
                </div>
                <IonButton
                  fill="clear"
                  size="small"
                  color="danger"
                  onClick={() => handleSaveReminder(null)}
                >
                  Remover
                </IonButton>
              </div>
            ) : (
              <div className="carddetail-reminder-empty">
                <p>Nenhum lembrete definido para este cartão.</p>
                <IonButton
                  fill="outline"
                  size="small"
                  onClick={() => setShowReminderSelector(true)}
                >
                  <IonIcon icon={alarmOutline} slot="start" />
                  Criar Lembrete
                </IonButton>
              </div>
            )}
          </div>

          <div className="carddetail-actions">
            <IonButton
              expand="block"
              fill="solid"
              onClick={handleEdit}
              style={{
                '--background': 'var(--eruditor-accent-primary)',
                '--color': 'white',
              }}
            >
              <IonIcon icon={createOutline} slot="start" />
              Editar Cartão
            </IonButton>
            <IonButton
              expand="block"
              fill="outline"
              color="danger"
              onClick={() => setShowDeleteAlert(true)}
            >
              <IonIcon icon={trashOutline} slot="start" />
              Excluir Cartão
            </IonButton>
          </div>

        </div>
      </IonContent>

      <IonModal
        isOpen={showReminderSelector}
        onDidDismiss={() => setShowReminderSelector(false)}
        style={{
          '--height': '100%',
          '--border-radius': '0',
        } as React.CSSProperties}
      >
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setShowReminderSelector(false)}>
                <IonIcon icon={closeOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
            <IonTitle>Criar Lembrete</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent scrollY={true}>
          <div style={{ padding: 16 }}>
            <ReminderSelector
              scheduledFor={null}
              onChange={(newDate) => handleSaveReminder(newDate)}
            />
          </div>
        </IonContent>
      </IonModal>

      <IonAlert
        isOpen={showDeleteAlert}
        onDidDismiss={() => setShowDeleteAlert(false)}
        header="Excluir Cartão"
        message={`Tem certeza que deseja excluir "${card.title}"? Esta ação não pode ser desfeita.`}
        buttons={[
          {
            text: 'Cancelar',
            role: 'cancel',
            cssClass: 'secondary',
          },
          {
            text: 'Excluir',
            role: 'destructive',
            cssClass: 'danger',
            handler: handleDelete,
          },
        ]}
        cssClass="carddetail-alert"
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

export default CardDetail;
