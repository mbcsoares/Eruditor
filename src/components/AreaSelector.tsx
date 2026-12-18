import React, { useState, useEffect } from 'react';
import {
  IonList,
  IonItem,
  IonLabel,
  IonRadio,
  IonRadioGroup,
  IonIcon,
  IonSearchbar,
  IonNote,
} from '@ionic/react';
import { folderOpenOutline, addCircleOutline } from 'ionicons/icons';
import { useAppContext } from '../contexts/AppContext';
import areaService from '../services/areaService';
import { Area } from '../models';
import './AreaSelector.css';

interface AreaSelectorProps {
  selectedAreaId: string | null;
  onSelect: (areaId: string | null) => void;
  onCreateNew: () => void;
  title?: string;
}

const AreaSelector: React.FC<AreaSelectorProps> = ({
  selectedAreaId,
  onSelect,
  onCreateNew,
  title = 'Área Principal',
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
    setAreas(userAreas);
    setFilteredAreas(userAreas);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (value.trim()) {
      setFilteredAreas(
        areas.filter((a) => a.name.toLowerCase().includes(value.toLowerCase()))
      );
    } else {
      setFilteredAreas(areas);
    }
  };

  const getSelectedArea = (): Area | null => {
    if (!selectedAreaId) return null;
    return areas.find((a) => a.id === selectedAreaId) || null;
  };

  const selectedArea = getSelectedArea();

  return (
    <div className="area-selector">
      <button
        className="area-selector-header"
        onClick={() => setIsExpanded(!isExpanded)}
        type="button"
      >
        <div className="area-selector-header-left">
          <div
            className="area-selector-dot"
            style={{
              backgroundColor: selectedArea
                ? selectedArea.colorHex
                : 'var(--eruditor-text-tertiary)',
            }}
          />
          <div>
            <IonLabel className="area-selector-title">{title}</IonLabel>
            <IonNote className="area-selector-value">
              {selectedArea ? selectedArea.name : 'Área Indefinida'}
            </IonNote>
          </div>
        </div>
        <IonIcon
          icon={folderOpenOutline}
          className={`area-selector-chevron ${isExpanded ? 'rotated' : ''}`}
        />
      </button>

      {isExpanded && (
        <div className="area-selector-body">
          <IonSearchbar
            value={searchTerm}
            onIonChange={(e) => handleSearch(e.detail.value || '')}
            placeholder="Buscar área..."
            debounce={200}
            className="area-selector-search"
          />

          <IonRadioGroup
            value={selectedAreaId}
            onIonChange={(e) => {
              onSelect(e.detail.value || null);
              setIsExpanded(false);
            }}
          >
            <IonList className="area-selector-list">
              <IonItem
                button
                detail={false}
                onClick={() => {
                  onSelect(null);
                  setIsExpanded(false);
                }}
                className={`area-selector-item ${!selectedAreaId ? 'selected' : ''}`}
              >
                <div
                  className="area-selector-dot"
                  style={{ backgroundColor: 'var(--eruditor-text-tertiary)' }}
                />
                <IonLabel>Área Indefinida</IonLabel>
                <IonRadio value={null as any} />
              </IonItem>

              {filteredAreas.map((area) => (
                <IonItem
                  key={area.id}
                  button
                  detail={false}
                  onClick={() => {
                    onSelect(area.id);
                    setIsExpanded(false);
                  }}
                  className={`area-selector-item ${selectedAreaId === area.id ? 'selected' : ''}`}
                >
                  <div
                    className="area-selector-dot"
                    style={{ backgroundColor: area.colorHex }}
                  />
                  <IonLabel>{area.name}</IonLabel>
                  <IonRadio value={area.id} />
                </IonItem>
              ))}
            </IonList>
          </IonRadioGroup>

          <button
            className="area-selector-create-btn"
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

export default AreaSelector;
