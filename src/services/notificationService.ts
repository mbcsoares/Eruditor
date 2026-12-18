import storageService from '../database/storageService';
import { AppNotification, NotificationType } from '../models';
import { generateId, nowISO } from '../utils/helpers';

const COLLECTION = 'notifications';

interface CreateNotificationData {
  type: NotificationType;
  title: string;
  message: string;
  relatedCardId?: string | null;
  scheduledFor?: string | null;
  userId: string;
}

class NotificationService {
  async create(data: CreateNotificationData): Promise<AppNotification> {
    const notification: AppNotification = {
      id: generateId(),
      type: data.type,
      title: data.title,
      message: data.message,
      isRead: 0,
      relatedCardId: data.relatedCardId || null,
      scheduledFor: data.scheduledFor || null,
      userId: data.userId,
      createdAt: nowISO(),
    };

    await storageService.addItem(COLLECTION, notification);
    return notification;
  }

  async findByUser(userId: string, onlyUnread: boolean = false): Promise<AppNotification[]> {
    let notifications = await storageService.filterByField(COLLECTION, 'userId', userId);
    if (onlyUnread) {
      notifications = notifications.filter((n: AppNotification) => n.isRead === 0);
    }
    return notifications.sort((a: AppNotification, b: AppNotification) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async markAsRead(id: string): Promise<void> {
    await storageService.updateItem(COLLECTION, id, { isRead: 1 });
  }

  async markAllAsRead(userId: string): Promise<void> {
    const notifications = await this.findByUser(userId);
    for (const n of notifications) {
      if (n.isRead === 0) {
        await storageService.updateItem(COLLECTION, n.id, { isRead: 1 });
      }
    }
  }

  async delete(id: string): Promise<void> {
    await storageService.deleteItem(COLLECTION, id);
  }

  async clearAll(userId: string): Promise<void> {
    const all = await storageService.getCollection(COLLECTION);
    const filtered = all.filter((n: AppNotification) => n.userId !== userId);
    await storageService.setCollection(COLLECTION, filtered);
  }

  async getUnreadCount(userId: string): Promise<number> {
    const unread = await this.findByUser(userId, true);
    return unread.length;
  }
}

export const notificationService = new NotificationService();
export default notificationService;
