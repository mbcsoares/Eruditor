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
  IonImg,
} from '@ionic/react';
import {
  closeOutline,
  bookOutline,
  videocamOutline,
  documentTextOutline,
  personOutline,
  calendarOutline,
  globeOutline,
  addCircleOutline,
  trashOutline,
  checkmarkCircleOutline,
  layersOutline,
  cubeOutline,
  ribbonOutline,
  timeOutline,
  starOutline,
  flameOutline,
  musicalNoteOutline,
} from 'ionicons/icons';
import { Recommendation, ContentType } from '../models';
import './RecommendationDetailModal.css';

interface Props {
  recommendation: Recommendation | null;
  isOpen: boolean;
  onDismiss: () => void;
  onConvert: (rec: Recommendation) => void;
  onDelete: (recId: string) => void;
}

const TYPE_CONFIG: Record<ContentType, { icon: string; color: string; label: string }> = {
  book: { icon: bookOutline, color: 'var(--eruditor-accent-primary)', label: 'Livro' },
  movie: { icon: videocamOutline, color: 'var(--eruditor-accent-magenta)', label: 'Filme' },
  article: { icon: documentTextOutline, color: 'var(--eruditor-accent-dourado)', label: 'Artigo' },
};

function parseDetails(rec: Recommendation): Record<string, any> {
  try {
    return rec.details ? JSON.parse(rec.details) : {};
  } catch {
    return {};
  }
}

function parseMatchedTerms(rec: Recommendation): { areas: string[]; keywords: string[]; interests: string[] } {
  try {
    return rec.matchedTerms ? JSON.parse(rec.matchedTerms) : { areas: [], keywords: [], interests: [] };
  } catch {
    return { areas: [], keywords: [], interests: [] };
  }
}

const RecommendationDetailModal: React.FC<Props> = ({
  recommendation,
  isOpen,
  onDismiss,
  onConvert,
  onDelete,
}) => {
  if (!recommendation) return null;

  const config = TYPE_CONFIG[recommendation.contentType] || TYPE_CONFIG.book;
  const details = parseDetails(recommendation);
  const matched = parseMatchedTerms(recommendation);

  const renderMetadata = () => {
    switch (recommendation.contentType) {
      case 'book':
        return (
          <>
            {recommendation.author && (
              <div className="rdm-meta-row">
                <IonIcon icon={personOutline} />
                <span>{recommendation.author}</span>
              </div>
            )}
            {details.publisher && (
              <div className="rdm-meta-row">
                <IonIcon icon={globeOutline} />
                <span>{details.publisher}</span>
              </div>
            )}
            {details.subjects?.length > 0 && (
              <div className="rdm-meta-row">
                <IonIcon icon={layersOutline} />
                <span>{details.subjects.slice(0, 4).join(', ')}</span>
              </div>
            )}
            {details.isbn && (
              <div className="rdm-meta-row rdm-meta-dim">
                <span>ISBN: {details.isbn}</span>
              </div>
            )}
          </>
        );
      case 'movie':
        return (
          <>
            {recommendation.author && (
              <div className="rdm-meta-row">
                <IonIcon icon={personOutline} />
                <span>Direção: {recommendation.author}</span>
              </div>
            )}
            {details.actors && (
              <div className="rdm-meta-row">
                <IonIcon icon={starOutline} />
                <span>Elenco: {details.actors}</span>
              </div>
            )}
            {details.genre && (
              <div className="rdm-meta-row">
                <IonIcon icon={flameOutline} />
                <span>{details.genre}</span>
              </div>
            )}
            {details.runtime && (
              <div className="rdm-meta-row">
                <IonIcon icon={timeOutline} />
                <span>{details.runtime}</span>
              </div>
            )}
          </>
        );
      case 'article':
        return (
          <>
            {recommendation.author && (
              <div className="rdm-meta-row">
                <IonIcon icon={personOutline} />
                <span>{recommendation.author}</span>
              </div>
            )}
            {details.authors?.length > 1 && (
              <div className="rdm-meta-row">
                <IonIcon icon={ribbonOutline} />
                <span>{details.authors.slice(1, 4).join(', ')}{details.authors.length > 4 ? '...' : ''}</span>
              </div>
            )}
            {details.journal && (
              <div className="rdm-meta-row">
                <IonIcon icon={globeOutline} />
                <span>{details.journal}</span>
              </div>
            )}
            {details.citedByCount > 0 && (
              <div className="rdm-meta-row">
                <IonIcon icon={cubeOutline} />
                <span>Citações: {details.citedByCount}</span>
              </div>
            )}
          </>
        );
      default:
        return null;
    }
  };

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onDismiss} className="rdm-modal">
      <IonHeader className="rdm-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onDismiss}>
              <IonIcon icon={closeOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle>Detalhes</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="rdm-content">
        <div className="rdm-cover-section">
          {recommendation.coverImageUrl ? (
            <IonImg
              src={recommendation.coverImageUrl}
              alt={recommendation.title}
              className="rdm-cover-img"
            />
          ) : (
            <div
              className="rdm-cover-placeholder"
              style={{ backgroundColor: config.color + '22' }}
            >
              <IonIcon icon={config.icon} style={{ color: config.color, fontSize: 48 }} />
            </div>
          )}
        </div>

        <div className="rdm-body">
          <span
            className="rdm-type-badge"
            style={{
              backgroundColor: config.color + '22',
              color: config.color,
              border: `1px solid ${config.color}40`,
            }}
          >
            <IonIcon icon={config.icon} />
            {config.label}
          </span>

          <h2 className="rdm-title">{recommendation.title}</h2>

          <div className="rdm-meta">
            {recommendation.year && (
              <div className="rdm-meta-row">
                <IonIcon icon={calendarOutline} />
                <span>{recommendation.year}</span>
              </div>
            )}
            <div className="rdm-meta-row">
              <IonIcon icon={globeOutline} />
              <span>{recommendation.source}</span>
            </div>
            {renderMetadata()}
          </div>

          {recommendation.description && (
            <div className="rdm-section">
              <h3 className="rdm-section-title">Descrição</h3>
              <p className="rdm-description">{recommendation.description}</p>
            </div>
          )}

          {(matched.areas.length > 0 || matched.keywords.length > 0) && (
            <div className="rdm-section">
              <h3 className="rdm-section-title">Relação com suas preferências</h3>
              <p className="rdm-section-hint">
                Esta recomendação foi encontrada com base nos seus interesses:
              </p>
              {matched.areas.length > 0 && (
                <div className="rdm-tag-group">
                  <span className="rdm-tag-label">Áreas:</span>
                  <div className="rdm-tags">
                    {matched.areas.map((area, i) => (
                      <span key={i} className="rdm-tag rdm-tag-area">{area}</span>
                    ))}
                  </div>
                </div>
              )}
              {matched.keywords.length > 0 && (
                <div className="rdm-tag-group">
                  <span className="rdm-tag-label">Palavras-chave:</span>
                  <div className="rdm-tags">
                    {matched.keywords.map((kw, i) => (
                      <span key={i} className="rdm-tag rdm-tag-keyword">{kw}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rdm-actions">
            {recommendation.isConverted === 0 ? (
              <IonButton
                expand="block"
                className="rdm-convert-btn"
                onClick={() => onConvert(recommendation)}
                style={{
                  '--background': config.color,
                  '--background-hover': config.color,
                } as React.CSSProperties}
              >
                <IonIcon icon={addCircleOutline} slot="start" />
                Criar Cartão
              </IonButton>
            ) : (
              <div className="rdm-converted-badge">
                <IonIcon icon={checkmarkCircleOutline} />
                <span>Já convertido em cartão</span>
              </div>
            )}

            <IonButton
              expand="block"
              fill="clear"
              color="danger"
              onClick={() => onDelete(recommendation.id)}
            >
              <IonIcon icon={trashOutline} slot="start" />
              Excluir Recomendação
            </IonButton>
          </div>
        </div>
      </IonContent>
    </IonModal>
  );
};

export default RecommendationDetailModal;
