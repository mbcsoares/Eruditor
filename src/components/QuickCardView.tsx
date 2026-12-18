import React from 'react';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonContent,
} from '@ionic/react';
import {
  closeOutline,
  chevronForwardOutline,
  linkOutline,
  folderOpenOutline,
} from 'ionicons/icons';
import { Card } from '../models';
import './QuickCardView.css';

interface Props {
  card: Card | null;
  areaName: string;
  areaColor: string;
  connectionsCount: number;
  isOpen: boolean;
  onDismiss: () => void;
  onViewDetails: (cardId: string) => void;
}

const QuickCardView: React.FC<Props> = ({
  card,
  areaName,
  areaColor,
  connectionsCount,
  isOpen,
  onDismiss,
  onViewDetails,
}) => {
  if (!card) return null;

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onDismiss} className="qcv-modal">
      <IonHeader className="qcv-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onDismiss}>
              <IonIcon icon={closeOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>Detalhes Rápidos</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="qcv-content">
        <div className="qcv-body">
          <span
            className="qcv-area-badge"
            style={{
              backgroundColor: areaColor + '22',
              color: areaColor,
              border: `1px solid ${areaColor}40`,
            }}
          >
            <IonIcon icon={folderOpenOutline} />
            {areaName}
          </span>

          <h2 className="qcv-title">{card.title}</h2>

          {card.content && (
            <p className="qcv-description">
              {card.content.length > 300
                ? card.content.substring(0, 300) + '...'
                : card.content}
            </p>
          )}

          <div className="qcv-meta">
            <IonIcon icon={linkOutline} />
            <span>{connectionsCount} conexão{connectionsCount !== 1 ? 'ões' : ''}</span>
          </div>

          <div className="qcv-actions">
            <IonButton
              expand="block"
              className="qcv-details-btn"
              onClick={() => onViewDetails(card.id)}
              style={{
                '--background': areaColor,
              } as React.CSSProperties}
            >
              Ver Detalhes Completos
              <IonIcon icon={chevronForwardOutline} slot="end" />
            </IonButton>
          </div>
        </div>
      </IonContent>
    </IonModal>
  );
};

export default QuickCardView;
