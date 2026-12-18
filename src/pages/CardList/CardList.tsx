import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonMenuButton,
  IonSearchbar,
  IonList,
  IonItem,
  IonLabel,
  IonNote,
  IonIcon,
  IonBadge,
  IonRefresher,
  IonRefresherContent,
  IonSkeletonText,
  IonChip,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  chevronForwardOutline,
  documentTextOutline,
  folderOpenOutline,
  linkOutline,
  add,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import cardService from '../../services/cardService';
import areaService from '../../services/areaService';
import connectionService from '../../services/connectionService';
import { Card, Area } from '../../models';
import { formatDate } from '../../utils/helpers';
import './CardList.css';

const CardList: React.FC = () => {
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [cards, setCards] = useState<Card[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [filteredCards, setFilteredCards] = useState<Card[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionCounts, setConnectionCounts] = useState<Record<string, number>>({});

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

      const sortedCards = userCards.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setCards(sortedCards);
      setAreas(userAreas);
      applyFilters(sortedCards, searchTerm, selectedAreaId);

      const counts: Record<string, number> = {};
      for (const card of sortedCards) {
        const connections = await connectionService.getConnectionsForCard(card.id);
        counts[card.id] = connections.length;
      }
      setConnectionCounts(counts);
    } catch (error) {
      console.error('Erro ao carregar cartões:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = (cardList: Card[], search: string, areaId: string | null) => {
    let result = [...cardList];

    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter(
        (card) =>
          card.title.toLowerCase().includes(term) ||
          card.content.toLowerCase().includes(term) ||
          (card.referenceInfo && card.referenceInfo.toLowerCase().includes(term))
      );
    }

    if (areaId) {
      result = result.filter((card) => card.mainAreaId === areaId);
    }

    setFilteredCards(result);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    applyFilters(cards, value, selectedAreaId);
  };

  const handleAreaFilter = (areaId: string | null) => {
    const newAreaId = selectedAreaId === areaId ? null : areaId;
    setSelectedAreaId(newAreaId);
    applyFilters(cards, searchTerm, newAreaId);
  };

  const handleCardClick = (cardId: string) => {
    history.push(`/tabs/card-detail/${cardId}`);
  };

  const handleRefresh = async (event: CustomEvent) => {
    await loadData();
    (event.target as HTMLIonRefresherElement).complete();
  };

  const getAreaName = (areaId: string | null): string => {
    if (!areaId) return 'Área Indefinida';
    const area = areas.find((a) => a.id === areaId);
    return area ? area.name : 'Área Indefinida';
  };

  const getAreaColor = (areaId: string | null): string => {
    if (!areaId) return 'var(--eruditor-text-tertiary)';
    const area = areas.find((a) => a.id === areaId);
    return area ? area.colorHex : 'var(--eruditor-text-tertiary)';
  };

  const getContentPreview = (content: string, maxLength: number = 120): string => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength).trim() + '...';
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonMenuButton slot="start" />
          <IonTitle>Meus Cartões</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="cardlist-search-container">
          <IonSearchbar
            value={searchTerm}
            onIonChange={(e) => handleSearch(e.detail.value || '')}
            placeholder="Buscar por título, conteúdo ou referência..."
            debounce={300}
            animated
            showClearButton="focus"
            className="cardlist-searchbar"
          />
        </div>

        {areas.length > 0 && (
          <div className="cardlist-chips-container">
            <IonChip
              outline={selectedAreaId !== null}
              color={selectedAreaId === null ? 'primary' : 'medium'}
              onClick={() => handleAreaFilter(null)}
              className="cardlist-chip"
            >
              Todas
            </IonChip>
            {areas.map((area) => (
              <IonChip
                key={area.id}
                outline={selectedAreaId !== area.id}
                style={{
                  '--background': selectedAreaId === area.id ? area.colorHex : 'transparent',
                  '--color': selectedAreaId === area.id ? 'white' : area.colorHex,
                  borderColor: area.colorHex,
                } as React.CSSProperties}
                onClick={() => handleAreaFilter(area.id)}
                className="cardlist-chip"
              >
                {area.name}
              </IonChip>
            ))}
          </div>
        )}

        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {isLoading && (
          <div className="cardlist-skeleton-container">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="cardlist-skeleton-item">
                <IonSkeletonText animated style={{ width: '70%', height: 20 }} />
                <IonSkeletonText animated style={{ width: '90%', height: 16 }} />
                <IonSkeletonText animated style={{ width: '40%', height: 14 }} />
              </div>
            ))}
          </div>
        )}

        {!isLoading && filteredCards.length === 0 && (
          <div className="cardlist-empty">
            <div className="cardlist-empty-icon">
              <IonIcon icon={documentTextOutline} />
            </div>
            <h3 className="cardlist-empty-title">
              {searchTerm || selectedAreaId
                ? 'Nenhum cartão encontrado'
                : 'Nenhum cartão criado'}
            </h3>
            <p className="cardlist-empty-text">
              {searchTerm || selectedAreaId
                ? 'Tente ajustar os filtros de busca ou área.'
                : 'Toque no botão "+" para criar seu primeiro cartão.'}
            </p>
            {(searchTerm || selectedAreaId) && (
              <button
                className="cardlist-clear-filter"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedAreaId(null);
                  applyFilters(cards, '', null);
                }}
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}

        {!isLoading && filteredCards.length > 0 && (
          <IonList className="cardlist-list">
            {filteredCards.map((card) => (
              <IonItem
                key={card.id}
                button
                detail={false}
                onClick={() => handleCardClick(card.id)}
                className="cardlist-item"
              >
                <div
                  className="cardlist-color-indicator"
                  style={{ backgroundColor: getAreaColor(card.mainAreaId) }}
                />

                <div className="cardlist-item-content">
                  <div className="cardlist-item-header">
                    <IonLabel className="cardlist-item-title">
                      {card.title}
                    </IonLabel>
                    {connectionCounts[card.id] > 0 && (
                      <div className="cardlist-connection-badge">
                        <IonIcon icon={linkOutline} />
                        <span>{connectionCounts[card.id]}</span>
                      </div>
                    )}
                  </div>

                  <p className="cardlist-item-preview">
                    {getContentPreview(card.content)}
                  </p>

                  <div className="cardlist-item-meta">
                    <IonBadge
                      style={{
                        background: getAreaColor(card.mainAreaId),
                        color: 'white',
                        fontSize: 11,
                        fontWeight: 500,
                        padding: '3px 8px',
                        borderRadius: 4,
                      }}
                    >
                      {getAreaName(card.mainAreaId)}
                    </IonBadge>
                    <IonNote className="cardlist-item-date">
                      {formatDate(card.createdAt, 'dd MMM yyyy')}
                    </IonNote>
                  </div>
                </div>

                <IonIcon
                  icon={chevronForwardOutline}
                  className="cardlist-item-chevron"
                />
              </IonItem>
            ))}
          </IonList>
        )}

        {!isLoading && filteredCards.length > 0 && (
          <div className="cardlist-count">
            {filteredCards.length} cartão{filteredCards.length !== 1 ? 's' : ''}
            {selectedAreaId && ` · ${getAreaName(selectedAreaId)}`}
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default CardList;
