import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonMenuButton,
  IonModal,
  IonButton,
  IonIcon,
  useIonViewWillEnter,
} from '@ionic/react';
import { closeOutline, gitNetworkOutline } from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import cardService from '../../services/cardService';
import areaService from '../../services/areaService';
import connectionService from '../../services/connectionService';
import { Card, Area, CardConnection } from '../../models';
import Timeline from '../../components/Timeline/Timeline';
import './Timeline.css';

const TimelinePage: React.FC = () => {
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [cards, setCards] = useState<Card[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [connections, setConnections] = useState<CardConnection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 1200, height: 600 });

  // Edge modal state
  const [edgeModalOpen, setEdgeModalOpen] = useState(false);
  const [selectedEdge, setSelectedEdge] = useState<{
    connection: CardConnection;
    fromCard: Card | null;
    toCard: Card | null;
  } | null>(null);

  useIonViewWillEnter(() => {
    loadData();
  });

  const loadData = async () => {
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const [userCards, userAreas] = await Promise.all([
        cardService.findByUser(currentUser.id),
        areaService.findByUser(currentUser.id),
      ]);

      setCards(userCards);
      setAreas(userAreas);

      const allConnections = await connectionService.getAllConnectionsByUser(
        currentUser.id
      );
      setConnections(allConnections);
    } catch (error) {
      console.error('Erro ao carregar dados da timeline:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // ResizeObserver para dimensões responsivas
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({
        width: Math.max(320, Math.floor(width)),
        height: Math.max(250, Math.floor(height)),
      });
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const handleNodeClick = (cardId: string) => {
    history.push(`/tabs/card-detail/${cardId}`);
  };

  const handleEdgeClick = useCallback(
    (connection: CardConnection) => {
      const fromCard = cards.find((c) => c.id === connection.cardId1) || null;
      const toCard = cards.find((c) => c.id === connection.cardId2) || null;
      setSelectedEdge({ connection, fromCard, toCard });
      setEdgeModalOpen(true);
    },
    [cards]
  );

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonMenuButton slot="start" />
          <IonTitle>Linha do Tempo</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {isLoading ? (
          <div className="timeline-page-loading">
            <div className="timeline-page-spinner" />
            <p>Carregando linha do tempo...</p>
          </div>
        ) : (
          <div ref={containerRef} className="timeline-page-container">
            <Timeline
              cards={cards}
              areas={areas}
              connections={connections}
              containerWidth={dimensions.width}
              containerHeight={dimensions.height}
              onNodeClick={handleNodeClick}
              onEdgeClick={handleEdgeClick}
            />
          </div>
        )}

        {/* ── Modal de detalhes da conexão ─────────────────────────────── */}
        <IonModal
          isOpen={edgeModalOpen}
          onDidDismiss={() => setEdgeModalOpen(false)}
          keepContentsMounted={false}
        >
          <IonHeader>
            <IonToolbar>
              <IonTitle>Detalhes da Conexão</IonTitle>
              <IonButton
                slot="end"
                fill="clear"
                onClick={() => setEdgeModalOpen(false)}
              >
                <IonIcon icon={closeOutline} />
              </IonButton>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            {selectedEdge && (
              <div className="timeline-edge-modal">
                <div className="timeline-edge-section">
                  <span className="timeline-edge-label">ORIGEM</span>
                  <div
                    className="timeline-edge-card"
                    onClick={() => {
                      if (selectedEdge.fromCard) {
                        setEdgeModalOpen(false);
                        history.push(
                          `/tabs/card-detail/${selectedEdge.fromCard.id}`
                        );
                      }
                    }}
                  >
                    <p className="timeline-edge-card-title">
                      {selectedEdge.fromCard?.title || 'Card não encontrado'}
                    </p>
                  </div>
                </div>

                <div className="timeline-edge-arrow">
                  <IonIcon icon={gitNetworkOutline} />
                </div>

                <div className="timeline-edge-section">
                  <span className="timeline-edge-label">DESTINO</span>
                  <div
                    className="timeline-edge-card"
                    onClick={() => {
                      if (selectedEdge.toCard) {
                        setEdgeModalOpen(false);
                        history.push(
                          `/tabs/card-detail/${selectedEdge.toCard.id}`
                        );
                      }
                    }}
                  >
                    <p className="timeline-edge-card-title">
                      {selectedEdge.toCard?.title || 'Card não encontrado'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </IonContent>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default TimelinePage;
