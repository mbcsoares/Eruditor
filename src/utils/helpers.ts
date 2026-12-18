import { v4 as uuidv4 } from 'uuid';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const generateId = (): string => {
  return uuidv4().replace(/-/g, '');
};

export const nowISO = (): string => {
  return new Date().toISOString();
};

export const formatDate = (isoString: string, formatStr: string = 'dd/MM/yyyy HH:mm'): string => {
  return format(parseISO(isoString), formatStr, { locale: ptBR });
};

export const formatRelativeTime = (isoString: string): string => {
  const now = new Date();
  const date = new Date(isoString);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHoras = Math.floor(diffMin / 60);
  const diffDias = Math.floor(diffHoras / 24);

  if (diffMin < 1) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin} min`;
  if (diffHoras < 24) return `há ${diffHoras}h`;
  if (diffDias < 30) return `há ${diffDias}d`;
  return format(parseISO(isoString), 'dd/MM/yyyy');
};

export const SYSTEM_COLORS = [
  '#00A86B',
  '#00CED1',
  '#FF00FF',
  '#FFD700',
  '#808080',
  '#000000',
  '#FFFFFF',
  '#D3D3D3',
];

let colorIndex = 0;
export const getNextColor = (): string => {
  const color = SYSTEM_COLORS[colorIndex % SYSTEM_COLORS.length];
  colorIndex++;
  return color;
};

export const orderCardIds = (idA: string, idB: string): [string, string] => {
  return idA < idB ? [idA, idB] : [idB, idA];
};
