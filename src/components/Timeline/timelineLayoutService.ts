import { Card, Area, CardConnection } from '../../models';

export interface TimelineNode {
  id: string;
  card: Card;
  x: number;
  y: number;
  isAbove: boolean;
  areaColor: string;
  areaName: string;
  dateLabel: string;
  connectionsCount: number;
}

export interface TimelineEdge {
  id: string;
  connection: CardConnection;
  fromNode: TimelineNode;
  toNode: TimelineNode;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  controlX: number;
  controlY: number;
}

export interface TimelineLayout {
  nodes: TimelineNode[];
  edges: TimelineEdge[];
  lineY: number;
  startX: number;
  endX: number;
  totalWidth: number;
  nodeRadius: number;
  minDate: Date;
  maxDate: Date;
  dateRangeDays: number;
}

export interface TimelineLayoutOptions {
  cards: Card[];
  connections: CardConnection[];
  areas: Area[];
  width: number;
  height: number;
}

export interface DateMarker {
  x: number;
  label: string;
  isMajor: boolean;
}

export class TimelineLayoutService {
  private readonly NODE_RADIUS = 12;
  private readonly PADDING_X = 80;
  private readonly NODE_VERTICAL_OFFSET = 55;
  private readonly ARC_HEIGHT_RATIO = 0.45;

  calculateLayout(options: TimelineLayoutOptions): TimelineLayout {
    const { cards, connections, areas, width, height } = options;
    const lineY = height / 2;
    const nodeRadius = this.NODE_RADIUS;

    const sortedCards = [...cards].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    if (sortedCards.length === 0) {
      return {
        nodes: [],
        edges: [],
        lineY,
        startX: this.PADDING_X,
        endX: width - this.PADDING_X,
        totalWidth: width,
        nodeRadius,
        minDate: new Date(),
        maxDate: new Date(),
        dateRangeDays: 1,
      };
    }

    const dates = sortedCards.map((c) => new Date(c.createdAt));
    const minDate = new Date(Math.min(...dates.map((d) => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map((d) => d.getTime())));

    const areaMap = new Map(areas.map((a) => [a.id, a]));

    const nodes = this.positionNodesPAC(
      sortedCards,
      connections,
      areaMap,
      width,
      lineY
    );

    const lastX =
      nodes.length > 0 ? nodes[nodes.length - 1].x : this.PADDING_X;
    const totalWidth = Math.max(width, lastX + this.PADDING_X);

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const edges = this.calculateEdges(connections, nodeMap, lineY, nodeRadius);

    const dateRangeMs = maxDate.getTime() - minDate.getTime();
    const dateRangeDays = Math.max(1, dateRangeMs / 86400000);

    return {
      nodes,
      edges,
      lineY,
      startX: this.PADDING_X,
      endX: totalWidth - this.PADDING_X,
      totalWidth,
      nodeRadius,
      minDate,
      maxDate,
      dateRangeDays,
    };
  }

  private positionNodesPAC(
    cards: Card[],
    connections: CardConnection[],
    areaMap: Map<string, Area>,
    width: number,
    lineY: number
  ): TimelineNode[] {
    let baseSpacing = 140;
    if (cards.length <= 5) baseSpacing = 190;
    else if (cards.length > 20) baseSpacing = 100;
    else if (cards.length > 12) baseSpacing = 120;

    let currentX = this.PADDING_X;
    const rawX: number[] = [];

    for (let i = 0; i < cards.length; i++) {
      if (i === 0) {
        rawX.push(this.PADDING_X);
      } else {
        const timeCurr = new Date(cards[i].createdAt).getTime();
        const timePrev = new Date(cards[i - 1].createdAt).getTime();
        const diffMs =
          isNaN(timeCurr) || isNaN(timePrev) ? 0 : timeCurr - timePrev;
        const diffHours = diffMs / (1000 * 60 * 60);
        const extraSpacing = Math.min(100, Math.log1p(diffHours) * 12);
        currentX += baseSpacing + extraSpacing;
        rawX.push(currentX);
      }
    }

    const lastRawX =
      rawX.length > 0 ? rawX[rawX.length - 1] : this.PADDING_X;
    const availableWidth = width - 2 * this.PADDING_X;
    const computedSpan = lastRawX - this.PADDING_X;

    let scale = 1.0;
    if (computedSpan > 0 && lastRawX + this.PADDING_X < width) {
      scale = availableWidth / computedSpan;
    }

    const nodes: TimelineNode[] = [];
    let aboveCount = 0;
    let belowCount = 0;

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const date = new Date(card.createdAt);
      const x = this.PADDING_X + (rawX[i] - this.PADDING_X) * scale;

      let isAbove = (aboveCount + belowCount) % 2 === 0;
      if (i > 0 && Math.abs(x - nodes[i - 1].x) < 140) {
        isAbove = !nodes[i - 1].isAbove;
      }

      const hoursNum = isNaN(date.getTime()) ? 12 : date.getHours();
      const hourOffset =
        Math.sin((hoursNum / 24) * Math.PI * 2) * 15;

      const y = isAbove
        ? lineY - (this.NODE_VERTICAL_OFFSET + hourOffset)
        : lineY + (this.NODE_VERTICAL_OFFSET + hourOffset);

      if (isAbove) aboveCount++;
      else belowCount++;

      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const day = date.getDate();
      const monthLabel = date
        .toLocaleDateString('pt-BR', { month: 'short' })
        .replace('.', '');
      const formattedDate = `${day} ${monthLabel} · ${hours}:${minutes}`;

      const area = card.mainAreaId ? areaMap.get(card.mainAreaId) : null;
      const connCount = connections.filter(
        (c) => c.cardId1 === card.id || c.cardId2 === card.id
      ).length;

      nodes.push({
        id: card.id,
        card,
        x,
        y,
        isAbove,
        areaColor: area?.colorHex || '#808080',
        areaName: area?.name || 'Área Indefinida',
        dateLabel: formattedDate,
        connectionsCount: connCount,
      });
    }

    return nodes;
  }

  private calculateEdges(
    connections: CardConnection[],
    nodeMap: Map<string, TimelineNode>,
    lineY: number,
    nodeRadius: number
  ): TimelineEdge[] {
    const edges: TimelineEdge[] = [];

    for (const conn of connections) {
      const fromNode = nodeMap.get(conn.cardId1);
      const toNode = nodeMap.get(conn.cardId2);
      if (!fromNode || !toNode) continue;

      const midX = (fromNode.x + toNode.x) / 2;
      const dx = toNode.x - fromNode.x;
      const dy = toNode.y - fromNode.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const arcHeight = dist * this.ARC_HEIGHT_RATIO;

      const fromSide = fromNode.y < lineY ? 1 : -1;
      let controlY: number;
      if (fromNode.isAbove === toNode.isAbove) {
        controlY = fromNode.y - fromSide * arcHeight;
      } else {
        controlY = lineY;
      }

      edges.push({
        id: conn.id,
        connection: conn,
        fromNode,
        toNode,
        fromX: fromNode.x,
        fromY: fromNode.y,
        toX: toNode.x,
        toY: toNode.y,
        controlX: midX,
        controlY,
      });
    }

    return edges;
  }

  generateDateMarkers(nodes: TimelineNode[]): DateMarker[] {
    const markers: DateMarker[] = [];
    nodes.forEach((node, index) => {
      const date = new Date(node.card.createdAt);
      if (isNaN(date.getTime())) return;

      const prevNode = index > 0 ? nodes[index - 1] : null;
      let isMajor = false;
      if (prevNode) {
        const prevDate = new Date(prevNode.card.createdAt);
        if (!isNaN(prevDate.getTime())) {
          isMajor = prevDate.toDateString() !== date.toDateString();
        }
      } else {
        isMajor = true;
      }

      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const day = date.getDate();
      const monthLabel = date
        .toLocaleDateString('pt-BR', { month: 'short' })
        .replace('.', '');
      const label = `${day} ${monthLabel} · ${hours}:${minutes}`;

      markers.push({ x: node.x, label, isMajor });
    });
    return markers;
  }

  getQuadraticBezierPoint(
    t: number,
    p0x: number, p0y: number,
    p1x: number, p1y: number,
    p2x: number, p2y: number
  ): { x: number; y: number } {
    const u = 1 - t;
    return {
      x: u * u * p0x + 2 * u * t * p1x + t * t * p2x,
      y: u * u * p0y + 2 * u * t * p1y + t * t * p2y,
    };
  }

  getEdgeMidpoint(edge: TimelineEdge): { x: number; y: number } {
    return this.getQuadraticBezierPoint(
      0.5,
      edge.fromX, edge.fromY,
      edge.controlX, edge.controlY,
      edge.toX, edge.toY
    );
  }
}
