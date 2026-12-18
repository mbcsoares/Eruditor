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
  IonList,
  IonItem,
  IonLabel,
  IonNote,
  IonBadge,
  IonChip,
  IonAlert,
  IonToast,
  IonRefresher,
  IonRefresherContent,
  IonSkeletonText,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  arrowBackOutline,
  checkmarkDoneOutline,
  trashOutline,
  notificationsOutline,
  bookOutline,
  schoolOutline,
  informationCircleOutline,
  timeOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import notificationService from '../../services/notificationService';
import logService from '../../services/logService';
import { AppNotification } from '../../models';
import { formatRelativeTime } from '../../utils/helpers';
import './Notifications.css';

const TYPE_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  REMINDER: {
    icon: schoolOutline,
    color: 'var(--eruditor-accent-dourado)',
    label: 'Lembrete',
  },
  RECOMMENDATION: {
    icon: bookOutline,
    color: 'var(--eruditor-accent-primary)',
    label: 'Recomendação',
  },
  SYSTEM: {
    icon: informationCircleOutline,
    color: 'var(--eruditor-accent-ciano)',
    label: 'Sistema',
  },
};

const Notifications: React.FC = () => {
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [filteredNotifications, setFilteredNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const [showClearAlert, setShowClearAlert] = useState(false);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState('success');

  useIonViewWillEnter(() => {
    loadNotifications();
  });

  const loadNotifications = async () => {
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const data = await notificationService.findByUser(currentUser.id);
      const sorted = data.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setNotifications(sorted);
      applyFilter(sorted, activeFilter);
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilter = (data: AppNotification[], filter: string | null) => {
    if (!filter) {
      setFilteredNotifications(data);
    } else if (filter === 'unread') {
      setFilteredNotifications(data.filter((n) => n.isRead === 0));
    } else {
      setFilteredNotifications(data.filter((n) => n.type === filter));
    }
  };

  const handleFilter = (filter: string | null) => {
    const newFilter = activeFilter === filter ? null : filter;
    setActiveFilter(newFilter);
    applyFilter(notifications, newFilter);
  };

  const handleRefresh = async (event: CustomEvent) => {
    await loadNotifications();
    (event.target as HTMLIonRefresherElement).complete();
  };

  const handleMarkAsRead = async (notification: AppNotification) => {
    if (notification.isRead === 1) return;

    try {
      await notificationService.markAsRead(notification.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, isRead: 1 } : n))
      );
      applyFilter(
        notifications.map((n) => (n.id === notification.id ? { ...n, isRead: 1 } : n)),
        activeFilter
      );
    } catch (error) {
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!currentUser) return;

    try {
      await notificationService.markAllAsRead(currentUser.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: 1 })));
      applyFilter(
        notifications.map((n) => ({ ...n, isRead: 1 })),
        activeFilter
      );
      setToastMessage('Todas as notificações marcadas como lidas');
      setToastColor('success');
      setShowToast(true);
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  const handleClearAll = async () => {
    if (!currentUser) return;

    try {
      await notificationService.clearAll(currentUser.id);
      await logService.create({
        eventType: 'USER_LOGIN',
        description: 'Todas as notificações foram limpas',
        userId: currentUser.id,
      });
      setNotifications([]);
      setFilteredNotifications([]);
      setToastMessage('Notificações limpas com sucesso');
      setToastColor('success');
      setShowToast(true);
    } catch (error) {
      console.error('Erro ao limpar notificações:', error);
      setToastMessage('Erro ao limpar notificações');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleNotificationClick = (notification: AppNotification) => {
    if (notification.isRead === 0) {
      handleMarkAsRead(notification);
    }

    if (notification.relatedCardId) {
      history.push(`/tabs/card-detail/${notification.relatedCardId}`);
    }
  };

  const getUnreadCount = (): number => {
    return notifications.filter((n) => n.isRead === 0).length;
  };

  const getTypeConfig = (type: string) => {
    return TYPE_CONFIG[type] || TYPE_CONFIG.SYSTEM;
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>
            Notificações
            {getUnreadCount() > 0 && (
              <IonBadge className="notifications-header-badge">{getUnreadCount()}</IonBadge>
            )}
          </IonTitle>
          <IonButtons slot="end">
            {getUnreadCount() > 0 && (
              <IonButton onClick={handleMarkAllAsRead}>
                <IonIcon icon={checkmarkDoneOutline} slot="icon-only" />
              </IonButton>
            )}
            {notifications.length > 0 && (
              <IonButton onClick={() => setShowClearAlert(true)}>
                <IonIcon icon={trashOutline} slot="icon-only" color="danger" />
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="notifications-filters">
          <IonChip
            outline={activeFilter !== 'unread'}
            color={activeFilter === 'unread' ? 'warning' : 'medium'}
            onClick={() => handleFilter('unread')}
            className="notifications-filter-chip"
          >
            Não lidas
            {getUnreadCount() > 0 && ` (${getUnreadCount()})`}
          </IonChip>
          <IonChip
            outline={activeFilter !== 'REMINDER'}
            color={activeFilter === 'REMINDER' ? 'warning' : 'medium'}
            onClick={() => handleFilter('REMINDER')}
            className="notifications-filter-chip"
          >
            Lembretes
          </IonChip>
          <IonChip
            outline={activeFilter !== 'RECOMMENDATION'}
            color={activeFilter === 'RECOMMENDATION' ? 'success' : 'medium'}
            onClick={() => handleFilter('RECOMMENDATION')}
            className="notifications-filter-chip"
          >
            Recomendações
          </IonChip>
          <IonChip
            outline={activeFilter !== 'SYSTEM'}
            color={activeFilter === 'SYSTEM' ? 'primary' : 'medium'}
            onClick={() => handleFilter('SYSTEM')}
            className="notifications-filter-chip"
          >
            Sistema
          </IonChip>
        </div>

        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {isLoading && (
          <div className="notifications-skeleton">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="notifications-skeleton-item">
                <IonSkeletonText animated style={{ width: '60%', height: 18 }} />
                <IonSkeletonText animated style={{ width: '90%', height: 14 }} />
                <IonSkeletonText animated style={{ width: '30%', height: 12 }} />
              </div>
            ))}
          </div>
        )}

        {!isLoading && filteredNotifications.length === 0 && (
          <div className="notifications-empty">
            <div className="notifications-empty-icon">
              <IonIcon icon={notificationsOutline} />
            </div>
            <h3 className="notifications-empty-title">
              {activeFilter
                ? 'Nenhuma notificação neste filtro'
                : 'Nenhuma notificação'}
            </h3>
            <p className="notifications-empty-text">
              {activeFilter
                ? 'Tente outro filtro ou limpe a seleção.'
                : 'Quando você criar lembretes ou receber recomendações, elas aparecerão aqui.'}
            </p>
            {activeFilter && (
              <button
                className="notifications-clear-filter"
                onClick={() => handleFilter(activeFilter)}
              >
                Limpar filtro
              </button>
            )}
          </div>
        )}

        {!isLoading && filteredNotifications.length > 0 && (
          <IonList className="notifications-list">
            {filteredNotifications.map((notification) => {
              const typeConfig = getTypeConfig(notification.type);
              return (
                <IonItem
                  key={notification.id}
                  button={!!notification.relatedCardId}
                  detail={!!notification.relatedCardId}
                  onClick={() => handleNotificationClick(notification)}
                  className={`notifications-item ${notification.isRead === 0 ? 'unread' : ''}`}
                >
                  <div
                    className="notifications-type-icon"
                    style={{ backgroundColor: typeConfig.color + '22' }}
                    slot="start"
                  >
                    <IonIcon
                      icon={typeConfig.icon}
                      style={{ color: typeConfig.color }}
                    />
                  </div>

                  {notification.isRead === 0 && (
                    <div className="notifications-unread-dot" slot="start" />
                  )}

                  <IonLabel>
                    <div className="notifications-item-header">
                      <h3 className="notifications-item-title">{notification.title}</h3>
                      <IonBadge
                        className="notifications-type-badge"
                        style={{
                          '--background': typeConfig.color + '22',
                          '--color': typeConfig.color,
                        }}
                      >
                        {typeConfig.label}
                      </IonBadge>
                    </div>
                    <p className="notifications-item-message">{notification.message}</p>
                    <IonNote className="notifications-item-time">
                      <IonIcon icon={timeOutline} />
                      {formatRelativeTime(notification.createdAt)}
                    </IonNote>
                  </IonLabel>
                </IonItem>
              );
            })}
          </IonList>
        )}

        {!isLoading && filteredNotifications.length > 0 && (
          <div className="notifications-count">
            {filteredNotifications.length} notificação{filteredNotifications.length !== 1 ? 's' : ''}
            {activeFilter && ' · filtro ativo'}
          </div>
        )}
      </IonContent>

      <IonAlert
        isOpen={showClearAlert}
        onDidDismiss={() => setShowClearAlert(false)}
        header="Limpar Notificações"
        message="Tem certeza que deseja excluir todas as notificações?"
        buttons={[
          { text: 'Cancelar', role: 'cancel', cssClass: 'secondary' },
          {
            text: 'Limpar Tudo',
            role: 'destructive',
            cssClass: 'danger',
            handler: handleClearAll,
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

export default Notifications;
