import storageService from '../database/storageService';
import { Card, Area } from '../models';
import { generateId, nowISO } from '../utils/helpers';

const COLLECTION = 'cards';

interface CreateCardData {
  title: string;
  content: string;
  referenceInfo?: string | null;
  mainAreaId?: string | null;
  imagePath?: string | null;
  recommendationId?: string | null;
  secondaryAreaIds?: string[];
  userId: string;
}

class CardService {
  async create(data: CreateCardData): Promise<Card> {
    const id = generateId();
    const now = nowISO();

    const card: Card = {
      id,
      title: data.title,
      content: data.content,
      referenceInfo: data.referenceInfo || null,
      mainAreaId: data.mainAreaId || null,
      imagePath: data.imagePath || null,
      recommendationId: data.recommendationId || null,
      userId: data.userId,
      createdAt: now,
      updatedAt: now,
    };

    await storageService.addItem(COLLECTION, card);

    if (data.secondaryAreaIds && data.secondaryAreaIds.length > 0) {
      for (const areaId of data.secondaryAreaIds) {
        await storageService.addItem('card_areas', { cardId: card.id, areaId });
      }
    }

    return card;
  }

  async findById(id: string): Promise<Card | null> {
    return storageService.findById(COLLECTION, id);
  }

  async findByUser(userId: string): Promise<Card[]> {
    const cards = await storageService.filterByField(COLLECTION, 'userId', userId);
    return cards.sort((a: Card, b: Card) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async search(userId: string, searchTerm: string): Promise<Card[]> {
    const cards = await this.findByUser(userId);
    const term = searchTerm.toLowerCase();
    return cards.filter(c =>
      c.title.toLowerCase().includes(term) ||
      c.content.toLowerCase().includes(term) ||
      (c.referenceInfo && c.referenceInfo.toLowerCase().includes(term))
    );
  }

  async update(id: string, updates: Partial<Omit<Card, 'id' | 'userId' | 'createdAt'>>): Promise<void> {
    await storageService.updateItem(COLLECTION, id, {
      ...updates,
      updatedAt: nowISO(),
    });
  }

  async delete(id: string): Promise<void> {
    await storageService.deleteItem(COLLECTION, id);

    const connections = await storageService.getCollection('card_connections');
    const filtered = connections.filter((c: any) => c.cardId1 !== id && c.cardId2 !== id);
    await storageService.setCollection('card_connections', filtered);

    const cardAreas = await storageService.getCollection('card_areas');
    const filteredAreas = cardAreas.filter((ca: any) => ca.cardId !== id);
    await storageService.setCollection('card_areas', filteredAreas);
  }

  async getSecondaryAreas(cardId: string): Promise<Area[]> {
    const cardAreas = await storageService.filterByField('card_areas', 'cardId', cardId);
    const areaIds = cardAreas.map((ca: any) => ca.areaId);
    const areas = await storageService.getCollection('areas');
    return areas.filter((a: Area) => areaIds.includes(a.id));
  }

  async updateSecondaryAreas(cardId: string, areaIds: string[]): Promise<void> {
    const existing = await storageService.filterByField('card_areas', 'cardId', cardId);
    for (const item of existing) {
      await storageService.deleteItem('card_areas', item.id);
    }
    for (const areaId of areaIds) {
      await storageService.addItem('card_areas', { cardId, areaId });
    }
  }

  async getCardWithDetails(cardId: string): Promise<{
    card: Card;
    mainArea: Area | null;
    secondaryAreas: Area[];
    connectedCards: Card[];
    connectionCount: number;
  } | null> {
    const card = await this.findById(cardId);
    if (!card) return null;

    let mainArea: Area | null = null;
    if (card.mainAreaId) {
      mainArea = await storageService.findById('areas', card.mainAreaId);
    }

    const cardAreas = await storageService.filterByField('card_areas', 'cardId', cardId);
    const allAreas = await storageService.filterByField('areas', 'userId', card.userId);
    const secondaryAreas = allAreas.filter((a: Area) =>
      cardAreas.some((ca: any) => ca.areaId === a.id)
    );

    const connections = await storageService.query('card_connections', (c: any) =>
      c.cardId1 === cardId || c.cardId2 === cardId
    );
    const connectedIds = connections.map((c: any) =>
      c.cardId1 === cardId ? c.cardId2 : c.cardId1
    );
    const connectedCards = await storageService.query('cards', (c: any) =>
      connectedIds.includes(c.id)
    );

    return {
      card,
      mainArea,
      secondaryAreas,
      connectedCards,
      connectionCount: connections.length,
    };
  }
}

export const cardService = new CardService();
export default cardService;
