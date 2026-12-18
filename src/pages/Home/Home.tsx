import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonMenuButton,
  IonIcon,
  useIonViewWillEnter,
} from '@ionic/react';
import { gitNetworkOutline } from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import cardService from '../../services/cardService';
import areaService from '../../services/areaService';
import connectionService from '../../services/connectionService';
import { Card, Area, CardConnection } from '../../models';
import ChordDiagram from '../../components/ChordDiagram/ChordDiagram';
import './Home.css';

const Home: React.FC = () => {
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [cards, setCards] = useState<Card[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [connections, setConnections] = useState<CardConnection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
      console.error('Erro ao carregar dados do diagrama:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNodeClick = (cardId: string) => {
    history.push(`/tabs/card-detail/${cardId}`);
  };

  const handleAreaClick = (areaId: string) => {
    console.log('Área clicada:', areaId);
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonMenuButton slot="start" />
          <IonTitle>Diagrama de Cordas</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {isLoading ? (
          <div className="home-loading">
            <div className="home-loading-spinner" />
            <p>Carregando diagrama...</p>
          </div>
        ) : cards.length === 0 ? (
          <div className="home-empty">
            <div className="home-empty-icon">
              <IonIcon icon={gitNetworkOutline} />
            </div>
            <h2>Diagrama de Cordas</h2>
            <p>Crie cartões e conexões para visualizar sua rede de conhecimento.</p>
          </div>
        ) : (
          <ChordDiagram
            cards={cards}
            areas={areas}
            connections={connections}
            onNodeClick={handleNodeClick}
            onAreaClick={handleAreaClick}
          />
        )}
      </IonContent>
    </IonPage>
  );
};

export default Home;
