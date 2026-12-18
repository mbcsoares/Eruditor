import React, { useState, useEffect } from 'react';
import {
  IonChip,
  IonIcon,
  IonLabel,
  IonNote,
  IonSearchbar,
} from '@ionic/react';
import {
  folderOpenOutline,
  addCircleOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { useAppContext } from '../contexts/AppContext';
import areaService from '../services/areaService';
import { Area } from '../models';
import './SecondaryAreaSelector.css';

interface SecondaryAreaSelectorProps {
  selectedAreaIds: string[];
  mainAreaId: string | null;
  onToggle: (areaId: string) => void;
  onCreateNew: () => void;
}

const SecondaryAreaSelector: React.FC<SecondaryAreaSelectorProps> = ({
  selectedAreaIds,
  mainAreaId,
  onToggle,
  onCreateNew,
}) => {
  const { currentUser } = useAppContext();
  const [areas, setAreas] = useState<Area[]>([]);
  const [filteredAreas, setFilteredAreas] = useState<Area[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadAreas();
    }
  }, [currentUser]);

  const loadAreas = async () => {
    if (!currentUser) return;
    const userAreas = await areaService.findByUser(currentUser.id);
    const sorted = userAreas.sort((a, b) => a.name.localeCompare(b.name));
    setAreas(sorted);
    applySearch(sorted, searchTerm);
  };

  const applySearch = (areaList: Area[], term: string) => {
    const available = areaList.filter((a) => a.id !== mainAreaId);

    if (!term.trim()) {
      setFilteredAreas(available);
    } else {
      setFilteredAreas(
        available.filter((a) => a.name.toLowerCase().includes(term.toLowerCase()))
      );
    }
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    applySearch(areas, value);
  };

  const isSelected = (areaId: string): boolean => {
    return selectedAreaIds.includes(areaId);
  };

  const getSelectedAreas = (): Area[] => {
    return areas.filter((a) => selectedAreaIds.includes(a.id));
  };

  const selectedAreas = getSelectedAreas();

  return (
    <div className="secondary-area-selector">
      <button
        className="secondary-area-header"
        onClick={() => setIsExpanded(!isExpanded)}
        type="button"
      >
        <div className="secondary-area-header-left">
          <IonIcon icon={folderOpenOutline} className="secondary-area-header-icon" />
          <div>
            <IonLabel className="secondary-area-title">Áreas Secundárias</IonLabel>
            <IonNote className="secondary-area-value">
              {selectedAreas.length > 0
                ? `${selectedAreas.length} área(s) selecionada(s)`
                : 'Nenhuma área secundária'}
            </IonNote>
          </div>
        </div>
        <IonIcon
          icon={addCircleOutline}
          className={`secondary-area-chevron ${isExpanded ? 'rotated' : ''}`}
        />
      </button>

      {selectedAreas.length > 0 && (
        <div className="secondary-area-chips">
          {selectedAreas.map((area) => (
            <IonChip
              key={area.id}
              className="secondary-area-chip"
              style={{
                '--background': area.colorHex + '22',
                '--color': area.colorHex,
                borderColor: area.colorHex,
              }}
              onClick={() => onToggle(area.id)}
            >
              <IonLabel>{area.name}</IonLabel>
              <IonIcon icon={closeCircleOutline} />
            </IonChip>
          ))}
        </div>
      )}

      {isExpanded && (
        <div className="secondary-area-body">
          <IonSearchbar
            value={searchTerm}
            onIonInput={(e) => handleSearch(e.detail.value || '')}
            placeholder="Buscar área..."
            debounce={200}
            className="secondary-area-search"
          />

          <div className="secondary-area-grid">
            {filteredAreas.length > 0 ? (
              filteredAreas.map((area) => (
                <IonChip
                  key={area.id}
                  outline={!isSelected(area.id)}
                  className={`secondary-area-option ${isSelected(area.id) ? 'selected' : ''}`}
                  style={{
                    '--background': isSelected(area.id) ? area.colorHex : 'transparent',
                    '--color': isSelected(area.id) ? 'white' : area.colorHex,
                    borderColor: area.colorHex,
                  }}
                  onClick={() => onToggle(area.id)}
                >
                  {area.name}
                </IonChip>
              ))
            ) : (
              <p className="secondary-area-empty">
                {searchTerm ? 'Nenhuma área encontrada' : 'Todas as áreas já foram selecionadas'}
              </p>
            )}
          </div>

          <button
            className="secondary-area-create-btn"
            onClick={() => {
              onCreateNew();
              setIsExpanded(false);
            }}
            type="button"
          >
            <IonIcon icon={addCircleOutline} />
            <span>Criar Nova Área</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default SecondaryAreaSelector;
