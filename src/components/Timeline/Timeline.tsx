import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { Card, Area, CardConnection } from '../../models';
import { useThemeContext } from '../../contexts/ThemeContext';
import { getThemeColors } from '../../utils/themeColors';
import QuickCardView from '../QuickCardView';
import {
  TimelineLayoutService,
  TimelineNode,
  TimelineEdge,
  TimelineLayout,
} from './timelineLayoutService';
import './Timeline.css';

interface TimelineProps {
  cards: Card[];
  areas: Area[];
  connections: CardConnection[];
  containerWidth?: number;
  containerHeight?: number;
  onNodeClick: (cardId: string) => void;
  onEdgeClick?: (connection: CardConnection) => void;
}

const SVG_WIDTH = 1200;
const SVG_HEIGHT = 600;
const LINE_Y = SVG_HEIGHT / 2;
const PADDING_X = 80;
const NODE_RADIUS_BASE = 8;
const MIN_ZOOM = 0.15;
const ZOOM_BTN_FACTOR = 1.3;

export const Timeline: React.FC<TimelineProps> = ({
  cards,
  areas,
  connections,
  containerWidth,
  containerHeight,
  onNodeClick,
  onEdgeClick,
}) => {
  const { theme } = useThemeContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([]);
  const [displayZoom, setDisplayZoom] = useState(1);
  const [showAreaSelector, setShowAreaSelector] = useState(false);
  const [initialFitDone, setInitialFitDone] = useState(false);
  const [quickCardId, setQuickCardId] = useState<string | null>(null);

  const nodesRef = useRef<TimelineNode[]>([]);
  const edgesRef = useRef<TimelineEdge[]>([]);
  const hoveredNodeIdRef = useRef<string | null>(null);

  const isAnyAreaSelected = selectedAreaIds.length > 0;

  const layoutService = useMemo(() => new TimelineLayoutService(), []);

  const effectiveWidth = containerWidth || SVG_WIDTH;
  const effectiveHeight = containerHeight || SVG_HEIGHT;
  const effectiveLineY = effectiveHeight / 2;

  const filteredCards = useMemo(() => {
    if (!isAnyAreaSelected) return cards;
    return cards.filter((c) =>
      c.mainAreaId ? selectedAreaIds.includes(c.mainAreaId) : false
    );
  }, [cards, selectedAreaIds, isAnyAreaSelected]);

  const layout: TimelineLayout = useMemo(() => {
    return layoutService.calculateLayout({
      cards: filteredCards,
      connections,
      areas,
      width: effectiveWidth,
      height: effectiveHeight,
    });
  }, [filteredCards, connections, areas, effectiveWidth, effectiveHeight, layoutService]);

  const { nodes, edges, lineY, startX, endX, totalWidth, minDate, maxDate, dateRangeDays } =
    layout;

  const dateMarkers = useMemo(() => {
    return layoutService.generateDateMarkers(nodes);
  }, [layoutService, nodes]);

  nodesRef.current = nodes;
  edgesRef.current = edges;

  const smallestRadius = useMemo(() => {
    if (nodes.length === 0) return NODE_RADIUS_BASE;
    return Math.min(
      ...nodes.map(
        (n) => NODE_RADIUS_BASE + Math.min(n.connectionsCount, 8) * 1.2
      )
    );
  }, [nodes]);

  const maxZoom = useMemo(() => {
    const fillScreen = Math.ceil(effectiveWidth / (2 * smallestRadius));
    return Math.max(4, Math.min(100, fillScreen));
  }, [smallestRadius, effectiveWidth]);

  const handleFitAll = useCallback(() => {
    if (!svgRef.current || !zoomRef.current || nodes.length === 0) return;
    const contentWidth = endX - startX;
    const fitScale = Math.max(
      MIN_ZOOM,
      Math.min(1.5, effectiveWidth / (contentWidth + 160))
    );
    const newX = effectiveWidth / 2 - ((startX + endX) / 2) * fitScale;
    const newY = effectiveHeight / 2 - effectiveLineY * fitScale;

    d3.select(svgRef.current)
      .transition()
      .duration(400)
      .call(
        zoomRef.current.transform,
        d3.zoomIdentity.translate(newX, newY).scale(fitScale)
      );
    setDisplayZoom(fitScale);
  }, [nodes, startX, endX, effectiveWidth, effectiveHeight, effectiveLineY]);

  const handleGoToRecent = useCallback(() => {
    if (!svgRef.current || !zoomRef.current || nodes.length === 0) return;
    const lastNode = nodes[nodes.length - 1];
    const newScale = 1.0;
    const newX = effectiveWidth * 0.75 - lastNode.x * newScale;
    const newY = effectiveHeight / 2 - effectiveLineY * newScale;

    d3.select(svgRef.current)
      .transition()
      .duration(400)
      .call(
        zoomRef.current.transform,
        d3.zoomIdentity.translate(newX, newY).scale(newScale)
      );
    setDisplayZoom(newScale);
  }, [nodes, effectiveWidth, effectiveHeight, effectiveLineY]);

  useEffect(() => {
    if (nodes.length > 0 && !initialFitDone) {
      handleFitAll();
      setInitialFitDone(true);
    }
  }, [nodes, initialFitDone, handleFitAll]);

  const toggleArea = (areaId: string) => {
    setSelectedAreaIds((prev) => {
      if (prev.includes(areaId)) {
        return prev.filter((id) => id !== areaId);
      }
      return [...prev, areaId];
    });
  };

  const viewWidth = Math.max(effectiveWidth, totalWidth);

  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const tc = getThemeColors();

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const mainGroup = svg.append('g').attr('class', 'main-group');

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([MIN_ZOOM, maxZoom])
      .on('zoom', (event) => {
        mainGroup.attr('transform', event.transform);
        setDisplayZoom(event.transform.k);
      });

    zoomRef.current = zoom;
    svg.call(zoom);

    svg.on('dblclick.zoom', null);

    const initialScale = 0.8;
    const contentCenterX = (startX + endX) / 2;
    const initialX = effectiveWidth / 2 - contentCenterX * initialScale;
    const initialY = effectiveHeight / 2 - effectiveLineY * initialScale;
    svg.call(
      zoom.transform,
      d3.zoomIdentity.translate(initialX, initialY).scale(initialScale)
    );

    // ── Função de atualização visual de hover (D3 direto, sem re-render) ──
    function applyHoverState(
      nNodes: TimelineNode[],
      nEdges: TimelineEdge[],
      nHoveredNodeId: string | null,
      nHoveredEdgeId: string | null
    ) {
      const hasHover = nHoveredNodeId !== null || nHoveredEdgeId !== null;

      nEdges.forEach((e) => {
        const isHov = nHoveredEdgeId === e.id;
        const relNode =
          nHoveredNodeId &&
          (nHoveredNodeId === e.fromNode.id || nHoveredNodeId === e.toNode.id);
        let op = 0.2;
        let sw = 1;
        if (isHov) { op = 0.9; sw = 2.5; }
        else if (relNode) { op = 0.6; sw = 1.8; }
        else if (hasHover) { op = 0.05; }
        mainGroup.select(`.tn-edge-vis-${CSS.escape(e.id)}`)
          .attr('opacity', op).attr('stroke-width', sw);

        mainGroup.select(`.tn-edge-mid-${CSS.escape(e.id)}`).remove();
        if (isHov) {
          const mid = layoutService.getEdgeMidpoint(e);
          mainGroup.append('circle')
            .attr('class', `tn-edge-mid-${CSS.escape(e.id)}`)
            .attr('cx', mid.x).attr('cy', mid.y)
            .attr('r', 4).attr('fill', e.fromNode.areaColor)
            .attr('opacity', 0.8).attr('pointer-events', 'none');
        }
      });

      nNodes.forEach((n) => {
        const isHov = nHoveredNodeId === n.id;
        const grp = mainGroup.select(`.tn-node-${CSS.escape(n.id)}`);
        if (grp.empty()) return;

        const r = NODE_RADIUS_BASE + Math.min(n.connectionsCount, 8) * 1.2;

        // Resetar ao estado padrão
        grp.attr('opacity', 1);
        grp.select('.tn-node-main').attr('r', r).attr('fill', n.areaColor).attr('stroke-width', 1.5);
        grp.select('.tn-node-glow').attr('r', r + 4).attr('opacity', 0.06);
        grp.select('.tn-node-ring').attr('r', r + 2).attr('stroke-width', 0.5).attr('opacity', 0.15);
        grp.select('.tn-node-inner').remove();
        mainGroup.select(`.tn-tick-${CSS.escape(n.id)}`).remove();

        // Só aplicar destaque no nó em hover
        if (isHov) {
          const adjR = r * 1.3;
          grp.attr('opacity', 1);
          grp.select('.tn-node-main').attr('r', adjR).attr('fill', '#ffffff').attr('stroke-width', 2.5);
          grp.select('.tn-node-glow').attr('r', adjR + 8).attr('opacity', 0.25);
          grp.select('.tn-node-ring').attr('r', adjR + 2).attr('stroke-width', 1.5).attr('opacity', 0.5);
          if (grp.select('.tn-node-inner').empty()) {
            grp.append('circle').attr('class', 'tn-node-inner').attr('r', adjR * 0.35).attr('fill', 'white').attr('opacity', 0.25);
          }
          mainGroup.insert('line', ':first-child')
            .attr('class', `tn-tick-${CSS.escape(n.id)}`)
            .attr('x1', n.x).attr('y1', n.y)
            .attr('x2', n.x).attr('y2', effectiveLineY)
            .attr('stroke', n.areaColor)
            .attr('stroke-width', 1.5)
            .attr('opacity', 0.4)
            .attr('pointer-events', 'none');
        }
      });
    }

    // ── Grid de fundo ──────────────────────────────────────────────────────
    const gridGroup = mainGroup.append('g').attr('class', 'grid');
    for (let i = -5; i <= 5; i++) {
      gridGroup
        .append('line')
        .attr('x1', -SVG_WIDTH)
        .attr('y1', effectiveLineY + i * 40)
        .attr('x2', SVG_WIDTH * 2)
        .attr('y2', effectiveLineY + i * 40)
        .attr('stroke', tc.border)
        .attr('stroke-width', 0.5)
        .attr('opacity', i === 0 ? 0.5 : 0.2);
    }

    // ── Baseline ───────────────────────────────────────────────────────────
    mainGroup
      .append('line')
      .attr('x1', startX - 100)
      .attr('y1', effectiveLineY)
      .attr('x2', endX + 100)
      .attr('y2', effectiveLineY)
      .attr('stroke', tc.border)
      .attr('stroke-width', 2.5)
      .attr('stroke-linecap', 'round');

    // ── Linhas paralelas de profundidade ──────────────────────────────────
    mainGroup
      .append('line')
      .attr('x1', startX - 80)
      .attr('y1', effectiveLineY - 8)
      .attr('x2', endX + 80)
      .attr('y2', effectiveLineY - 8)
      .attr('stroke', tc.border)
      .attr('stroke-width', 0.5)
      .attr('stroke-dasharray', '2,8')
      .attr('opacity', 0.4);

    mainGroup
      .append('line')
      .attr('x1', startX - 80)
      .attr('y1', effectiveLineY + 8)
      .attr('x2', endX + 80)
      .attr('y2', effectiveLineY + 8)
      .attr('stroke', tc.border)
      .attr('stroke-width', 0.5)
      .attr('stroke-dasharray', '2,8')
      .attr('opacity', 0.4);

    // ── Seta final ────────────────────────────────────────────────────────
    mainGroup
      .append('polygon')
      .attr(
        'points',
        `${endX + 110},${effectiveLineY - 5} ${endX + 125},${effectiveLineY} ${endX + 110},${effectiveLineY + 5}`
      )
      .attr('fill', tc.accentPrimary)
      .attr('opacity', 0.6);

    // ── Marcadores de data (alinhados aos nós) ────────────────────────────
    dateMarkers.forEach((marker) => {
      const markerGroup = mainGroup.append('g');

      markerGroup
        .append('line')
        .attr('x1', marker.x)
        .attr('y1', effectiveLineY - (marker.isMajor ? 14 : 7))
        .attr('x2', marker.x)
        .attr('y2', effectiveLineY + (marker.isMajor ? 14 : 7))
        .attr('stroke', marker.isMajor ? tc.textTertiary : tc.border)
        .attr('stroke-width', marker.isMajor ? 2 : 1)
        .attr('stroke-linecap', 'round');

      if (marker.isMajor) {
        markerGroup
          .append('circle')
          .attr('cx', marker.x)
          .attr('cy', effectiveLineY)
          .attr('r', 3)
          .attr('fill', tc.textTertiary);
      }

      markerGroup
        .append('text')
        .attr('x', marker.x)
        .attr('y', effectiveLineY + 20)
        .attr('text-anchor', 'middle')
        .attr('fill', marker.isMajor ? tc.textTertiary : tc.textSecondary)
        .attr('font-size', marker.isMajor ? 11 : 9)
        .attr('font-weight', marker.isMajor ? '600' : '400')
        .text(marker.label);
    });

    // ── Arestas (arcos Bézier) ────────────────────────────────────────────
    edges.forEach((edge) => {
      const strokeColor = edge.fromNode.areaColor;
      const pathD = `M ${edge.fromX} ${edge.fromY} Q ${edge.controlX} ${edge.controlY} ${edge.toX} ${edge.toY}`;

      // Ghost path para clique (larga)
      mainGroup
        .append('path')
        .attr('d', pathD)
        .attr('fill', 'none')
        .attr('stroke', 'transparent')
        .attr('stroke-width', 20)
        .attr('cursor', 'pointer')
        .on('mouseenter', () => {
          const hn = hoveredNodeIdRef.current;
          applyHoverState(nodesRef.current, edgesRef.current, hn, edge.id);
          setHoveredEdgeId(edge.id);
        })
        .on('mouseleave', () => {
          const hn = hoveredNodeIdRef.current;
          applyHoverState(nodesRef.current, edgesRef.current, hn, null);
          setHoveredEdgeId(null);
        })
        .on('click', () => onEdgeClick?.(edge.connection));

      // Path visível
      mainGroup
        .append('path')
        .attr('class', `tn-edge-vis-${CSS.escape(edge.id)}`)
        .attr('d', pathD)
        .attr('fill', 'none')
        .attr('stroke', strokeColor)
        .attr('stroke-width', 1)
        .attr('opacity', 0.2)
        .attr('stroke-linecap', 'round')
        .attr('pointer-events', 'none');
    });

    // ── Nós ───────────────────────────────────────────────────────────────
    nodes.forEach((node) => {
      const radius =
        NODE_RADIUS_BASE + Math.min(node.connectionsCount, 8) * 1.2;

      const nodeGroup = mainGroup
        .append('g')
        .attr('class', `tn-node tn-node-${CSS.escape(node.id)}`)
        .attr('transform', `translate(${node.x}, ${node.y})`)
        .attr('cursor', 'pointer')
        .on('click', () => {
          if ((nodeGroup as any).__clickTimer) {
            clearTimeout((nodeGroup as any).__clickTimer);
            (nodeGroup as any).__clickTimer = null;
            onNodeClick(node.id);
          } else {
            (nodeGroup as any).__clickTimer = window.setTimeout(() => {
              (nodeGroup as any).__clickTimer = null;
              setQuickCardId(node.id);
            }, 300);
          }
        })
        .on('mouseenter', () => {
          hoveredNodeIdRef.current = node.id;
          applyHoverState(nodesRef.current, edgesRef.current, node.id, null);
          setHoveredNodeId(node.id);
        })
        .on('mouseleave', () => {
          hoveredNodeIdRef.current = null;
          applyHoverState(nodesRef.current, edgesRef.current, null, null);
          setHoveredNodeId(null);
        });

      // Glow externo
      nodeGroup
        .append('circle')
        .attr('class', 'tn-node-glow')
        .attr('r', radius + 4)
        .attr('fill', node.areaColor)
        .attr('opacity', 0.06);

      // Anel externo
      nodeGroup
        .append('circle')
        .attr('class', 'tn-node-ring')
        .attr('r', radius + 2)
        .attr('fill', 'none')
        .attr('stroke', node.areaColor)
        .attr('stroke-width', 0.5)
        .attr('opacity', 0.15);

      // Círculo principal
      nodeGroup
        .append('circle')
        .attr('class', 'tn-node-main')
        .attr('r', radius)
        .attr('fill', node.areaColor)
        .attr('stroke', tc.border)
        .attr('stroke-width', 1.5);

      // Label do nó
      const labelOffset = radius + 10;
      nodeGroup
        .append('text')
        .attr('class', 'tn-node-label')
        .attr('y', node.isAbove ? -labelOffset : labelOffset)
        .attr('text-anchor', 'middle')
        .attr('fill', node.areaColor)
        .attr('font-size', 8)
        .attr('font-weight', '500')
        .attr('opacity', 0.7)
        .text(
          node.card.title.length > 16
            ? node.card.title.substring(0, 14) + '...'
            : node.card.title
        );
    });

    // ── Marcador "HOJE" ───────────────────────────────────────────────────
    const today = new Date();
    if (today >= minDate && today <= maxDate) {
      const daysSinceMin =
        (today.getTime() - minDate.getTime()) / 86400000;
      const rangeDaysCalc =
        (maxDate.getTime() - minDate.getTime()) / 86400000 || 1;
      const pixelsPerDayCalc = (endX - startX) / rangeDaysCalc;
      const todayX = startX + daysSinceMin * pixelsPerDayCalc;

      mainGroup
        .append('line')
        .attr('x1', todayX)
        .attr('y1', effectiveLineY - 40)
        .attr('x2', todayX)
        .attr('y2', effectiveLineY + 40)
        .attr('stroke', tc.accentPrimary)
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '6,4')
        .attr('opacity', 0.5);

      mainGroup
        .append('rect')
        .attr('x', todayX - 22)
        .attr('y', effectiveLineY - 52)
        .attr('width', 44)
        .attr('height', 18)
        .attr('rx', 4)
        .attr('fill', tc.accentPrimary)
        .attr('opacity', 0.15)
        .attr('stroke', tc.accentPrimary)
        .attr('stroke-width', 1);

      mainGroup
        .append('text')
        .attr('x', todayX)
        .attr('y', effectiveLineY - 40)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', tc.accentPrimary)
        .attr('font-size', 10)
        .attr('font-weight', '700')
        .text('HOJE');
    }
  }, [
    nodes,
    edges,
    dateMarkers,
    startX,
    endX,
    effectiveLineY,
    effectiveWidth,
    effectiveHeight,
    minDate,
    maxDate,
    isAnyAreaSelected,
    onNodeClick,
    onEdgeClick,
    layoutService,
    theme,
  ]);

  const handleZoomIn = () => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(200)
      .call(zoomRef.current.scaleBy, ZOOM_BTN_FACTOR);
  };

  const handleZoomOut = () => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(200)
      .call(zoomRef.current.scaleBy, 1 / ZOOM_BTN_FACTOR);
  };

  const quickCard = useMemo(() => {
    if (!quickCardId) return null;
    return cards.find((c) => c.id === quickCardId) || null;
  }, [quickCardId, cards]);

  const quickNode = quickCardId
    ? nodes.find((n) => n.id === quickCardId) || null
    : null;

  const quickConnCount = quickNode?.connectionsCount || 0;

  return (
    <div className="timeline-container">
      {/* ── Controles de zoom ────────────────────────────────────────────── */}
      <div className="timeline-controls">
        <button
          className="timeline-control-btn"
          onClick={handleZoomOut}
          disabled={displayZoom <= MIN_ZOOM}
          aria-label="Diminuir zoom"
        >
          <span>−</span>
        </button>
        <button
          className="timeline-control-btn timeline-control-reset"
          onClick={handleFitAll}
          disabled={nodes.length === 0}
          aria-label="Enquadrar tudo"
        >
          <span className="timeline-control-percent">
            {Math.round(displayZoom * 100)}%
          </span>
        </button>
        <button
          className="timeline-control-btn"
          onClick={handleZoomIn}
          disabled={displayZoom >= maxZoom}
          aria-label="Aumentar zoom"
        >
          <span>+</span>
        </button>
        <button
          className="timeline-control-btn"
          onClick={handleGoToRecent}
          disabled={nodes.length === 0}
          aria-label="Ver mais recentes"
          title="Ver mais recentes"
        >
          <span className="timeline-control-recent">→|</span>
        </button>
      </div>

      {/* ── Seletor de áreas ─────────────────────────────────────────────── */}
      <div className="timeline-area-selector">
        <button
          className="timeline-area-toggle"
          onClick={() => setShowAreaSelector(!showAreaSelector)}
          aria-expanded={showAreaSelector}
        >
          <span className="timeline-area-toggle-icon">◉</span>
          <span>Áreas</span>
          <span className="timeline-area-count">{selectedAreaIds.length}</span>
          <span
            className={`timeline-area-arrow ${showAreaSelector ? 'open' : ''}`}
          >
            ▼
          </span>
        </button>

        {showAreaSelector && (
          <div className="timeline-area-dropdown">
            {areas.map((area) => {
              const isSelected = selectedAreaIds.includes(area.id);

              return (
                <button
                  key={area.id}
                  className={`timeline-area-option ${
                    isSelected ? 'selected' : ''
                  }`}
                  onClick={() => toggleArea(area.id)}
                  style={{
                    borderColor: isSelected
                      ? area.colorHex
                      : 'transparent',
                    color: isSelected
                      ? area.colorHex
                      : 'var(--eruditor-text-secondary)',
                  }}
                >
                  <span
                    className="timeline-area-dot"
                    style={{ backgroundColor: area.colorHex }}
                  />
                  <span>{area.name}</span>
                  {isSelected && (
                    <span className="timeline-area-check">✓</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <QuickCardView
        card={quickCard}
        areaName={quickNode?.areaName || ''}
        areaColor={quickNode?.areaColor || ''}
        connectionsCount={quickConnCount}
        isOpen={quickCardId !== null}
        onDismiss={() => setQuickCardId(null)}
        onViewDetails={(id) => { setQuickCardId(null); onNodeClick(id); }}
      />

      {/* ── SVG ──────────────────────────────────────────────────────────── */}
      <div ref={containerRef} className="timeline-svg-wrapper">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewWidth} ${effectiveHeight}`}
          preserveAspectRatio="xMidYMid meet"
          className="timeline-svg"
        />
      </div>

      {/* ── Legenda ──────────────────────────────────────────────────────── */}
      {nodes.length > 0 && (
        <div className="timeline-legend">
          <span>
            {nodes.length} cartão{nodes.length !== 1 ? 's' : ''}
          </span>
          <span>·</span>
          <span>
            {edges.length} conex{edges.length !== 1 ? 'ões' : 'ão'}
          </span>
          <span>·</span>
          <span>
            {minDate.toLocaleDateString('pt-BR', {
              month: 'short',
              year: 'numeric',
            })}
            {' — '}
            {maxDate.toLocaleDateString('pt-BR', {
              month: 'short',
              year: 'numeric',
            })}
          </span>
        </div>
      )}

      {/* ── Estado vazio ─────────────────────────────────────────────────── */}
      {nodes.length === 0 && (
        <div className="timeline-empty">
          <div className="timeline-empty-icon">⏱️</div>
          <h3>Linha do Tempo Vazia</h3>
          <p>
            Crie cartões para visualizar seu aprendizado ao longo do tempo.
          </p>
        </div>
      )}
    </div>
  );
};

export default Timeline;
