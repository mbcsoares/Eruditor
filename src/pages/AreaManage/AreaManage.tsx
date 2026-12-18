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
  IonAlert,
  IonToast,
  IonModal,
  IonInput,
  IonSearchbar,
  IonRefresher,
  IonRefresherContent,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  arrowBackOutline,
  addOutline,
  createOutline,
  trashOutline,
  colorPaletteOutline,
  folderOpenOutline,
  checkmarkOutline,
  closeOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import areaService from '../../services/areaService';
import logService from '../../services/logService';
import { Area } from '../../models';
import { getNextColor } from '../../utils/helpers';
import './AreaManage.css';

const SYSTEM_COLORS = [
  '#00A86B',
  '#00CED1',
  '#FF00FF',
  '#FFD700',
  '#808080',
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#FFEAA7',
  '#DDA0DD',
  '#98D8C8',
];

const AreaManage: React.FC = () => {
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [areas, setAreas] = useState<Area[]>([]);
  const [filteredAreas, setFilteredAreas] = useState<Area[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cardCounts, setCardCounts] = useState<Record<string, number>>({});

  const [showModal, setShowModal] = useState(false);
  const [editingArea, setEditingArea] = useState<Area | null>(null);
  const [modalName, setModalName] = useState('');
  const [modalColor, setModalColor] = useState('');
  const [modalNameError, setModalNameError] = useState('');

  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [deletingArea, setDeletingArea] = useState<Area | null>(null);
  const [deleteCardCount, setDeleteCardCount] = useState(0);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState('success');

  useIonViewWillEnter(() => {
    loadAreas();
  });

  const loadAreas = async () => {
    if (!currentUser) return;

    const userAreas = await areaService.findByUser(currentUser.id);
    const sorted = userAreas.sort((a, b) => a.name.localeCompare(b.name));
    setAreas(sorted);
    applySearch(sorted, searchTerm);

    const counts: Record<string, number> = {};
    for (const area of sorted) {
      counts[area.id] = await areaService.countCardsInArea(area.id);
    }
    setCardCounts(counts);
  };

  const applySearch = (areaList: Area[], term: string) => {
    if (!term.trim()) {
      setFilteredAreas(areaList);
    } else {
      setFilteredAreas(
        areaList.filter((a) => a.name.toLowerCase().includes(term.toLowerCase()))
      );
    }
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    applySearch(areas, value);
  };

  const handleRefresh = async (event: CustomEvent) => {
    await loadAreas();
    (event.target as HTMLIonRefresherElement).complete();
  };

  const handleOpenCreate = () => {
    setEditingArea(null);
    setModalName('');
    setModalColor(getNextColor());
    setModalNameError('');
    setShowModal(true);
  };

  const handleOpenEdit = (area: Area) => {
    setEditingArea(area);
    setModalName(area.name);
    setModalColor(area.colorHex);
    setModalNameError('');
    setShowModal(true);
  };

  const handleSaveArea = async () => {
    if (!currentUser) return;

    if (!modalName.trim()) {
      setModalNameError('O nome da área é obrigatório');
      return;
    }
    if (modalName.trim().length < 2) {
      setModalNameError('O nome deve ter no mínimo 2 caracteres');
      return;
    }

    const duplicate = areas.find(
      (a) => a.name.toLowerCase() === modalName.trim().toLowerCase() && a.id !== editingArea?.id
    );
    if (duplicate) {
      setModalNameError('Já existe uma área com este nome');
      return;
    }

    try {
      if (editingArea) {
        await areaService.update(editingArea.id, modalName.trim(), modalColor);
        await logService.create({
          eventType: 'AREA_UPDATED',
          description: `Área "${modalName.trim()}" atualizada`,
          userId: currentUser.id,
        });
        setToastMessage('Área atualizada com sucesso!');
      } else {
        const newArea = await areaService.create(modalName.trim(), currentUser.id);
        await areaService.update(newArea.id, newArea.name, modalColor);
        await logService.create({
          eventType: 'AREA_CREATED',
          description: `Área "${modalName.trim()}" criada`,
          userId: currentUser.id,
        });
        setToastMessage('Área criada com sucesso!');
      }

      setToastColor('success');
      setShowToast(true);
      setShowModal(false);
      await loadAreas();
    } catch (error) {
      console.error('Erro ao salvar área:', error);
      setToastMessage('Erro ao salvar área');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleOpenDelete = async (area: Area) => {
    const count = await areaService.countCardsInArea(area.id);
    setDeletingArea(area);
    setDeleteCardCount(count);
    setShowDeleteAlert(true);
  };

  const handleDeleteArea = async (deleteCards: boolean) => {
    if (!deletingArea || !currentUser) return;

    try {
      await areaService.delete(deletingArea.id, deleteCards);
      await logService.create({
        eventType: 'AREA_DELETED',
        description: `Área "${deletingArea.name}" excluída${deleteCards ? ' (com cartões)' : ''}`,
        userId: currentUser.id,
      });
      setToastMessage('Área excluída com sucesso!');
      setToastColor('success');
      setShowToast(true);
      await loadAreas();
    } catch (error) {
      console.error('Erro ao excluir área:', error);
      setToastMessage('Erro ao excluir área');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const totalCards = Object.values(cardCounts).reduce((sum, count) => sum + count, 0);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>Minhas Áreas</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={handleOpenCreate}>
              <IonIcon icon={addOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="areamanage-summary">
          <div className="areamanage-summary-item">
            <span className="areamanage-summary-number">{areas.length}</span>
            <span className="areamanage-summary-label">áreas</span>
          </div>
          <div className="areamanage-summary-divider" />
          <div className="areamanage-summary-item">
            <span className="areamanage-summary-number">{totalCards}</span>
            <span className="areamanage-summary-label">cartões</span>
          </div>
        </div>

        <div className="areamanage-search-container">
          <IonSearchbar
            value={searchTerm}
            onIonInput={(e) => handleSearch(e.detail.value || '')}
            placeholder="Buscar área..."
            debounce={200}
            className="areamanage-searchbar"
          />
        </div>

        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {filteredAreas.length === 0 && (
          <div className="areamanage-empty">
            <div className="areamanage-empty-icon">
              <IonIcon icon={folderOpenOutline} />
            </div>
            <h3 className="areamanage-empty-title">
              {searchTerm ? 'Nenhuma área encontrada' : 'Nenhuma área criada'}
            </h3>
            <p className="areamanage-empty-text">
              {searchTerm
                ? 'Tente um termo de busca diferente.'
                : 'Crie áreas para classificar seus cartões.'}
            </p>
            {!searchTerm && (
              <button className="areamanage-create-btn" onClick={handleOpenCreate}>
                <IonIcon icon={addOutline} />
                Criar Primeira Área
              </button>
            )}
          </div>
        )}

        {filteredAreas.length > 0 && (
          <IonList className="areamanage-list">
            {filteredAreas.map((area) => (
              <IonItem key={area.id} className="areamanage-item" button detail={false}>
                <div
                  className="areamanage-color-dot"
                  style={{ backgroundColor: area.colorHex }}
                  slot="start"
                />

                <IonLabel>
                  <h3 className="areamanage-item-name">{area.name}</h3>
                  <IonNote className="areamanage-item-count">
                    {cardCounts[area.id] || 0} cartão{(cardCounts[area.id] || 0) !== 1 ? 's' : ''}
                  </IonNote>
                </IonLabel>

                <div className="areamanage-item-actions">
                  <IonButton
                    fill="clear"
                    size="small"
                    onClick={() => handleOpenEdit(area)}
                  >
                    <IonIcon icon={createOutline} slot="icon-only" />
                  </IonButton>
                  <IonButton
                    fill="clear"
                    size="small"
                    color="danger"
                    onClick={() => handleOpenDelete(area)}
                  >
                    <IonIcon icon={trashOutline} slot="icon-only" />
                  </IonButton>
                </div>
              </IonItem>
            ))}
          </IonList>
        )}
      </IonContent>

      {/* ─── CORREÇÃO: modal com altura explícita via CSS variable ─── */}
      <IonModal
        isOpen={showModal}
        onDidDismiss={() => setShowModal(false)}
        className="areamanage-modal"
        keepContentsMounted={false}
        // Força o modal a ocupar a tela toda (sem breakpoints = sheet colapsado)
        style={
          {
            '--height': '100%',
            '--border-radius': '0',
          } as React.CSSProperties
        }
      >
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setShowModal(false)}>
                <IonIcon icon={closeOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
            <IonTitle>{editingArea ? 'Editar Área' : 'Nova Área'}</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={handleSaveArea} strong>
                <IonIcon icon={checkmarkOutline} slot="icon-only" />
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>

        {/* scrollY garante que o IonContent ocupe a altura restante corretamente */}
        <IonContent className="ion-padding" scrollY={true}>
          <div className="areamanage-modal-form">
            <div className="areamanage-modal-field">
              <label className="areamanage-modal-label">Nome da Área</label>
              <IonInput
                value={modalName}
                onIonInput={(e) => {
                  setModalName(e.detail.value || '');
                  setModalNameError('');
                }}
                placeholder="Ex: Filosofia, História..."
                className={`areamanage-modal-input ${modalNameError ? 'areamanage-input-error' : ''}`}
                maxlength={50}
              />
              {modalNameError && (
                <p className="areamanage-error-text">{modalNameError}</p>
              )}
            </div>

            <div className="areamanage-modal-field">
              <label className="areamanage-modal-label">
                <IonIcon icon={colorPaletteOutline} />
                Cor
              </label>
              <div className="areamanage-color-grid">
                {SYSTEM_COLORS.map((color) => (
                  <button
                    key={color}
                    className={`areamanage-color-option ${modalColor === color ? 'selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setModalColor(color)}
                    type="button"
                  />
                ))}
              </div>
            </div>

            <div className="areamanage-modal-field">
              <label className="areamanage-modal-label">Preview</label>
              <div className="areamanage-preview">
                <div
                  className="areamanage-preview-dot"
                  style={{ backgroundColor: modalColor }}
                />
                <span className="areamanage-preview-name">
                  {modalName || 'Nome da área'}
                </span>
              </div>
            </div>
          </div>
        </IonContent>
      </IonModal>

      <IonAlert
        isOpen={showDeleteAlert}
        onDidDismiss={() => setShowDeleteAlert(false)}
        header="Excluir Área"
        message={
          deleteCardCount > 0
            ? `A área "${deletingArea?.name}" possui ${deleteCardCount} cartão(ões). Deseja excluir apenas a área e manter os cartões (ficarão como "Área Indefinida") ou excluir tudo?`
            : `Tem certeza que deseja excluir a área "${deletingArea?.name}"?`
        }
        buttons={
          deleteCardCount > 0
            ? [
                {
                  text: 'Cancelar',
                  role: 'cancel',
                  cssClass: 'secondary',
                },
                {
                  text: 'Manter Cartões',
                  handler: () => handleDeleteArea(false),
                },
                {
                  text: 'Excluir Tudo',
                  role: 'destructive',
                  cssClass: 'danger',
                  handler: () => handleDeleteArea(true),
                },
              ]
            : [
                {
                  text: 'Cancelar',
                  role: 'cancel',
                  cssClass: 'secondary',
                },
                {
                  text: 'Excluir',
                  role: 'destructive',
                  cssClass: 'danger',
                  handler: () => handleDeleteArea(true),
                },
              ]
        }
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

export default AreaManage;