import React, { useState } from 'react';
import {
  IonList,
  IonItem,
  IonLabel,
  IonIcon,
  IonChip,
  IonSearchbar,
  IonNote,
} from '@ionic/react';
import { linkOutline, closeCircleOutline, addCircleOutline } from 'ionicons/icons';
import { useAppContext } from '../contexts/AppContext';
import connectionService from '../services/connectionService';
import areaService from '../services/areaService';
import { Card, Area } from '../models';
import './ConnectionSearch.css';

interface ConnectionSearchProps {
  selectedConnections: Card[];
  onAddConnection: (card: Card) => void;
  onRemoveConnection: (cardId: string) => void;
  excludeCardId?: string;
}

const ConnectionSearch: React.FC<ConnectionSearchProps> = ({
  selectedConnections,
  onAddConnection,
  onRemoveConnection,
  excludeCardId,
}) => {
  const { currentUser } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<Card[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSearch = async (value: string) => {
    setSearchTerm(value);
    if (value.trim().length >= 2 && currentUser) {
      const results = await connectionService.searchCardsForConnection(
        currentUser.id,
        value,
        excludeCardId
      );
      const selectedIds = selectedConnections.map((c) => c.id);
      setSuggestions(results.filter((c) => !selectedIds.includes(c.id)));

      const userAreas = await areaService.findByUser(currentUser.id);
      setAreas(userAreas);
    } else {
      setSuggestions([]);
    }
  };

  const getAreaName = (areaId: string | null): string => {
    if (!areaId) return 'Área Indefinida';
    const area = areas.find((a) => a.id === areaId);
    return area ? area.name : 'Área Indefinida';
  };

  return (
    <div className="connection-search">
      <button
        className="connection-search-header"
        onClick={() => setIsExpanded(!isExpanded)}
        type="button"
      >
        <div className="connection-search-header-left">
          <IonIcon icon={linkOutline} className="connection-search-header-icon" />
          <div>
            <IonLabel className="connection-search-title">Conexões</IonLabel>
            <IonNote className="connection-search-value">
              {selectedConnections.length > 0
                ? `${selectedConnections.length} cartão(ões) conectado(s)`
                : 'Nenhuma conexão'}
            </IonNote>
          </div>
        </div>
        <IonIcon
          icon={addCircleOutline}
          className={`connection-search-chevron ${isExpanded ? 'rotated' : ''}`}
        />
      </button>

      {selectedConnections.length > 0 && (
        <div className="connection-search-chips">
          {selectedConnections.map((card) => (
            <IonChip
              key={card.id}
              className="connection-chip"
              onClick={() => onRemoveConnection(card.id)}
            >
              <IonLabel>{card.title}</IonLabel>
              <IonIcon icon={closeCircleOutline} />
            </IonChip>
          ))}
        </div>
      )}

      {isExpanded && (
        <div className="connection-search-body">
          <IonSearchbar
            value={searchTerm}
            onIonChange={(e) => handleSearch(e.detail.value || '')}
            placeholder="Buscar cartão para conectar..."
            debounce={300}
            className="connection-search-input"
          />

          {suggestions.length > 0 && (
            <IonList className="connection-suggestions-list">
              {suggestions.map((card) => (
                <IonItem
                  key={card.id}
                  button
                  detail={false}
                  onClick={() => {
                    onAddConnection(card);
                    setSearchTerm('');
                    setSuggestions([]);
                  }}
                  className="connection-suggestion-item"
                >
                  <IonLabel>
                    <span className="connection-suggestion-title">{card.title}</span>
                    <IonNote className="connection-suggestion-area">
                      {getAreaName(card.mainAreaId)}
                    </IonNote>
                  </IonLabel>
                  <IonIcon icon={addCircleOutline} color="success" />
                </IonItem>
              ))}
            </IonList>
          )}

          {searchTerm.length >= 2 && suggestions.length === 0 && (
            <p className="connection-search-empty">
              Nenhum cartão encontrado para "{searchTerm}"
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default ConnectionSearch;
