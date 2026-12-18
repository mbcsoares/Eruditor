import storageService from '../database/storageService';
import { User } from '../models';
import { generateId, nowISO } from '../utils/helpers';

const COLLECTION = 'users';

class UserService {
  async create(userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const id = generateId();
    const now = nowISO();

    const user: User = {
      id,
      ...userData,
      createdAt: now,
      updatedAt: now,
    };

    await storageService.addItem(COLLECTION, user);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return storageService.findByField(COLLECTION, 'email', email);
  }

  async findById(id: string): Promise<User | null> {
    return storageService.findById(COLLECTION, id);
  }

  async update(id: string, updates: Partial<Omit<User, 'id' | 'createdAt'>>): Promise<void> {
    await storageService.updateItem(COLLECTION, id, {
      ...updates,
      updatedAt: nowISO(),
    });
  }

  async delete(id: string): Promise<void> {
    await storageService.deleteItem(COLLECTION, id);
  }

  async createMockUsers(): Promise<void> {
    const existing = await this.findByEmail('maria@eruditor.com');
    if (existing) return;

    await this.create({
      email: 'maria@eruditor.com',
      passwordHash: 'senha123',
      firstName: 'Maria',
      lastName: 'Silva',
      gender: 'F',
      profileType: 'estudante',
      interests: JSON.stringify(['Filosofia', 'História', 'Literatura']),
    });

    await this.create({
      email: 'joao@eruditor.com',
      passwordHash: 'senha123',
      firstName: 'João',
      lastName: 'Santos',
      gender: 'M',
      profileType: 'pesquisador',
      interests: JSON.stringify(['Ciência da Computação', 'Matemática', 'Física']),
    });

    console.log('✅ Usuários mock criados com sucesso');
  }
}

export const userService = new UserService();
export default userService;
