import storageService from '../database/storageService';
import { Recommendation, ContentType } from '../models';
import { generateId, nowISO } from '../utils/helpers';

const COLLECTION = 'recommendations';

interface CreateRecommendationData {
  source: string;
  externalId?: string | null;
  title: string;
  author?: string | null;
  description?: string | null;
  contentType: ContentType;
  coverImageUrl?: string | null;
  userId: string;
  year?: string | null;
  details?: string | null;
  matchedTerms?: string | null;
}

class RecommendationService {
  async create(data: CreateRecommendationData): Promise<Recommendation> {
    const recommendation: Recommendation = {
      id: generateId(),
      source: data.source,
      externalId: data.externalId || null,
      title: data.title,
      author: data.author || null,
      description: data.description || null,
      contentType: data.contentType,
      coverImageUrl: data.coverImageUrl || null,
      userId: data.userId,
      isConverted: 0,
      createdAt: nowISO(),
      year: data.year || null,
      details: data.details || null,
      matchedTerms: data.matchedTerms || null,
    };

    await storageService.addItem(COLLECTION, recommendation);
    return recommendation;
  }

  async findByUser(userId: string): Promise<Recommendation[]> {
    const recs = await storageService.filterByField(COLLECTION, 'userId', userId);
    return recs.sort((a: Recommendation, b: Recommendation) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async findById(id: string): Promise<Recommendation | null> {
    return storageService.findById(COLLECTION, id);
  }

  async markAsConverted(id: string): Promise<void> {
    await storageService.updateItem(COLLECTION, id, { isConverted: 1 });
  }

  async findByExternalId(source: string, externalId: string): Promise<Recommendation | null> {
    const all = await storageService.getCollection(COLLECTION);
    const found = all.find(
      (r: Recommendation) => r.source === source && r.externalId === externalId
    );
    return found || null;
  }

  async delete(id: string): Promise<void> {
    await storageService.deleteItem(COLLECTION, id);
  }
}

export const recommendationService = new RecommendationService();
export default recommendationService;
