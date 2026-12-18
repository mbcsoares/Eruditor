import { Preferences } from '@capacitor/preferences';

type StoredCollection =
  | 'users'
  | 'areas'
  | 'cards'
  | 'card_areas'
  | 'card_connections'
  | 'notifications'
  | 'recommendations'
  | 'app_logs';

class StorageService {
  constructor() {
    console.log('📦 StorageService inicializado (Preferences)');
  }

  async getCollection(collection: StoredCollection): Promise<any[]> {
    const key = `eruditor_${collection}`;
    try {
      const { value } = await Preferences.get({ key });
      const data = value ? JSON.parse(value) : [];
      return data;
    } catch (error) {
      console.error(`Erro ao ler coleção ${collection}:`, error);
      return [];
    }
  }

  async setCollection(collection: StoredCollection, data: any[]): Promise<void> {
    const key = `eruditor_${collection}`;
    try {
      await Preferences.set({
        key,
        value: JSON.stringify(data),
      });
    } catch (error) {
      console.error(`Erro ao salvar coleção ${collection}:`, error);
      throw error;
    }
  }

  async addItem(collection: StoredCollection, item: any): Promise<void> {
    const items = await this.getCollection(collection);
    items.push(item);
    await this.setCollection(collection, items);
  }

  async updateItem(collection: StoredCollection, id: string, updates: any): Promise<void> {
    const items = await this.getCollection(collection);
    const index = items.findIndex((i: any) => i.id === id);
    if (index !== -1) {
      items[index] = { ...items[index], ...updates };
      await this.setCollection(collection, items);
    }
  }

  async deleteItem(collection: StoredCollection, id: string): Promise<void> {
    const items = await this.getCollection(collection);
    const filtered = items.filter((i: any) => i.id !== id);
    await this.setCollection(collection, filtered);
  }

  async findById(collection: StoredCollection, id: string): Promise<any | null> {
    const items = await this.getCollection(collection);
    return items.find((i: any) => i.id === id) || null;
  }

  async findByField(collection: StoredCollection, field: string, value: any): Promise<any | null> {
    const items = await this.getCollection(collection);
    return items.find((i: any) => i[field] === value) || null;
  }

  async filterByField(collection: StoredCollection, field: string, value: any): Promise<any[]> {
    const items = await this.getCollection(collection);
    return items.filter((i: any) => i[field] === value);
  }

  async query(collection: StoredCollection, predicate: (item: any) => boolean): Promise<any[]> {
    const items = await this.getCollection(collection);
    return items.filter(predicate);
  }

  async clearAll(): Promise<void> {
    await Preferences.clear();
  }

  async isEmpty(collection: StoredCollection): Promise<boolean> {
    const items = await this.getCollection(collection);
    return items.length === 0;
  }

  async count(collection: StoredCollection): Promise<number> {
    const items = await this.getCollection(collection);
    return items.length;
  }
}

export const storageService = new StorageService();
export default storageService;
