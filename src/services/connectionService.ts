import storageService from '../database/storageService';
import { CardConnection, Card } from '../models';
import { generateId, nowISO, orderCardIds } from '../utils/helpers';

const COLLECTION = 'card_connections';

class ConnectionService {
  async connect(cardIdA: string, cardIdB: string, userId: string): Promise<CardConnection> {
    const [cardId1, cardId2] = orderCardIds(cardIdA, cardIdB);

    const connection: CardConnection = {
      id: generateId(),
      cardId1,
      cardId2,
      userId,
      createdAt: nowISO(),
    };

    await storageService.addItem(COLLECTION, connection);
    return connection;
  }

  async disconnect(connectionId: string): Promise<void> {
    await storageService.deleteItem(COLLECTION, connectionId);
  }

  async getConnectionsForCard(cardId: string): Promise<CardConnection[]> {
    return storageService.query(COLLECTION, (c: CardConnection) =>
      c.cardId1 === cardId || c.cardId2 === cardId
    );
  }

  async getConnectedCards(cardId: string): Promise<Card[]> {
    const connections = await this.getConnectionsForCard(cardId);
    const connectedIds = connections.map(c =>
      c.cardId1 === cardId ? c.cardId2 : c.cardId1
    );
    const cards = await storageService.getCollection('cards');
    return cards.filter((c: Card) => connectedIds.includes(c.id));
  }

  async getAllConnectionsByUser(userId: string): Promise<CardConnection[]> {
    const allConnections = await storageService.getCollection(COLLECTION);
    return allConnections.filter((c: CardConnection) =>
      c.userId === userId
    );
  }

  async searchCardsForConnection(userId: string, searchTerm: string, excludeCardId?: string): Promise<Card[]> {
    const cards = await storageService.filterByField('cards', 'userId', userId);
    const term = searchTerm.toLowerCase();
    return cards.filter((c: Card) => {
      if (excludeCardId && c.id === excludeCardId) return false;
      return c.title.toLowerCase().includes(term);
    }).slice(0, 10);
  }
}

export const connectionService = new ConnectionService();
export default connectionService;
