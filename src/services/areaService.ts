import storageService from '../database/storageService';
import { Area } from '../models';
import { generateId, nowISO, getNextColor } from '../utils/helpers';

const COLLECTION = 'areas';

class AreaService {
  async create(name: string, userId: string): Promise<Area> {
    const id = generateId();
    const area: Area = {
      id,
      name,
      colorHex: getNextColor(),
      userId,
      createdAt: nowISO(),
    };

    await storageService.addItem(COLLECTION, area);
    return area;
  }

  async findByUser(userId: string): Promise<Area[]> {
    const areas = await storageService.filterByField(COLLECTION, 'userId', userId);
    return areas.sort((a: Area, b: Area) => a.name.localeCompare(b.name));
  }

  async findById(id: string): Promise<Area | null> {
    return storageService.findById(COLLECTION, id);
  }

  async update(id: string, name: string, colorHex: string): Promise<void> {
    await storageService.updateItem(COLLECTION, id, { name, colorHex });
  }

  async delete(id: string, deleteCards: boolean): Promise<void> {
    if (deleteCards) {
      const cards = await storageService.filterByField('cards', 'mainAreaId', id);
      for (const card of cards) {
        await storageService.deleteItem('cards', card.id);
        await this.removeCardAreas(card.id);
      }
    } else {
      const cards = await storageService.filterByField('cards', 'mainAreaId', id);
      for (const card of cards) {
        await storageService.updateItem('cards', card.id, { mainAreaId: null });
      }
    }

    await storageService.deleteItem(COLLECTION, id);
  }

  private async removeCardAreas(cardId: string): Promise<void> {
    const all = await storageService.getCollection('card_areas');
    const filtered = all.filter((ca: any) => ca.cardId !== cardId);
    await storageService.setCollection('card_areas', filtered);
  }

  async countCardsInArea(areaId: string): Promise<number> {
    const cards = await storageService.filterByField('cards', 'mainAreaId', areaId);
    return cards.length;
  }
}

export const areaService = new AreaService();
export default areaService;
