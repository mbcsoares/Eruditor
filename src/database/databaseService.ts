import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';

class DatabaseService {
  private sqlite: SQLiteConnection;
  private db: SQLiteDBConnection | null = null;
  private dbName: string = 'eruditor';

  constructor() {
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
  }

  async initialize(): Promise<void> {
    try {
      const platform = Capacitor.getPlatform();
      console.log('🔍 Plataforma detectada:', platform);

      if (platform === 'web') {
        console.log('🌐 Configurando ambiente web...');

        if (typeof customElements !== 'undefined' && !customElements.get('jeep-sqlite')) {
          try {
            const loader = await import('jeep-sqlite/loader');
            const defineCustomElements = (loader as any).defineCustomElements || (loader.default as any)?.defineCustomElements;
            if (defineCustomElements) {
              await defineCustomElements(window);
              console.log('✅ jeep-sqlite custom element registrado');
            }
          } catch (importError) {
            console.warn('⚠️ Erro ao importar jeep-sqlite/loader, tentando fallback:', importError);
            try {
              const jeepModule = await import('jeep-sqlite');
              const defineCustomElements = (jeepModule as any).defineCustomElements || (jeepModule.default as any)?.defineCustomElements;
              if (defineCustomElements) {
                await defineCustomElements(window);
              }
            } catch (fallbackError) {
              console.warn('⚠️ Fallback também falhou:', fallbackError);
            }
          }
        } else {
          console.log('ℹ️ jeep-sqlite já registrado');
        }

        await this.sqlite.initWebStore();
        console.log('✅ initWebStore concluído');
      }

      console.log('🔌 Criando conexão com banco...');
      this.db = await this.sqlite.createConnection(
        this.dbName,
        false,
        'no-encryption',
        1,
        false
      );

      await this.db.open();
      console.log('✅ Conexão aberta');

      await this.createTables();
      console.log('✅ Tabelas criadas');

      console.log('✅ Banco de dados inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar banco de dados:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const schema = `
      CREATE TABLE IF NOT EXISTS User (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        passwordHash TEXT NOT NULL,
        firstName TEXT NOT NULL,
        lastName TEXT NOT NULL,
        gender TEXT DEFAULT 'NI' CHECK(gender IN ('M', 'F', 'NI')),
        profileType TEXT NOT NULL CHECK(profileType IN ('estudante', 'professor', 'pesquisador', 'autodidata', 'outro')),
        interests TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS Area (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        colorHex TEXT NOT NULL,
        userId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        UNIQUE(name, userId),
        FOREIGN KEY(userId) REFERENCES User(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS Card (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        referenceInfo TEXT,
        mainAreaId TEXT,
        imagePath TEXT,
        recommendationId TEXT,
        userId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        FOREIGN KEY(mainAreaId) REFERENCES Area(id) ON DELETE SET NULL,
        FOREIGN KEY(recommendationId) REFERENCES Recommendation(id) ON DELETE SET NULL,
        FOREIGN KEY(userId) REFERENCES User(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_card_userId ON Card(userId);
      CREATE INDEX IF NOT EXISTS idx_card_mainAreaId ON Card(mainAreaId);

      CREATE TABLE IF NOT EXISTS CardArea (
        cardId TEXT NOT NULL,
        areaId TEXT NOT NULL,
        PRIMARY KEY(cardId, areaId),
        FOREIGN KEY(cardId) REFERENCES Card(id) ON DELETE CASCADE,
        FOREIGN KEY(areaId) REFERENCES Area(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS CardConnection (
        id TEXT PRIMARY KEY,
        cardId1 TEXT NOT NULL,
        cardId2 TEXT NOT NULL,
        userId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        UNIQUE(cardId1, cardId2, userId),
        CHECK(cardId1 < cardId2),
        FOREIGN KEY(cardId1) REFERENCES Card(id) ON DELETE CASCADE,
        FOREIGN KEY(cardId2) REFERENCES Card(id) ON DELETE CASCADE,
        FOREIGN KEY(userId) REFERENCES User(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_conn_card1 ON CardConnection(cardId1);
      CREATE INDEX IF NOT EXISTS idx_conn_card2 ON CardConnection(cardId2);

      CREATE TABLE IF NOT EXISTS Notification (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL CHECK(type IN ('REMINDER', 'RECOMMENDATION', 'SYSTEM')),
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        isRead INTEGER DEFAULT 0,
        relatedCardId TEXT,
        scheduledFor TEXT,
        userId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        FOREIGN KEY(relatedCardId) REFERENCES Card(id) ON DELETE SET NULL,
        FOREIGN KEY(userId) REFERENCES User(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_notif_userId ON Notification(userId);

      CREATE TABLE IF NOT EXISTS Recommendation (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        externalId TEXT,
        title TEXT NOT NULL,
        author TEXT,
        description TEXT,
        contentType TEXT NOT NULL CHECK(contentType IN ('book', 'movie', 'article')),
        coverImageUrl TEXT,
        userId TEXT NOT NULL,
        isConverted INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        FOREIGN KEY(userId) REFERENCES User(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_rec_userId ON Recommendation(userId);

      CREATE TABLE IF NOT EXISTS AppLog (
        id TEXT PRIMARY KEY,
        eventType TEXT NOT NULL,
        description TEXT NOT NULL,
        details TEXT,
        userId TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY(userId) REFERENCES User(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_log_userId_timestamp ON AppLog(userId, timestamp);
    `;

    await this.db.execute(schema);
  }

  getConnection(): SQLiteDBConnection {
    if (!this.db) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.db;
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.sqlite.closeConnection(this.dbName, false);
      this.db = null;
    }
  }
}

export const databaseService = new DatabaseService();
export default databaseService;
