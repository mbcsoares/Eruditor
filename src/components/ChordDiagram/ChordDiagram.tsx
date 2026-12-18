import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { Card, Area, CardConnection } from '../../models';
import { useThemeContext } from '../../contexts/ThemeContext';
import { getThemeColors } from '../../utils/themeColors';
import QuickCardView from '../QuickCardView';
import './ChordDiagram.css';

interface NodePosition {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  title: string;
  areaName: string;
  mainAreaId: string | null;
  secondaryAreaIds: string[];
}

interface ConnectionPath {
  conn: CardConnection;
  node1: NodePosition;
  node2: NodePosition;
  pathD: string;
}

interface ChordDiagramProps {
  cards: Card[];
  areas: Area[];
  connections: CardConnection[];
  onNodeClick: (cardId: string) => void;
  onAreaClick?: (areaId: string) => void;
}

const WHEEL_RADIUS = 240;
const SVG_SIZE = 600;
const CENTER = SVG_SIZE / 2;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3.0;

function getControlPoint(
  x1: number, y1: number,
  x2: number, y2: number
): { x: number; y: number } {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const dist = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  const curvature = Math.min(dist * 0.18, 65);

  const dx = x2 - x1;
  const dy = y2 - y1;
  const perpX = -dy / (dist || 1);
  const perpY = dx / (dist || 1);

  return {
    x: midX * 0.3 + perpX * curvature * 0.25,
    y: midY * 0.3 + perpY * curvature * 0.25,
  };
}

function buildBezierPath(
  x1: number, y1: number,
  cx: number, cy: number,
  x2: number, y2: number
): string {
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

function angleToRad(deg: number): number {
  return ((deg - 90) * Math.PI) / 180;
}

export const ChordDiagram: React.FC<ChordDiagramProps> = ({
  cards,
  areas,
  connections,
  onNodeClick,
  onAreaClick,
}) => {
  const { theme } = useThemeContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([]);
  const [displayZoom, setDisplayZoom] = useState(1);
  const [quickCardId, setQuickCardId] = useState<string | null>(null);

  const hoveredCardIdRef = useRef<string | null>(null);
  const hoveredEdgeIdRef = useRef<string | null>(null);
  const zoomStateRef = useRef<d3.ZoomTransform | null>(null);

  const isAnyAreaSelected = selectedAreaIds.length > 0;

  const nodePositions = useMemo(() => {
    const positions: Record<string, NodePosition> = {};
    if (areas.length === 0) return positions;

    const cardsByArea: Record<string, Card[]> = {};
    const undefinedAreaCards: Card[] = [];

    areas.forEach((a) => {
      cardsByArea[a.id] = [];
    });

    cards.forEach((card) => {
      if (card.mainAreaId && cardsByArea[card.mainAreaId]) {
        cardsByArea[card.mainAreaId].push(card);
      } else {
        undefinedAreaCards.push(card);
      }
    });

    const sectorAngle = 360 / areas.length;

    areas.forEach((area, areaIdx) => {
      const areaCards = cardsByArea[area.id] || [];
      const sortedCards = [...areaCards].sort((a, b) =>
        a.title.localeCompare(b.title)
      );
      const startAngle = areaIdx * sectorAngle;

      if (sortedCards.length === 0) return;

      sortedCards.forEach((card, cardIdx) => {
        let angleDeg: number;

        if (sortedCards.length === 1) {
          angleDeg = startAngle + sectorAngle / 2;
        } else {
          const padding = Math.min(14, sectorAngle * 0.2);
          const minAngle = startAngle + padding;
          const maxAngle = startAngle + sectorAngle - padding;
          angleDeg =
            minAngle +
            (cardIdx / (sortedCards.length - 1)) * (maxAngle - minAngle);
        }

        const angleRad = angleToRad(angleDeg);
        const connectionsCount = connections.filter(
          (c) => c.cardId1 === card.id || c.cardId2 === card.id
        ).length;
        const radius = 8 + Math.min(connectionsCount, 8) * 1.6;

        positions[card.id] = {
          id: card.id,
          x: WHEEL_RADIUS * Math.cos(angleRad),
          y: WHEEL_RADIUS * Math.sin(angleRad),
          radius,
          color: area.colorHex,
          title: card.title,
          areaName: area.name,
          mainAreaId: card.mainAreaId,
          secondaryAreaIds: [],
        };
      });
    });

    if (undefinedAreaCards.length > 0) {
      undefinedAreaCards.forEach((card, idx) => {
        const angleDeg = (idx / undefinedAreaCards.length) * 360;
        const angleRad = angleToRad(angleDeg);

        positions[card.id] = {
          id: card.id,
          x: WHEEL_RADIUS * 0.5 * Math.cos(angleRad),
          y: WHEEL_RADIUS * 0.5 * Math.sin(angleRad),
          radius: 6,
          color: 'var(--eruditor-text-tertiary)',
          title: card.title,
          areaName: 'Área Indefinida',
          mainAreaId: null,
          secondaryAreaIds: [],
        };
      });
    }

    return positions;
  }, [cards, areas, connections]);

  const connectionPaths = useMemo(() => {
    return connections
      .map((conn) => {
        const node1 = nodePositions[conn.cardId1];
        const node2 = nodePositions[conn.cardId2];
        if (!node1 || !node2) return null;

        const control = getControlPoint(node1.x, node1.y, node2.x, node2.y);
        const pathD = buildBezierPath(
          node1.x, node1.y,
          control.x, control.y,
          node2.x, node2.y
        );

        return { conn, node1, node2, pathD } as ConnectionPath;
      })
      .filter(Boolean) as ConnectionPath[];
  }, [connections, nodePositions]);

  const isNodeActive = useCallback(
    (node: NodePosition): boolean => {
      if (!isAnyAreaSelected) return true;
      return (
        selectedAreaIds.includes(node.mainAreaId || '') ||
        node.secondaryAreaIds.some((id) => selectedAreaIds.includes(id))
      );
    },
    [isAnyAreaSelected, selectedAreaIds]
  );

  const handleAreaClick = (areaId: string) => {
    setSelectedAreaIds((prev) => {
      if (prev.includes(areaId)) {
        return prev.filter((id) => id !== areaId);
      }
      return [...prev, areaId];
    });
    onAreaClick?.(areaId);
  };

  const handleClearFilters = () => {
    setSelectedAreaIds([]);
  };

  useEffect(() => {
    if (!svgRef.current || areas.length === 0) return;

    const tc = getThemeColors();
    const svg = d3.select(svgRef.current);

    // Salvar zoom antes de limpar para restaurar depois
    const savedTransform = zoomStateRef.current;

    svg.selectAll('*').remove();

    const mainGroup = svg.append('g').attr('class', 'main-group');

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([MIN_ZOOM, MAX_ZOOM])
      .on('zoom', (event) => {
        mainGroup.attr('transform', event.transform);
        zoomStateRef.current = event.transform;
        setDisplayZoom(event.transform.k);
      });

    zoomRef.current = zoom;
    svg.call(zoom);

    // Desabilitar dblclick do zoom para usar double-click nos nós
    svg.on('dblclick.zoom', null);

    // Restaurar zoom salvo, ou ir para posição inicial
    if (savedTransform) {
      svg.call(zoom.transform, savedTransform);
    } else {
      svg.call(zoom.transform, d3.zoomIdentity.translate(CENTER, CENTER));
    }

    // ── Função de atualização visual de hover (D3 direto, sem re-render) ──
    function applyHoverState(
      hCardId: string | null,
      hEdgeId: string | null
    ) {
      const hasHover = hCardId !== null || hEdgeId !== null;

      connectionPaths.forEach(({ conn, node1, node2 }) => {
        const isEdgeHov = hEdgeId === conn.id;
        const relNode =
          hCardId &&
          (hCardId === node1.id || hCardId === node2.id);
        const isHl = isEdgeHov || relNode;
        const isConnActive =
          isNodeActive(node1) && isNodeActive(node2);

        let strokeColor = tc.border;
        if (isHl) {
          strokeColor = isEdgeHov
            ? tc.accentCiano
            : hCardId === node1.id
            ? node1.color
            : node2.color;
        } else if (isConnActive) {
          strokeColor = tc.textSecondary;
        }

        const op = isHl ? 0.9 : isConnActive ? 0.35 : 0.04;
        const sw = isHl ? (isEdgeHov ? 3 : 2) : isConnActive ? 1 : 0.4;

        mainGroup
          .select(`.cd-edge-${CSS.escape(conn.id)}`)
          .attr('stroke', strokeColor)
          .attr('opacity', op)
          .attr('stroke-width', sw);
      });

      Object.values(nodePositions).forEach((pos) => {
        const isHov = hCardId === pos.id;
        const isActive = isNodeActive(pos);
        const grp = mainGroup.select(
          `.cd-node-${CSS.escape(pos.id)}`
        );
        if (grp.empty()) return;

        const r = pos.radius;

        // Sempre resetar para o estado padrão primeiro
        const defaultOpacity = isActive ? 1 : 0.1;
        grp.attr('opacity', defaultOpacity);
        grp.select('.cd-node-glow').attr('r', r + 5).attr('opacity', 0.08);
        grp.select('.cd-node-ring').attr('r', r + 2).attr('stroke-width', 0.5).attr('opacity', 0.2);
        grp.select('.cd-node-main').attr('r', r).attr('fill', pos.color).attr('stroke', tc.border).attr('stroke-width', 1.5);
        grp.select('.cd-node-inner').remove();
        grp.select('.cd-node-text').attr('opacity', defaultOpacity < 1 ? 0 : 0.6).attr('font-size', 9).attr('font-weight', '500').attr('fill', tc.textTertiary);

        // Só aplicar destaque no nó em hover
        if (isHov) {
          const adjR = r * 1.3;
          grp.attr('opacity', 1);
          grp.select('.cd-node-glow').attr('r', adjR + 10).attr('opacity', 0.25);
          grp.select('.cd-node-ring').attr('r', adjR + 2).attr('stroke-width', 1.5).attr('opacity', 0.6);
          grp.select('.cd-node-main').attr('r', adjR).attr('fill', '#ffffff').attr('stroke', pos.color).attr('stroke-width', 2.5);
          if (grp.select('.cd-node-inner').empty()) {
            grp.append('circle').attr('class', 'cd-node-inner').attr('r', adjR * 0.35).attr('fill', 'white').attr('opacity', 0.3);
          }
          grp.select('.cd-node-text').attr('opacity', 1).attr('font-size', 11).attr('font-weight', '700').attr('fill', '#ffffff');
        }
      });
    }

    const gridGroup = mainGroup.append('g').attr('class', 'grid');

    for (let i = -4; i <= 4; i++) {
      gridGroup
        .append('line')
        .attr('x1', -500)
        .attr('y1', i * 60)
        .attr('x2', 500)
        .attr('y2', i * 60)
        .attr('stroke', tc.divider)
        .attr('stroke-width', 0.3)
        .attr('opacity', 0.3);

      gridGroup
        .append('line')
        .attr('x1', i * 60)
        .attr('y1', -500)
        .attr('x2', i * 60)
        .attr('y2', 500)
        .attr('stroke', tc.divider)
        .attr('stroke-width', 0.3)
        .attr('opacity', 0.3);
    }

    const sectorAngle = 360 / areas.length;

    areas.forEach((area, idx) => {
      const startAngle = idx * sectorAngle;
      const isSelected = selectedAreaIds.includes(area.id);

      const arc = d3
        .arc()
        .innerRadius(45)
        .outerRadius(WHEEL_RADIUS)
        .startAngle((startAngle * Math.PI) / 180)
        .endAngle(((startAngle + sectorAngle) * Math.PI) / 180);

      mainGroup
        .append('path')
        .attr('d', arc as any)
        .attr('fill', area.colorHex)
        .attr('opacity', isAnyAreaSelected ? (isSelected ? 0.1 : 0.02) : 0.05)
        .attr('cursor', 'pointer')
        .on('click', () => handleAreaClick(area.id));

      const dividerAngleRad = angleToRad(startAngle);

      mainGroup
        .append('line')
        .attr('x1', 45 * Math.cos(dividerAngleRad))
        .attr('y1', 45 * Math.sin(dividerAngleRad))
        .attr('x2', WHEEL_RADIUS * Math.cos(dividerAngleRad))
        .attr('y2', WHEEL_RADIUS * Math.sin(dividerAngleRad))
        .attr('stroke', isSelected ? area.colorHex + '40' : tc.divider)
        .attr('stroke-width', isSelected ? 1.5 : 0.8)
        .attr('stroke-dasharray', isSelected ? 'none' : '4,4')
        .attr('opacity', isAnyAreaSelected ? (isSelected ? 0.8 : 0.3) : 0.5);

      const labelRad = angleToRad(startAngle + sectorAngle / 2);
      const labelRadius = WHEEL_RADIUS * 0.7;

      mainGroup
        .append('text')
        .attr('x', labelRadius * Math.cos(labelRad))
        .attr('y', labelRadius * Math.sin(labelRad))
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', isSelected ? '#ffffff' : area.colorHex)
        .attr('font-size', isSelected ? 10 : 9)
        .attr('font-weight', '700')
        .attr('letter-spacing', '1px')
        .attr('opacity', isAnyAreaSelected ? (isSelected ? 1 : 0.2) : 0.7)
        .attr('cursor', 'pointer')
        .text(area.name.toUpperCase())
        .on('click', () => handleAreaClick(area.id));

      const outerLabelRadius = WHEEL_RADIUS + 18;
      mainGroup
        .append('text')
        .attr('x', outerLabelRadius * Math.cos(labelRad))
        .attr('y', outerLabelRadius * Math.sin(labelRad))
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', isSelected ? '#ffffff' : area.colorHex)
        .attr('font-size', 8)
        .attr('font-weight', '600')
        .attr('opacity', isAnyAreaSelected ? (isSelected ? 0.8 : 0.15) : 0.5)
        .text(area.name.toUpperCase());
    });

    mainGroup
      .append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', WHEEL_RADIUS)
      .attr('fill', 'none')
      .attr('stroke', tc.border)
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4,6')
      .attr('opacity', 0.6);

    mainGroup
      .append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', WHEEL_RADIUS * 0.6)
      .attr('fill', 'none')
      .attr('stroke', tc.border)
      .attr('stroke-width', 0.5)
      .attr('stroke-dasharray', '2,4')
      .attr('opacity', 0.3);

    const coreGroup = mainGroup
      .append('g')
      .attr('cursor', 'pointer')
      .on('click', handleClearFilters);

    coreGroup
      .append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', 28)
      .attr('fill', tc.bgSecondary)
      .attr('stroke', isAnyAreaSelected ? tc.accentPrimary : tc.border)
      .attr('stroke-width', isAnyAreaSelected ? 3 : 1.5);

    coreGroup
      .append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', 22)
      .attr('fill', 'none')
      .attr('stroke', isAnyAreaSelected ? tc.accentPrimary : tc.divider)
      .attr('stroke-width', 0.5)
      .attr('opacity', 0.5);

    coreGroup
      .append('text')
      .attr('x', 0)
      .attr('y', -3)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'middle')
      .attr('fill', isAnyAreaSelected ? tc.accentPrimary : tc.textTertiary)
      .attr('font-size', 8)
      .attr('font-weight', '900')
      .attr('letter-spacing', '2px')
      .text(isAnyAreaSelected ? 'LIMPAR' : 'ERUDITOR');

    if (isAnyAreaSelected) {
      coreGroup
        .append('text')
        .attr('x', 0)
        .attr('y', 8)
        .attr('text-anchor', 'middle')
        .attr('font-size', 10)
        .attr('font-weight', 'bold')
        .attr('fill', tc.accentPrimary)
        .text(String(selectedAreaIds.length));
    }

    connectionPaths.forEach(({ conn, node1, node2, pathD }) => {
      const isNode1Active = isNodeActive(node1);
      const isNode2Active = isNodeActive(node2);
      const isConnActive = isNode1Active && isNode2Active;

      mainGroup
        .append('path')
        .attr('class', `cd-edge cd-edge-${CSS.escape(conn.id)}`)
        .attr('d', pathD)
        .attr('fill', 'none')
        .attr('stroke', isConnActive ? tc.textSecondary : tc.border)
        .attr('stroke-width', isConnActive ? 1 : 0.4)
        .attr('opacity', isConnActive ? 0.35 : 0.04)
        .attr('cursor', 'pointer')
        .attr('stroke-linecap', 'round')
        .on('mouseenter', () => {
          const hc = hoveredCardIdRef.current;
          hoveredEdgeIdRef.current = conn.id;
          applyHoverState(hc, conn.id);
          setHoveredEdgeId(conn.id);
        })
        .on('mouseleave', () => {
          hoveredEdgeIdRef.current = null;
          const hc = hoveredCardIdRef.current;
          applyHoverState(hc, null);
          setHoveredEdgeId(null);
        });
    });

    Object.values(nodePositions).forEach((pos) => {
      const isActive = isNodeActive(pos);
      const defaultTextOpacity = cards.length < 25 ? 0.6 : 0;

      const nodeGroup = mainGroup
        .append('g')
        .attr('class', `cd-node cd-node-${CSS.escape(pos.id)}`)
        .attr('transform', `translate(${pos.x}, ${pos.y})`)
        .attr('opacity', isActive ? 1 : 0.1)
        .attr('cursor', 'pointer')
        .on('click', () => {
          if ((nodeGroup as any).__clickTimer) {
            clearTimeout((nodeGroup as any).__clickTimer);
            (nodeGroup as any).__clickTimer = null;
            onNodeClick(pos.id);
          } else {
            (nodeGroup as any).__clickTimer = window.setTimeout(() => {
              (nodeGroup as any).__clickTimer = null;
              setQuickCardId(pos.id);
            }, 300);
          }
        })
        .on('mouseenter', () => {
          hoveredCardIdRef.current = pos.id;
          applyHoverState(pos.id, hoveredEdgeIdRef.current);
          setHoveredCardId(pos.id);
        })
        .on('mouseleave', () => {
          hoveredCardIdRef.current = null;
          applyHoverState(null, hoveredEdgeIdRef.current);
          setHoveredCardId(null);
        });

      nodeGroup
        .append('circle')
        .attr('class', 'cd-node-glow')
        .attr('r', pos.radius + 5)
        .attr('fill', pos.color)
        .attr('opacity', 0.08);

      nodeGroup
        .append('circle')
        .attr('class', 'cd-node-ring')
        .attr('r', pos.radius + 2)
        .attr('fill', 'none')
        .attr('stroke', pos.color)
        .attr('stroke-width', 0.5)
        .attr('opacity', 0.2);

      nodeGroup
        .append('circle')
        .attr('class', 'cd-node-main')
        .attr('r', pos.radius)
        .attr('fill', pos.color)
        .attr('stroke', tc.border)
        .attr('stroke-width', 1.5);

      nodeGroup
        .append('text')
        .attr('class', 'cd-node-text')
        .attr('y', -pos.radius - 14)
        .attr('text-anchor', 'middle')
        .attr('fill', tc.textTertiary)
        .attr('font-size', 9)
        .attr('font-weight', '500')
        .attr('opacity', defaultTextOpacity)
        .text(
          pos.title.length > 18
            ? pos.title.substring(0, 16) + '...'
            : pos.title
        );
    });
  }, [
    areas,
    cards,
    connections,
    connectionPaths,
    nodePositions,
    selectedAreaIds,
    isAnyAreaSelected,
    isNodeActive,
    onNodeClick,
    theme,
  ]);

  const handleZoomIn = () => {
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition().duration(200).call(zoomRef.current.scaleBy, 1.3);
  };

  const handleZoomOut = () => {
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition().duration(200).call(zoomRef.current.scaleBy, 0.7);
  };

  const handleReset = () => {
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current);
    svg
      .transition()
      .duration(300)
      .call(zoomRef.current.transform, d3.zoomIdentity.translate(CENTER, CENTER));
    setDisplayZoom(1);
  };

  const quickCard = useMemo(() => {
    if (!quickCardId) return null;
    return cards.find((c) => c.id === quickCardId) || null;
  }, [quickCardId, cards]);

  const quickNode = quickCardId ? nodePositions[quickCardId] : null;

  const quickConnections = useMemo(() => {
    if (!quickCardId) return 0;
    return connections.filter(
      (c) => c.cardId1 === quickCardId || c.cardId2 === quickCardId
    ).length;
  }, [quickCardId, connections]);

  return (
    <div className="chord-diagram-container">
      <div className="chord-controls">
        <button
          className="chord-control-btn"
          onClick={handleZoomOut}
          disabled={displayZoom <= MIN_ZOOM}
          aria-label="Diminuir zoom"
        >
          <span className="chord-control-icon">−</span>
        </button>
        <button
          className="chord-control-btn chord-control-reset"
          onClick={handleReset}
          aria-label="Resetar zoom"
        >
          <span className="chord-control-percent">{Math.round(displayZoom * 100)}%</span>
        </button>
        <button
          className="chord-control-btn"
          onClick={handleZoomIn}
          disabled={displayZoom >= MAX_ZOOM}
          aria-label="Aumentar zoom"
        >
          <span className="chord-control-icon">+</span>
        </button>
      </div>

      <QuickCardView
        card={quickCard}
        areaName={quickNode?.areaName || ''}
        areaColor={quickNode?.color || ''}
        connectionsCount={quickConnections}
        isOpen={quickCardId !== null}
        onDismiss={() => setQuickCardId(null)}
        onViewDetails={(id) => { setQuickCardId(null); onNodeClick(id); }}
      />

      <div ref={containerRef} className="chord-svg-wrapper">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          preserveAspectRatio="xMidYMid meet"
          className="chord-svg"
        />
      </div>

      <div className="chord-legend">
        <p className="chord-legend-text">
          Arraste para navegar · Scroll para zoom · Clique nas áreas para filtrar · Clique no nó para abrir
        </p>
      </div>
    </div>
  );
};

export default ChordDiagram;
