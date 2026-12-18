export interface User {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  gender: 'M' | 'F' | 'NI';
  profileType: 'estudante' | 'professor' | 'pesquisador' | 'autodidata' | 'outro';
  interests: string;
  createdAt: string;
  updatedAt: string;
}

export interface Area {
  id: string;
  name: string;
  colorHex: string;
  userId: string;
  createdAt: string;
}

export interface Card {
  id: string;
  title: string;
  content: string;
  referenceInfo: string | null;
  mainAreaId: string | null;
  imagePath: string | null;
  recommendationId: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CardArea {
  cardId: string;
  areaId: string;
}

export interface CardConnection {
  id: string;
  cardId1: string;
  cardId2: string;
  userId: string;
  createdAt: string;
}

export type NotificationType = 'REMINDER' | 'RECOMMENDATION' | 'SYSTEM';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: number;
  relatedCardId: string | null;
  scheduledFor: string | null;
  userId: string;
  createdAt: string;
}

export type ContentType = 'book' | 'movie' | 'article';

export interface Recommendation {
  id: string;
  source: string;
  externalId: string | null;
  title: string;
  author: string | null;
  description: string | null;
  contentType: ContentType;
  coverImageUrl: string | null;
  userId: string;
  isConverted: number;
  createdAt: string;
  year: string | null;
  details: string | null;
  matchedTerms: string | null;
}

export type LogEventType =
  | 'CARD_CREATED'
  | 'CARD_UPDATED'
  | 'CARD_DELETED'
  | 'CONNECTION_MADE'
  | 'AREA_CREATED'
  | 'AREA_UPDATED'
  | 'AREA_DELETED'
  | 'USER_LOGIN'
  | 'ERROR'
  | 'RECOMMENDATION_CONVERTED';

export interface AppLog {
  id: string;
  eventType: LogEventType;
  description: string;
  details: string | null;
  userId: string;
  timestamp: string;
}

export interface CardWithRelations extends Card {
  mainAreaName: string | null;
  mainAreaColor: string | null;
  secondaryAreas: Area[];
  connections: CardConnection[];
  connectedCards: Card[];
}

export interface ChordNode {
  id: string;
  label: string;
  areaId: string;
  areaName: string;
  color: string;
  angle: number;
}

export interface ChordLink {
  source: string;
  target: string;
  sourceArea: string;
  targetArea: string;
}

export interface TimelineNode {
  id: string;
  label: string;
  x: number;
  y: number;
  color: string;
  createdAt: string;
}

export interface TimelineLink {
  source: string;
  target: string;
}
