import userService from '../services/userService';
import areaService from '../services/areaService';
import cardService from '../services/cardService';
import connectionService from '../services/connectionService';
import notificationService from '../services/notificationService';
import recommendationService from '../services/recommendationService';
import logService from '../services/logService';

export async function seedDatabase(): Promise<void> {
  console.log('🌱 Iniciando seed do banco de dados...');

  await userService.createMockUsers();
  const maria = await userService.findByEmail('maria@eruditor.com');
  const joao = await userService.findByEmail('joao@eruditor.com');

  if (!maria || !joao) {
    console.error('❌ Falha ao criar usuários mock');
    return;
  }

  const filosofia = await areaService.create('Filosofia', maria.id);
  const historia = await areaService.create('História', maria.id);
  const literatura = await areaService.create('Literatura', maria.id);
  const sociologia = await areaService.create('Sociologia', maria.id);

  const cardIluminismo = await cardService.create({
    title: 'O Iluminismo e a Razão',
    content: 'Movimento intelectual do século XVIII que enfatizava a razão, a ciência e o progresso.',
    referenceInfo: 'Livro: Crítica da Razão Pura - Kant',
    mainAreaId: filosofia.id,
    secondaryAreaIds: [historia.id],
    userId: maria.id,
  });

  const cardRevolucao = await cardService.create({
    title: 'Revolução Francesa (1789)',
    content: 'Movimento político e social que derrubou a monarquia absolutista na França.',
    referenceInfo: 'Documentário: History Channel',
    mainAreaId: historia.id,
    secondaryAreaIds: [filosofia.id, sociologia.id],
    userId: maria.id,
  });

  const cardRousseau = await cardService.create({
    title: 'O Contrato Social - Rousseau',
    content: 'Obra fundamental da filosofia política.',
    referenceInfo: 'Livro: Do Contrato Social, 1762',
    mainAreaId: filosofia.id,
    secondaryAreaIds: [sociologia.id],
    userId: maria.id,
  });

  const cardMachado = await cardService.create({
    title: 'Machado de Assis - Realismo Brasileiro',
    content: 'Principal autor do Realismo no Brasil.',
    referenceInfo: 'Livro: Dom Casmurro, 1899',
    mainAreaId: literatura.id,
    secondaryAreaIds: [historia.id],
    userId: maria.id,
  });

  const cardPositivismo = await cardService.create({
    title: 'Positivismo e Ordem Social',
    content: 'Corrente filosófica de Auguste Comte.',
    referenceInfo: 'Artigo: Revista de Sociologia',
    mainAreaId: sociologia.id,
    secondaryAreaIds: [filosofia.id, historia.id],
    userId: maria.id,
  });

  await connectionService.connect(cardIluminismo.id, cardRevolucao.id, maria.id);
  await connectionService.connect(cardIluminismo.id, cardRousseau.id, maria.id);
  await connectionService.connect(cardIluminismo.id, cardPositivismo.id, maria.id);
  await connectionService.connect(cardRevolucao.id, cardRousseau.id, maria.id);
  await connectionService.connect(cardRevolucao.id, cardPositivismo.id, maria.id);
  await connectionService.connect(cardMachado.id, cardRevolucao.id, maria.id);

  await notificationService.create({
    type: 'REMINDER',
    title: 'Revisar Cartão',
    message: 'Revisar "O Iluminismo e a Razão"',
    relatedCardId: cardIluminismo.id,
    userId: maria.id,
  });

  await notificationService.create({
    type: 'SYSTEM',
    title: 'Bem-vinda ao Eruditor',
    message: 'Explore suas conexões no Diagrama de Cordas',
    userId: maria.id,
  });

  await recommendationService.create({
    source: 'GOOGLE_BOOKS',
    externalId: 'book123',
    title: 'Em Busca do Tempo Perdido - Marcel Proust',
    author: 'Marcel Proust',
    description: 'Obra-prima da literatura mundial.',
    contentType: 'book',
    userId: maria.id,
  });

  await logService.create({
    eventType: 'USER_LOGIN',
    description: 'Usuária Maria Silva fez login pela primeira vez',
    userId: maria.id,
  });

  await logService.create({
    eventType: 'CARD_CREATED',
    description: `Cartão "${cardIluminismo.title}" criado`,
    details: JSON.stringify({ cardId: cardIluminismo.id }),
    userId: maria.id,
  });

  console.log('✅ Banco de dados populado com sucesso');
  console.log('   📧 maria@eruditor.com / senha123');
  console.log('   📧 joao@eruditor.com / senha123');
}
