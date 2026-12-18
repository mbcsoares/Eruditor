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
  IonChip,
  IonBadge,
  IonAlert,
  IonToast,
  IonRefresher,
  IonRefresherContent,
  IonSkeletonText,
  IonThumbnail,
  IonImg,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  arrowBackOutline,
  searchOutline,
  bookOutline,
  videocamOutline,
  documentTextOutline,
  trashOutline,
  addCircleOutline,
  timeOutline,
  personOutline,
  cloudDownloadOutline,
  checkmarkCircleOutline,
} from 'ionicons/icons';
import { useAppContext } from '../../contexts/AppContext';
import recommendationEngine from '../../services/recommendationEngine';
import recommendationService from '../../services/recommendationService';
import cardService from '../../services/cardService';
import logService from '../../services/logService';
import { Recommendation, ContentType } from '../../models';
import { formatRelativeTime } from '../../utils/helpers';
import RecommendationDetailModal from '../../components/RecommendationDetailModal';
import './Recommendations.css';

const TYPE_CONFIG: Record<ContentType, { icon: string; color: string; label: string }> = {
  book: { icon: bookOutline, color: 'var(--eruditor-accent-primary)', label: 'Livro' },
  movie: { icon: videocamOutline, color: 'var(--eruditor-accent-magenta)', label: 'Filme' },
  article: { icon: documentTextOutline, color: 'var(--eruditor-accent-dourado)', label: 'Artigo' },
};

const Recommendations: React.FC = () => {
  const history = useHistory();
  const { currentUser } = useAppContext();

  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [filteredRecs, setFilteredRecs] = useState<Recommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ContentType | null>(null);

  const [showClearAlert, setShowClearAlert] = useState(false);

  const [selectedRec, setSelectedRec] = useState<Recommendation | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState('success');

  useIonViewWillEnter(() => {
    loadRecommendations();
  });

  const loadRecommendations = async () => {
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const data = await recommendationService.findByUser(currentUser.id);
      setRecommendations(data);
      applyFilter(data, activeFilter);
    } catch (error) {
      console.error('Erro ao carregar recomendações:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilter = (data: Recommendation[], filter: ContentType | null) => {
    if (!filter) {
      setFilteredRecs(data);
    } else {
      setFilteredRecs(data.filter((r) => r.contentType === filter));
    }
  };

  const handleFilter = (filter: ContentType | null) => {
    const newFilter = activeFilter === filter ? null : filter;
    setActiveFilter(newFilter);
    applyFilter(recommendations, newFilter);
  };

  const handleRefresh = async (event: CustomEvent) => {
    await loadRecommendations();
    (event.target as HTMLIonRefresherElement).complete();
  };

  const handleSearchNew = async () => {
    if (!currentUser || isSearching) return;

    setIsSearching(true);
    try {
      const preferences = await recommendationEngine.collectPreferences(currentUser.id);
      const results = await recommendationEngine.fetchRecommendations(currentUser.id);
      const savedCount = await recommendationEngine.saveRecommendations(currentUser.id, results, preferences);

      await logService.create({
        eventType: 'RECOMMENDATION_CONVERTED',
        description: `${savedCount} novas recomendações encontradas`,
        userId: currentUser.id,
      });

      setToastMessage(`${savedCount} novas recomendações encontradas!`);
      setToastColor('success');
      setShowToast(true);

      await loadRecommendations();
    } catch (error) {
      console.error('Erro ao buscar recomendações:', error);
      setToastMessage('Erro ao buscar recomendações');
      setToastColor('danger');
      setShowToast(true);
    } finally {
      setIsSearching(false);
    }
  };

  const handleConvertToCard = async (rec: Recommendation) => {
    if (!currentUser) return;

    try {
      let areaName = '';
      if (rec.contentType === 'book') areaName = 'Literatura';
      else if (rec.contentType === 'movie') areaName = 'Cinema';
      else areaName = 'Ciência';

      let areaId: string | null = null;
      const userAreas = await import('../../services/areaService').then((m) =>
        m.default.findByUser(currentUser.id)
      );
      const matchingArea = userAreas.find(
        (a) => a.name.toLowerCase() === areaName.toLowerCase()
      );
      if (matchingArea) {
        areaId = matchingArea.id;
      }

      await cardService.create({
        title: rec.title,
        content: `${rec.description || ''}\n\nFonte: ${rec.author || 'Desconhecido'}`,
        referenceInfo: `${rec.author || ''} (${rec.contentType === 'book' ? 'Livro' : rec.contentType === 'movie' ? 'Filme' : 'Artigo'})`,
        mainAreaId: areaId,
        recommendationId: rec.id,
        userId: currentUser.id,
      });

      await recommendationService.markAsConverted(rec.id);

      await logService.create({
        eventType: 'RECOMMENDATION_CONVERTED',
        description: `Recomendação "${rec.title}" convertida em cartão`,
        userId: currentUser.id,
      });

      setToastMessage('Cartão criado com sucesso!');
      setToastColor('success');
      setShowToast(true);

      await loadRecommendations();
    } catch (error) {
      console.error('Erro ao converter recomendação:', error);
      setToastMessage('Erro ao criar cartão');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleDelete = async (recId: string) => {
    try {
      await recommendationService.delete(recId);
      setToastMessage('Recomendação removida');
      setToastColor('success');
      setShowToast(true);
      await loadRecommendations();
    } catch (error) {
      console.error('Erro ao excluir recomendação:', error);
    }
  };

  const handleOpenDetail = (rec: Recommendation) => {
    setSelectedRec(rec);
    setShowModal(true);
  };

  const handleCloseDetail = () => {
    setShowModal(false);
    setSelectedRec(null);
  };

  const handleClearAll = async () => {
    if (!currentUser) return;

    try {
      const all = await recommendationService.findByUser(currentUser.id);
      for (const rec of all) {
        await recommendationService.delete(rec.id);
      }
      setRecommendations([]);
      setFilteredRecs([]);
      setToastMessage('Recomendações limpas');
      setToastColor('success');
      setShowToast(true);
    } catch (error) {
      console.error('Erro ao limpar recomendações:', error);
    }
  };

  const getCountsByType = (): Record<string, number> => {
    return {
      book: recommendations.filter((r) => r.contentType === 'book').length,
      movie: recommendations.filter((r) => r.contentType === 'movie').length,
      article: recommendations.filter((r) => r.contentType === 'article').length,
    };
  };

  const typeCounts = getCountsByType();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => history.goBack()}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>Recomendações</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={handleSearchNew} disabled={isSearching}>
              <IonIcon
                icon={isSearching ? cloudDownloadOutline : searchOutline}
                slot="icon-only"
                className={isSearching ? 'spin-animation' : ''}
              />
            </IonButton>
            {recommendations.length > 0 && (
              <IonButton onClick={() => setShowClearAlert(true)}>
                <IonIcon icon={trashOutline} slot="icon-only" color="danger" />
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {recommendations.length === 0 && !isLoading && (
          <div className="recs-banner">
            <div className="recs-banner-icon">
              <IonIcon icon={searchOutline} />
            </div>
            <h3 className="recs-banner-title">Descubra novos conteúdos</h3>
            <p className="recs-banner-text">
              Baseado nas suas áreas de interesse e cartões criados, o Eruditor busca
              livros, filmes e artigos para você.
            </p>
            <button
              className="recs-search-btn"
              onClick={handleSearchNew}
              disabled={isSearching}
            >
              {isSearching ? (
                <>
                  <span className="recs-spinner" />
                  Buscando...
                </>
              ) : (
                <>
                  <IonIcon icon={searchOutline} />
                  Buscar Recomendações
                </>
              )}
            </button>
          </div>
        )}

        {recommendations.length > 0 && (
          <>
            <div className="recs-toolbar">
              <div className="recs-filters">
                <IonChip
                  outline={activeFilter !== 'book'}
                  color={activeFilter === 'book' ? 'success' : 'medium'}
                  onClick={() => handleFilter('book')}
                  className="recs-filter-chip"
                >
                  <IonIcon icon={bookOutline} />
                  Livros ({typeCounts.book})
                </IonChip>
                <IonChip
                  outline={activeFilter !== 'movie'}
                  color={activeFilter === 'movie' ? 'primary' : 'medium'}
                  onClick={() => handleFilter('movie')}
                  className="recs-filter-chip"
                >
                  <IonIcon icon={videocamOutline} />
                  Filmes ({typeCounts.movie})
                </IonChip>
                <IonChip
                  outline={activeFilter !== 'article'}
                  color={activeFilter === 'article' ? 'warning' : 'medium'}
                  onClick={() => handleFilter('article')}
                  className="recs-filter-chip"
                >
                  <IonIcon icon={documentTextOutline} />
                  Artigos ({typeCounts.article})
                </IonChip>
              </div>
              <IonButton
                expand="block"
                fill="outline"
                size="small"
                onClick={handleSearchNew}
                disabled={isSearching}
                className="recs-search-more-btn"
              >
                <IonIcon icon={isSearching ? cloudDownloadOutline : searchOutline} slot="start" />
                {isSearching ? 'Buscando...' : 'Buscar Mais'}
              </IonButton>
            </div>
          </>
        )}

        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {isLoading && (
          <div className="recs-skeleton">
            {[1, 2, 3].map((i) => (
              <div key={i} className="recs-skeleton-item">
                <IonSkeletonText animated style={{ width: '50px', height: '70px' }} />
                <div style={{ flex: 1 }}>
                  <IonSkeletonText animated style={{ width: '70%', height: 18 }} />
                  <IonSkeletonText animated style={{ width: '90%', height: 14 }} />
                  <IonSkeletonText animated style={{ width: '40%', height: 12 }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && recommendations.length === 0 && activeFilter && (
          <div className="recs-empty">
            <p>Nenhuma recomendação neste filtro.</p>
          </div>
        )}

        {!isLoading && filteredRecs.length > 0 && (
          <IonList className="recs-list">
            {filteredRecs.map((rec) => {
              const config = TYPE_CONFIG[rec.contentType] || TYPE_CONFIG.book;
              return (
                <IonItem key={rec.id} className="recs-item" detail={false} onClick={() => handleOpenDetail(rec)}>
                  <IonThumbnail slot="start" className="recs-thumbnail">
                    {rec.coverImageUrl ? (
                      <IonImg src={rec.coverImageUrl} alt={rec.title} />
                    ) : (
                      <div
                        className="recs-thumbnail-placeholder"
                        style={{ backgroundColor: config.color + '22' }}
                      >
                        <IonIcon
                          icon={config.icon}
                          style={{ color: config.color, fontSize: 24 }}
                        />
                      </div>
                    )}
                  </IonThumbnail>

                  <IonLabel>
                    <div className="recs-item-header">
                      <h3 className="recs-item-title">{rec.title}</h3>
                      <IonBadge
                        className="recs-type-badge"
                        style={{
                          '--background': config.color + '22',
                          '--color': config.color,
                        }}
                      >
                        <IonIcon icon={config.icon} />
                        {config.label}
                      </IonBadge>
                    </div>
                    {rec.author && (
                      <p className="recs-item-author">
                        <IonIcon icon={personOutline} />
                        {rec.author}
                      </p>
                    )}
                    {rec.description && (
                      <p className="recs-item-description">
                        {rec.description.length > 150
                          ? rec.description.substring(0, 150) + '...'
                          : rec.description}
                      </p>
                    )}
                    <IonNote className="recs-item-time">
                      <IonIcon icon={timeOutline} />
                      {formatRelativeTime(rec.createdAt)}
                    </IonNote>
                  </IonLabel>

                  <div className="recs-item-actions">
                    {rec.isConverted === 0 ? (
                      <IonButton
                        fill="clear"
                        size="small"
                        onClick={() => handleConvertToCard(rec)}
                      >
                        <IonIcon icon={addCircleOutline} slot="icon-only" color="success" />
                      </IonButton>
                    ) : (
                      <IonIcon
                        icon={checkmarkCircleOutline}
                        color="success"
                        style={{ fontSize: 20, margin: '0 8px' }}
                      />
                    )}
                    <IonButton
                      fill="clear"
                      size="small"
                      color="danger"
                      onClick={() => handleDelete(rec.id)}
                    >
                      <IonIcon icon={trashOutline} slot="icon-only" />
                    </IonButton>
                  </div>
                </IonItem>
              );
            })}
          </IonList>
        )}

        {!isLoading && filteredRecs.length > 0 && (
          <div className="recs-count">
            {filteredRecs.length} recomendação{filteredRecs.length !== 1 ? 'ões' : ''}
            {activeFilter && ' · filtro ativo'}
          </div>
        )}
      </IonContent>

      <RecommendationDetailModal
        recommendation={selectedRec}
        isOpen={showModal}
        onDismiss={handleCloseDetail}
        onConvert={handleConvertToCard}
        onDelete={handleDelete}
      />

      <IonAlert
        isOpen={showClearAlert}
        onDidDismiss={() => setShowClearAlert(false)}
        header="Limpar Recomendações"
        message="Tem certeza que deseja excluir todas as recomendações?"
        buttons={[
          { text: 'Cancelar', role: 'cancel', cssClass: 'secondary' },
          {
            text: 'Limpar Tudo',
            role: 'destructive',
            cssClass: 'danger',
            handler: handleClearAll,
          },
        ]}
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

export default Recommendations;
