import React, { useState } from 'react';
import {
  IonChip,
  IonIcon,
  IonLabel,
  IonNote,
  IonDatetime,
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
} from '@ionic/react';
import {
  alarmOutline,
  closeOutline,
  checkmarkOutline,
  closeCircleOutline,
  calendarOutline,
} from 'ionicons/icons';
import { formatDate } from '../utils/helpers';
import './ReminderSelector.css';

interface ReminderSelectorProps {
  scheduledFor: string | null;
  onChange: (isoString: string | null) => void;
}

interface QuickOption {
  label: string;
  getDate: () => Date;
}

const ReminderSelector: React.FC<ReminderSelectorProps> = ({
  scheduledFor,
  onChange,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>('');

  const quickOptions: QuickOption[] = [
    {
      label: 'Hoje',
      getDate: () => {
        const d = new Date();
        d.setHours(20, 0, 0, 0);
        return d;
      },
    },
    {
      label: 'Amanhã',
      getDate: () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
    {
      label: 'Em 3 dias',
      getDate: () => {
        const d = new Date();
        d.setDate(d.getDate() + 3);
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
    {
      label: 'Em 1 semana',
      getDate: () => {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
  ];

  const handleQuickOption = (option: QuickOption) => {
    const date = option.getDate();
    onChange(date.toISOString());
    setIsExpanded(false);
  };

  const handleClearReminder = () => {
    onChange(null);
    setIsExpanded(false);
  };

  const handleDatePickerConfirm = () => {
    if (selectedDate) {
      const date = new Date(selectedDate);
      onChange(date.toISOString());
    }
    setShowDatePicker(false);
    setIsExpanded(false);
  };

  const getReminderLabel = (): string => {
    if (!scheduledFor) return 'Nenhum';
    return formatDate(scheduledFor, "dd/MM/yyyy 'às' HH:mm");
  };

  const getReminderStatus = (): string => {
    if (!scheduledFor) return 'Nenhum lembrete';
    const now = new Date();
    const reminderDate = new Date(scheduledFor);

    if (reminderDate < now) return 'Lembrete expirado';

    const diffMs = reminderDate.getTime() - now.getTime();
    const diffHoras = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDias = Math.floor(diffHoras / 24);

    if (diffDias > 0) return `Em ${diffDias} dia(s)`;
    if (diffHoras > 0) return `Em ${diffHoras} hora(s)`;
    return 'Em menos de 1 hora';
  };

  return (
    <>
      <div className="reminder-selector">
        <button
          className="reminder-header"
          onClick={() => setIsExpanded(!isExpanded)}
          type="button"
        >
          <div className="reminder-header-left">
            <div className={`reminder-icon ${scheduledFor ? 'active' : ''}`}>
              <IonIcon icon={alarmOutline} />
            </div>
            <div>
              <IonLabel className="reminder-title">Lembrete</IonLabel>
              <IonNote className={`reminder-value ${scheduledFor ? 'active' : ''}`}>
                {getReminderStatus()}
              </IonNote>
            </div>
          </div>
          {scheduledFor && (
            <IonChip
              className="reminder-date-chip"
              onClick={(e) => {
                e.stopPropagation();
                handleClearReminder();
              }}
            >
              <IonIcon icon={calendarOutline} />
              <IonLabel>{getReminderLabel()}</IonLabel>
              <IonIcon icon={closeCircleOutline} />
            </IonChip>
          )}
        </button>

        {isExpanded && (
          <div className="reminder-body">
            <p className="reminder-body-title">Quando você quer revisar?</p>
            <div className="reminder-options">
              {quickOptions.map((option, index) => (
                <button
                  key={index}
                  className="reminder-option-btn"
                  onClick={() => handleQuickOption(option)}
                  type="button"
                >
                  <IonIcon icon={alarmOutline} />
                  <span>{option.label}</span>
                </button>
              ))}
              <button
                className="reminder-option-btn"
                onClick={() => setShowDatePicker(true)}
                type="button"
              >
                <IonIcon icon={calendarOutline} />
                <span>Escolher data</span>
              </button>
            </div>
            {scheduledFor && (
              <button
                className="reminder-clear-btn"
                onClick={handleClearReminder}
                type="button"
              >
                <IonIcon icon={closeCircleOutline} />
                <span>Remover lembrete</span>
              </button>
            )}
          </div>
        )}
      </div>

      <IonModal
        isOpen={showDatePicker}
        onDidDismiss={() => setShowDatePicker(false)}
        style={{
          '--height': '100%',
          '--border-radius': '0',
        } as React.CSSProperties}
        className="reminder-modal"
      >
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setShowDatePicker(false)}>
                <IonIcon icon={closeOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
            <IonTitle>Escolher Data</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={handleDatePickerConfirm} strong>
                <IonIcon icon={checkmarkOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent scrollY={true}>
          <div className="reminder-datetime-container">
            <IonDatetime
              presentation="date-time"
              value={selectedDate}
              onIonChange={(e) => setSelectedDate(e.detail.value as string)}
              min={new Date().toISOString()}
              locale="pt-BR"
              style={{
                '--background': 'var(--eruditor-bg-primary)',
                '--title-color': 'var(--eruditor-text-primary)',
              }}
            />
          </div>
        </IonContent>
      </IonModal>
    </>
  );
};

export default ReminderSelector;
