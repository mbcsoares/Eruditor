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
  IonChip,
  IonBadge,
  IonAlert,
  IonToast,
  IonRefresher,
  IonRefresherContent,
  IonSkeletonText,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  arrowBackOutline,
  trashOutline,
  listOutline,
  documentTextOutline,
  linkOutline,
  folderOpenOutline,
  personOutline,
  warningOutline,
  bookOutline,
  timeOutline,
  createOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import logService from '../../services/logService';
import { AppLog, LogEventType } from '../../models';
import { formatRelativeTime, formatDate } from '../../utils/helpers';
import './AppLogs.css';

const EVENT_CONFIG: Record<LogEventType, { icon: string; color: string; label: string }> = {
  CARD_CREATED: {
    icon: documentTextOutline,
    color: 'var(--eruditor-accent-primary)',
    label: 'Cartão Criado',
  },
  CARD_UPDATED: {
    icon: createOutline,
    color: 'var(--eruditor-accent-ciano)',
    label: 'Cartão Editado',
  },
  CARD_DELETED: {
    icon: trashOutline,
    color: 'var(--eruditor-error)',
    label: 'Cartão Excluído',
  },
  CONNECTION_MADE: {
    icon: linkOutline,
    color: 'var(--eruditor-accent-magenta)',
    label: 'Conexão',
  },
  AREA_CREATED: {
    icon: folderOpenOutline,
    color: 'var(--eruditor-accent-dourado)',
    label: 'Área',
  },
  AREA_UPDATED: {
    icon: folderOpenOutline,
    color: 'var(--eruditor-accent-ciano)',
    label: 'Área Editada',
  },
  AREA_DELETED: {
    icon: folderOpenOutline,
    color: 'var(--eruditor-error)',
    label: 'Área Excluída',
  },
  USER_LOGIN: {
    icon: personOutline,
    color: 'var(--eruditor-accent-primary)',
    label: 'Login',
  },
  ERROR: {
    icon: warningOutline,
    color: 'var(--eruditor-error)',
    label: 'Erro',
  },
  RECOMMENDATION_CONVERTED: {
    icon: bookOutline,
    color: 'var(--eruditor-accent-dourado)',
    label: 'Recomendação',
  },
};

const AppLogs: React.FC = () => {
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [logs, setLogs] = useState<AppLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AppLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<LogEventType | null>(null);

  const [showClearAlert, setShowClearAlert] = useState(false);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState('success');

  useIonViewWillEnter(() => {
    loadLogs();
  });

  const loadLogs = async () => {
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const data = await logService.findByUser(currentUser.id, 200);
      setLogs(data);
      applyFilter(data, activeFilter);
    } catch (error) {
      console.error('Erro ao carregar logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilter = (data: AppLog[], filter: LogEventType | null) => {
    if (!filter) {
      setFilteredLogs(data);
    } else {
      setFilteredLogs(data.filter((log) => log.eventType === filter));
    }
  };

  const handleFilter = (filter: LogEventType | null) => {
    const newFilter = activeFilter === filter ? null : filter;
    setActiveFilter(newFilter);
    applyFilter(logs, newFilter);
  };

  const handleRefresh = async (event: CustomEvent) => {
    await loadLogs();
    (event.target as HTMLIonRefresherElement).complete();
  };

  const handleClearAll = async () => {
    if (!currentUser) return;

    try {
      await logService.clearAll(currentUser.id);
      setLogs([]);
      setFilteredLogs([]);
      setToastMessage('Logs limpos com sucesso');
      setToastColor('success');
      setShowToast(true);
    } catch (error) {
      console.error('Erro ao limpar logs:', error);
      setToastMessage('Erro ao limpar logs');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const getEventConfig = (eventType: LogEventType) => {
    return EVENT_CONFIG[eventType] || EVENT_CONFIG.ERROR;
  };

  const getEventCounts = (): Record<string, number> => {
    const counts: Record<string, number> = {};
    for (const log of logs) {
      counts[log.eventType] = (counts[log.eventType] || 0) + 1;
    }
    return counts;
  };

  const eventCounts = getEventCounts();
  const availableFilters = Object.keys(eventCounts) as LogEventType[];

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>Atividade</IonTitle>
          {logs.length > 0 && (
            <IonButtons slot="end">
              <IonButton onClick={() => setShowClearAlert(true)}>
                <IonIcon icon={trashOutline} slot="icon-only" color="danger" />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {logs.length > 0 && (
          <div className="applogs-summary">
            <div className="applogs-summary-item">
              <span className="applogs-summary-number">{logs.length}</span>
              <span className="applogs-summary-label">eventos</span>
            </div>
          </div>
        )}

        {availableFilters.length > 0 && (
          <div className="applogs-filters">
            {availableFilters.map((eventType) => {
              const config = getEventConfig(eventType);
              return (
                <IonChip
                  key={eventType}
                  outline={activeFilter !== eventType}
                  className="applogs-filter-chip"
                  style={{
                    '--background': activeFilter === eventType ? config.color + '22' : 'transparent',
                    '--color': activeFilter === eventType ? config.color : 'var(--eruditor-text-secondary)',
                    borderColor: activeFilter === eventType ? config.color : 'var(--eruditor-border)',
                  }}
                  onClick={() => handleFilter(eventType)}
                >
                  <IonIcon icon={config.icon} />
                  <IonLabel>{config.label}</IonLabel>
                  <IonNote>({eventCounts[eventType]})</IonNote>
                </IonChip>
              );
            })}
          </div>
        )}

        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {isLoading && (
          <div className="applogs-skeleton">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="applogs-skeleton-item">
                <IonSkeletonText animated style={{ width: '50%', height: 16 }} />
                <IonSkeletonText animated style={{ width: '80%', height: 14 }} />
                <IonSkeletonText animated style={{ width: '30%', height: 12 }} />
              </div>
            ))}
          </div>
        )}

        {!isLoading && filteredLogs.length === 0 && (
          <div className="applogs-empty">
            <div className="applogs-empty-icon">
              <IonIcon icon={listOutline} />
            </div>
            <h3 className="applogs-empty-title">
              {activeFilter
                ? 'Nenhum evento neste filtro'
                : 'Nenhuma atividade registrada'}
            </h3>
            <p className="applogs-empty-text">
              {activeFilter
                ? 'Tente outro filtro ou limpe a seleção.'
                : 'Os eventos do sistema aparecerão aqui conforme você usa o aplicativo.'}
            </p>
            {activeFilter && (
              <button
                className="applogs-clear-filter"
                onClick={() => handleFilter(activeFilter)}
              >
                Limpar filtro
              </button>
            )}
          </div>
        )}

        {!isLoading && filteredLogs.length > 0 && (
          <IonList className="applogs-list">
            {filteredLogs.map((log) => {
              const config = getEventConfig(log.eventType);
              return (
                <IonItem key={log.id} className="applogs-item" detail={false}>
                  <div
                    className="applogs-event-icon"
                    style={{ backgroundColor: config.color + '22' }}
                    slot="start"
                  >
                    <IonIcon icon={config.icon} style={{ color: config.color }} />
                  </div>

                  <IonLabel>
                    <div className="applogs-item-header">
                      <span className="applogs-item-description">
                        {log.description}
                      </span>
                      <IonBadge
                        className="applogs-type-badge"
                        style={{
                          '--background': config.color + '22',
                          '--color': config.color,
                        }}
                      >
                        {config.label}
                      </IonBadge>
                    </div>
                    <IonNote className="applogs-item-time">
                      <IonIcon icon={timeOutline} />
                      {formatRelativeTime(log.timestamp)}
                      <span className="applogs-item-date">
                        {' · '}
                        {formatDate(log.timestamp, 'dd/MM/yyyy HH:mm')}
                      </span>
                    </IonNote>
                  </IonLabel>
                </IonItem>
              );
            })}
          </IonList>
        )}

        {!isLoading && filteredLogs.length > 0 && (
          <div className="applogs-count">
            {filteredLogs.length} evento{filteredLogs.length !== 1 ? 's' : ''}
            {activeFilter && ' · filtro ativo'}
          </div>
        )}
      </IonContent>

      <IonAlert
        isOpen={showClearAlert}
        onDidDismiss={() => setShowClearAlert(false)}
        header="Limpar Atividade"
        message="Tem certeza que deseja excluir todos os registros de atividade?"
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

export default AppLogs;
