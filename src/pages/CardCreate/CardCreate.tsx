import React, { useState, useEffect } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonInput,
  IonTextarea,
  IonToast,
  IonFooter,
  IonImg,
  IonActionSheet,
} from '@ionic/react';
import {
  arrowBackOutline,
  checkmarkOutline,
  cameraOutline,
  imageOutline,
  trashOutline,
  closeOutline,
} from 'ionicons/icons';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { useAppContext } from '../../contexts/AppContext';
import cardService from '../../services/cardService';
import connectionService from '../../services/connectionService';
import logService from '../../services/logService';
import { Card } from '../../models';
import AreaSelector from '../../components/AreaSelector';
import SecondaryAreaSelector from '../../components/SecondaryAreaSelector';
import ConnectionSearch from '../../components/ConnectionSearch';
import ReminderSelector from '../../components/ReminderSelector';
import notificationService from '../../services/notificationService';
import { saveImage, hasCameraSupport, loadImageAsBase64 } from '../../utils/imageHelper';
import './CardCreate.css';

const CardCreate: React.FC = () => {
  const history = useHistory();
  const location = useLocation();
  const { currentUser } = useAppContext();

  const queryParams = new URLSearchParams(location.search);
  const editCardId = queryParams.get('edit');
  const isEditMode = !!editCardId;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [referenceInfo, setReferenceInfo] = useState('');
  const [mainAreaId, setMainAreaId] = useState<string | null>(null);
  const [secondaryAreaIds, setSecondaryAreaIds] = useState<string[]>([]);
  const [scheduledFor, setScheduledFor] = useState<string | null>(null);
  const [selectedConnections, setSelectedConnections] = useState<Card[]>([]);

  const [imagePath, setImagePath] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showActionSheet, setShowActionSheet] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState('success');

  const [titleError, setTitleError] = useState('');
  const [contentError, setContentError] = useState('');

  useEffect(() => {
    if (isEditMode && editCardId) {
      loadCardForEditing(editCardId);
    }
  }, [editCardId]);

  const loadCardForEditing = async (cardId: string) => {
    try {
      const details = await cardService.getCardWithDetails(cardId);
      if (details) {
        setTitle(details.card.title);
        setContent(details.card.content);
        setReferenceInfo(details.card.referenceInfo || '');
        setMainAreaId(details.card.mainAreaId);
        setImagePath(details.card.imagePath);

        if (details.card.imagePath) {
          try {
            const base64 = await loadImageAsBase64(details.card.imagePath);
            setImagePreview(base64);
          } catch {
          }
        }

        setSelectedConnections(details.connectedCards);

        const secondaryAreas = await cardService.getSecondaryAreas(cardId);
        setSecondaryAreaIds(secondaryAreas.map((a) => a.id));

        if (currentUser) {
          const existingReminders = await notificationService.findByUser(currentUser.id);
          const cardReminder = existingReminders.find(
          (n) => n.type === 'REMINDER' && n.relatedCardId === cardId
        );
        setScheduledFor(cardReminder?.scheduledFor || null);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar cartão para edição:', error);
      setToastMessage('Erro ao carregar dados do cartão');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const validateForm = (): boolean => {
    let isValid = true;
    setTitleError('');
    setContentError('');

    if (!title.trim()) {
      setTitleError('O título é obrigatório');
      isValid = false;
    } else if (title.trim().length < 2) {
      setTitleError('O título deve ter no mínimo 2 caracteres');
      isValid = false;
    }

    if (!content.trim()) {
      setContentError('O conteúdo é obrigatório');
      isValid = false;
    } else if (content.trim().length < 5) {
      setContentError('O conteúdo deve ter no mínimo 5 caracteres');
      isValid = false;
    }

    return isValid;
  };

  const handleTakePhoto = async () => {
    setShowActionSheet(false);
    try {
      const photo: Photo = await Camera.getPhoto({
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        quality: 85,
        allowEditing: false,
        width: 1200,
        height: 1200,
      });

      if (photo.base64String) {
        const savedPath = await saveImage(photo.base64String, `photo_${Date.now()}.jpeg`);
        setImagePath(savedPath);
        setImagePreview(`data:image/jpeg;base64,${photo.base64String}`);
      }
    } catch (error: any) {
      if (error.message && !error.message.includes('cancel')) {
        console.error('Erro ao tirar foto:', error);
        setToastMessage('Erro ao acessar a câmera. Verifique as permissões.');
        setToastColor('danger');
        setShowToast(true);
      }
    }
  };

  const handlePickFromGallery = async () => {
    setShowActionSheet(false);
    try {
      const photo: Photo = await Camera.getPhoto({
        resultType: CameraResultType.Base64,
        source: CameraSource.Photos,
        quality: 85,
        allowEditing: false,
        width: 1200,
        height: 1200,
      });

      if (photo.base64String) {
        const savedPath = await saveImage(photo.base64String, `image_${Date.now()}.jpeg`);
        setImagePath(savedPath);
        setImagePreview(`data:image/jpeg;base64,${photo.base64String}`);
      }
    } catch (error: any) {
      if (error.message && !error.message.includes('cancel')) {
        console.error('Erro ao selecionar imagem:', error);
        setToastMessage('Erro ao acessar a galeria. Verifique as permissões.');
        setToastColor('danger');
        setShowToast(true);
      }
    }
  };

  const handleRemoveImage = () => {
    setImagePath(null);
    setImagePreview(null);
  };

  const handleOpenImageOptions = () => {
    if (imagePreview) {
      handleRemoveImage();
    } else {
      setShowActionSheet(true);
    }
  };

  const handleSave = async () => {
    if (!currentUser || !validateForm()) return;

    setIsSubmitting(true);
    try {
      if (isEditMode && editCardId) {
        await cardService.update(editCardId, {
          title: title.trim(),
          content: content.trim(),
          referenceInfo: referenceInfo.trim() || null,
          mainAreaId: mainAreaId,
          imagePath: imagePath,
        });

        await cardService.updateSecondaryAreas(editCardId, secondaryAreaIds);

        const existingConnections = await connectionService.getConnectionsForCard(editCardId);
        for (const conn of existingConnections) {
          await connectionService.disconnect(conn.id);
        }
        for (const connectedCard of selectedConnections) {
          await connectionService.connect(editCardId, connectedCard.id, currentUser.id);
        }

        const allNotifications = await notificationService.findByUser(currentUser.id);
        const existingReminders = allNotifications.filter(
          (n) => n.type === 'REMINDER' && n.relatedCardId === editCardId
        );
        for (const reminder of existingReminders) {
          await notificationService.delete(reminder.id);
        }

        if (scheduledFor && scheduledFor !== '') {
          await notificationService.create({
            type: 'REMINDER',
            title: `Revisar: ${title.trim()}`,
            message: `Hora de revisar o cartão "${title.trim()}"`,
            relatedCardId: editCardId,
            scheduledFor: scheduledFor,
            userId: currentUser.id,
          });
        }

        await logService.create({
          eventType: 'CARD_UPDATED',
          description: `Cartão "${title.trim()}" atualizado`,
          details: JSON.stringify({ cardId: editCardId }),
          userId: currentUser.id,
        });

        setToastMessage('Cartão atualizado com sucesso!');
      } else {
        const newCard = await cardService.create({
          title: title.trim(),
          content: content.trim(),
          referenceInfo: referenceInfo.trim() || null,
          mainAreaId: mainAreaId,
          imagePath: imagePath,
          secondaryAreaIds: secondaryAreaIds,
          userId: currentUser.id,
        });

        for (const connectedCard of selectedConnections) {
          await connectionService.connect(newCard.id, connectedCard.id, currentUser.id);
        }

        if (scheduledFor && scheduledFor !== '') {
          await notificationService.create({
            type: 'REMINDER',
            title: `Revisar: ${title.trim()}`,
            message: `Hora de revisar o cartão "${title.trim()}"`,
            relatedCardId: newCard.id,
            scheduledFor: scheduledFor,
            userId: currentUser.id,
          });
        }

        await logService.create({
          eventType: 'CARD_CREATED',
          description: `Cartão "${newCard.title}" criado`,
          details: JSON.stringify({
            cardId: newCard.id,
            connections: selectedConnections.length,
            hasImage: !!imagePath,
          }),
          userId: currentUser.id,
        });

        setToastMessage('Cartão salvo com sucesso!');
      }

      setToastColor('success');
      setShowToast(true);

      setTimeout(() => {
        history.goBack();
      }, 600);
    } catch (error) {
      console.error('Erro ao salvar cartão:', error);
      setToastMessage('Erro ao salvar cartão. Tente novamente.');
      setToastColor('danger');
      setShowToast(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddConnection = (card: Card) => {
    if (!selectedConnections.find((c) => c.id === card.id)) {
      setSelectedConnections([...selectedConnections, card]);
    }
  };

  const handleRemoveConnection = (cardId: string) => {
    setSelectedConnections(selectedConnections.filter((c) => c.id !== cardId));
  };

  const handleCreateNewArea = () => {
    history.push('/tabs/areas');
  };

  const handleToggleSecondaryArea = (areaId: string) => {
    setSecondaryAreaIds((prev) => {
      if (prev.includes(areaId)) {
        return prev.filter((id) => id !== areaId);
      } else {
        return [...prev, areaId];
      }
    });
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>{isEditMode ? 'Editar Cartão' : 'Novo Cartão'}</IonTitle>
          <IonButtons slot="end">
            <IonButton
              onClick={handleSave}
              disabled={isSubmitting}
              strong
            >
              <IonIcon icon={checkmarkOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="cardcreate-form">
          <div className="cardcreate-field">
            <label className="cardcreate-label">Título *</label>
            <IonInput
              value={title}
              onIonChange={(e) => {
                setTitle(e.detail.value || '');
                setTitleError('');
              }}
              placeholder="Ex: O Iluminismo e a Razão"
              className={`cardcreate-input ${titleError ? 'cardcreate-input-error' : ''}`}
              maxlength={200}
              counter={true}
              counterFormatter={(inputLength, maxLength) => `${inputLength}/${maxLength}`}
            />
            {titleError && <p className="cardcreate-error-text">{titleError}</p>}
          </div>

          <div className="cardcreate-field">
            <label className="cardcreate-label">Conteúdo *</label>
            <IonTextarea
              value={content}
              onIonChange={(e) => {
                setContent(e.detail.value || '');
                setContentError('');
              }}
              placeholder="Escreva sua anotação aqui..."
              className={`cardcreate-textarea ${contentError ? 'cardcreate-input-error' : ''}`}
              rows={6}
              autoGrow
              maxlength={5000}
            />
            {contentError && <p className="cardcreate-error-text">{contentError}</p>}
          </div>

          <div className="cardcreate-field">
            <label className="cardcreate-label">Referência (opcional)</label>
            <IonInput
              value={referenceInfo}
              onIonChange={(e) => setReferenceInfo(e.detail.value || '')}
              placeholder="Ex: Livro: Crítica da Razão Pura - Kant"
              className="cardcreate-input"
              maxlength={300}
            />
          </div>

          <div className="cardcreate-field">
            <label className="cardcreate-label">Imagem (opcional)</label>

            {!imagePreview ? (
              <div className="cardcreate-image-actions">
                {hasCameraSupport() ? (
                  <button
                    className="cardcreate-image-btn"
                    type="button"
                    onClick={handleOpenImageOptions}
                  >
                    <IonIcon icon={cameraOutline} />
                    <span>Câmera</span>
                  </button>
                ) : (
                  <button
                    className="cardcreate-image-btn"
                    type="button"
                    onClick={handleOpenImageOptions}
                  >
                    <IonIcon icon={cameraOutline} />
                    <span>Câmera</span>
                  </button>
                )}
                <button
                  className="cardcreate-image-btn"
                  type="button"
                  onClick={handleOpenImageOptions}
                >
                  <IonIcon icon={imageOutline} />
                  <span>Galeria</span>
                </button>
              </div>
            ) : (
              <div className="cardcreate-image-preview">
                <IonImg
                  src={imagePreview}
                  alt="Preview da imagem"
                  className="cardcreate-preview-img"
                />
                <button
                  className="cardcreate-image-remove-btn"
                  onClick={handleRemoveImage}
                  type="button"
                >
                  <IonIcon icon={trashOutline} />
                  <span>Remover</span>
                </button>
              </div>
            )}

            {!hasCameraSupport() && (
              <p className="cardcreate-hint">
                No navegador, use o botão Galeria para selecionar uma imagem.
              </p>
            )}
          </div>

          <div className="cardcreate-field">
            <label className="cardcreate-label">Classificação</label>
            <AreaSelector
              selectedAreaId={mainAreaId}
              onSelect={setMainAreaId}
              onCreateNew={handleCreateNewArea}
              title="Área Principal"
            />
          </div>

          <div className="cardcreate-field">
            <SecondaryAreaSelector
              selectedAreaIds={secondaryAreaIds}
              mainAreaId={mainAreaId}
              onToggle={handleToggleSecondaryArea}
              onCreateNew={handleCreateNewArea}
            />
          </div>

          <div className="cardcreate-field">
            <ReminderSelector
              scheduledFor={scheduledFor}
              onChange={setScheduledFor}
            />
          </div>

          <div className="cardcreate-field">
            <ConnectionSearch
              selectedConnections={selectedConnections}
              onAddConnection={handleAddConnection}
              onRemoveConnection={handleRemoveConnection}
            />
          </div>
        </div>
      </IonContent>

      <IonActionSheet
        isOpen={showActionSheet}
        onDidDismiss={() => setShowActionSheet(false)}
        header="Selecionar Imagem"
        buttons={[
          {
            text: 'Tirar Foto',
            icon: cameraOutline,
            handler: handleTakePhoto,
          },
          {
            text: 'Escolher da Galeria',
            icon: imageOutline,
            handler: handlePickFromGallery,
          },
          {
            text: 'Cancelar',
            icon: closeOutline,
            role: 'cancel',
          },
        ]}
      />

      <IonFooter>
        <div className="cardcreate-footer">
          <button
            className="cardcreate-save-btn"
            onClick={handleSave}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="cardcreate-spinner" />
                Salvando...
              </>
            ) : (
              <>
                <IonIcon icon={checkmarkOutline} />
                Salvar Cartão
              </>
            )}
          </button>
        </div>
      </IonFooter>

      <IonToast
        isOpen={showToast}
        onDidDismiss={() => setShowToast(false)}
        message={toastMessage}
        duration={2000}
        color={toastColor}
        position="bottom"
        buttons={[
          {
            text: 'OK',
            role: 'cancel',
          },
        ]}
      />
    </IonPage>
  );
};

export default CardCreate;
