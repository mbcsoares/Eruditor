import storageService from '../database/storageService';
import { AppLog, LogEventType } from '../models';
import { generateId, nowISO } from '../utils/helpers';

const COLLECTION = 'app_logs';

interface CreateLogData {
  eventType: LogEventType;
  description: string;
  details?: string | null;
  userId: string;
}

class LogService {
  async create(data: CreateLogData): Promise<AppLog> {
    const log: AppLog = {
      id: generateId(),
      eventType: data.eventType,
      description: data.description,
      details: data.details || null,
      userId: data.userId,
      timestamp: nowISO(),
    };

    await storageService.addItem(COLLECTION, log);
    return log;
  }

  async findByUser(userId: string, limit: number = 100): Promise<AppLog[]> {
    const logs = await storageService.filterByField(COLLECTION, 'userId', userId);
    return logs
      .sort((a: AppLog, b: AppLog) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  async clearAll(userId: string): Promise<void> {
    const all = await storageService.getCollection(COLLECTION);
    const filtered = all.filter((l: AppLog) => l.userId !== userId);
    await storageService.setCollection(COLLECTION, filtered);
  }
}

export const logService = new LogService();
export default logService;
