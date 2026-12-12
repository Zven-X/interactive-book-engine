import { book } from '../book';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Network,
  Stamp,
  X,
} from 'lucide-react';
import type {
  ActData,
  ActId,
  ChapterData,
  GraphEdge,
  GraphNode,
} from '../types';
import type { EarnedSeal } from '../hooks/useProgress';

interface KnowledgeGraphModalProps {
  isOpen: boolean;
  onClose: () => void;
  acts: ActData[];
  chapters: ChapterData[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  earnedSeals: Record<string, EarnedSeal>;
  onJumpToChapter: (chapterId: string) => void;
}

export const KnowledgeGraphModal: React.FC<KnowledgeGraphModalProps> = ({
  isOpen,
  onClose,
  acts,
  chapters,
  nodes,
  edges,
  earnedSeals,
  onJumpToChapter,
}) => {
  const [actFilter, setActFilter] = useState<'all' | ActId>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    nodes[0]?.id ?? '',
  );
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const actMap = useMemo(() => {
    const map = new Map<ActId, ActData>();
    acts.forEach((a) => map.set(a.id, a));
    return map;
  }, [acts]);

  const chapterMap = useMemo(() => {
    const map = new Map<string, ChapterData>();
    chapters.forEach((c) => map.set(c.id, c));
    return map;
  }, [chapters]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const activeNodeId = hoveredNodeId ?? selectedNodeId;
  const activeNode = nodeMap.get(activeNodeId) ?? nodes[0] ?? null;

  const { upstreamEdges, downstreamEdges, connectedNodeIds } = useMemo(() => {
    const up: GraphEdge[] = [];
    const down: GraphEdge[] = [];
    const connected = new Set<string>();
    if (!activeNode) {
      return { upstreamEdges: up, downstreamEdges: down, connectedNodeIds: connected };
    }
    connected.add(activeNode.id);
    for (const edge of edges) {
      if (edge.to === activeNode.id) {
        up.push(edge);
        connected.add(edge.from);
      } else if (edge.from === activeNode.id) {
        down.push(edge);
        connected.add(edge.to);
      }
    }
    return {
      upstreamEdges: up,
      downstreamEdges: down,
      connectedNodeIds: connected,
    };
  }, [activeNode, edges]);

  if (!isOpen) return null;

  const isNodeVisibleInFilter = (node: GraphNode) =>
    actFilter === 'all' || node.actId === actFilter;

  const handleJump = (chapterId: string) => {
    onClose();
    window.setTimeout(() => {
      onJumpToChapter(chapterId);
    }, 80);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={book.copy.graphAria}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/65 p-3 backdrop-blur-sm sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#D6C9B4] bg-[#F6F1E7] shadow-2xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD5C3] bg-[#FBF8F2] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#B8432E]/10 text-[#B8432E]">
              <Network className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif text-lg font-bold tracking-[0.06em] text-[#1F1D1A] sm:text-xl">
                全书 14 概念因果图谱
              </h2>
              <p className="text-xs text-[#57524A]">
                点击或悬停任意概念节点，追踪上游成因（青绿）与下游推论（朱砂）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭因果图谱"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DFD5C3] bg-[#F6F1E7] text-[#57524A] transition hover:border-[#1F1D1A] hover:text-[#1F1D1A] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Act Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DBC8] bg-[#F6F1E7] px-5 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActFilter('all')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                actFilter === 'all'
                  ? 'bg-[#1F1D1A] text-[#FBF8F2]'
                  : 'border border-[#DFD5C3] bg-[#FBF8F2] text-[#57524A] hover:border-[#A66A38]'
              }`}
            >
              全部四幕（14）
            </button>
            {acts.map((act) => {
              const active = actFilter === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setActFilter(act.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'text-[#FBF8F2]'
                      : 'border border-[#DFD5C3] bg-[#FBF8F2] text-[#57524A] hover:border-[#A66A38]'
                  }`}
                  style={active ? { backgroundColor: act.accentColor } : undefined}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: active ? '#FBF8F2' : act.accentColor,
                    }}
                  />
                  <span>
                    {act.number} · {act.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-3 text-[11px] text-[#857C70] lg:flex">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-4 rounded-full bg-[#4A6B5D]" />
              上游成因
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-4 rounded-full bg-[#B8432E]" />
              下游推论
            </span>
          </div>
        </div>

        {/* Main Content: Interactive SVG Canvas + Concept Inspector Card */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* SVG Graph Canvas */}
          <div className="relative flex min-h-[340px] items-center justify-center bg-[#F6F1E7] p-3 sm:min-h-[440px] sm:p-5 lg:col-span-8 lg:border-r lg:border-[#DFD5C3]">
            <svg
              viewBox="-45 -30 1090 660"
              className="h-full max-h-[540px] w-full select-none"
              role="img"
              aria-label={`${book.copy.shortTitle} ${nodes.length} 个核心概念因果关系图`}
            >
              <defs>
                <marker
                  id="arrow-neutral"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C4B69E" />
                </marker>
                <marker
                  id="arrow-upstream"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#4A6B5D" />
                </marker>
                <marker
                  id="arrow-downstream"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#B8432E" />
                </marker>
              </defs>

              {/* Subtle 4-column editorial backdrop bands + Act column titles */}
              {acts.map((act, col) => (
                <g key={act.id}>
                  <rect
                    x={col * 250 + 10}
                    y={-12}
                    width={230}
                    height={616}
                    rx={16}
                    fill={col % 2 === 0 ? '#EFE8DA' : '#F3EDE1'}
                    opacity={0.62}
                  />
                  <text
                    x={col * 250 + 125}
                    y={18}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={700}
                    fill={act.accentColor}
                    style={{ fontFamily: 'serif' }}
                  >
                    {act.number} · {act.title}
                  </text>
                </g>
              ))}

              {/* Curved Causal Edges */}
              {(() => {
                const getPillWidth = (node: GraphNode) =>
                  Math.max(128, node.label.length * 15 + 48);

                const getBoxEdgePoint = (
                  cx: number,
                  cy: number,
                  targetX: number,
                  targetY: number,
                  halfW: number,
                  halfH: number,
                  margin: number,
                ) => {
                  const vx = targetX - cx;
                  const vy = targetY - cy;
                  const len = Math.hypot(vx, vy) || 1;
                  const ux = vx / len;
                  const uy = vy / len;
                  const tx =
                    Math.abs(ux) > 1e-4 ? (halfW + margin) / Math.abs(ux) : Infinity;
                  const ty =
                    Math.abs(uy) > 1e-4 ? (halfH + margin) / Math.abs(uy) : Infinity;
                  const t = Math.min(tx, ty);
                  return { x: cx + ux * t, y: cy + uy * t };
                };

                const computedEdges = edges
                  .map((edge, idx) => {
                    const from = nodeMap.get(edge.from);
                    const to = nodeMap.get(edge.to);
                    if (!from || !to) return null;

                    const isUpstream = Boolean(activeNode && edge.to === activeNode.id);
                    const isDownstream = Boolean(activeNode && edge.from === activeNode.id);
                    const isHighlighted = isUpstream || isDownstream;
                    const filterDimmed =
                      actFilter !== 'all' &&
                      !isNodeVisibleInFilter(from) &&
                      !isNodeVisibleInFilter(to);

                    const dx = to.x - from.x;
                    const dy = to.y - from.y;
                    const dist = Math.hypot(dx, dy) || 1;
                    const isSameColSkip = Math.abs(dx) < 10 && Math.abs(dy) > 180;

                    // Bow same-column skip edges wide enough to clear intermediate node pills
                    let mx: number;
                    let my: number;
                    if (isSameColSkip) {
                      const bowSide = from.x > 750 ? -1 : 1;
                      const bowOffset = 116 * bowSide;
                      mx = (from.x + to.x) / 2 + bowOffset;
                      my = (from.y + to.y) / 2;
                    } else {
                      const curveOffset =
                        Math.min(44, Math.max(18, dist * 0.12)) *
                        (idx % 2 === 0 ? 1 : -1);
                      mx = (from.x + to.x) / 2 - (dy / dist) * curveOffset;
                      my = (from.y + to.y) / 2 + (dx / dist) * curveOffset;
                    }

                    // Anchor start/end cleanly to each pill's actual bounding box along curve tangents
                    const fromHalfW = getPillWidth(from) / 2;
                    const toHalfW = getPillWidth(to) / 2;
                    const pillHalfH = 20;

                    const startPt = getBoxEdgePoint(
                      from.x,
                      from.y,
                      mx,
                      my,
                      fromHalfW,
                      pillHalfH,
                      3,
                    );
                    const endPt = getBoxEdgePoint(
                      to.x,
                      to.y,
                      mx,
                      my,
                      toHalfW,
                      pillHalfH,
                      7,
                    );

                    const labelX = 0.25 * startPt.x + 0.5 * mx + 0.25 * endPt.x;
                    const labelY = 0.25 * startPt.y + 0.5 * my + 0.25 * endPt.y;

                    const strokeColor = isDownstream
                      ? '#B8432E'
                      : isUpstream
                        ? '#4A6B5D'
                        : '#C7BAA4';

                    const markerEnd = isDownstream
                      ? 'url(#arrow-downstream)'
                      : isUpstream
                        ? 'url(#arrow-upstream)'
                        : 'url(#arrow-neutral)';

                    return {
                      key: `${edge.from}-${edge.to}-${idx}`,
                      edge,
                      isHighlighted,
                      filterDimmed,
                      startPt,
                      endPt,
                      mx,
                      my,
                      labelX,
                      labelY,
                      strokeColor,
                      markerEnd,
                    };
                  })
                  .filter((item): item is NonNullable<typeof item> => item !== null);

                return (
                  <>
                    {/* Background non-highlighted edges */}
                    {computedEdges
                      .filter((item) => !item.isHighlighted)
                      .map((item) => (
                        <g
                          key={item.key}
                          opacity={
                            item.filterDimmed ? 0.12 : activeNode ? 0.24 : 0.62
                          }
                          className="transition-opacity duration-200"
                        >
                          <path
                            d={`M ${item.startPt.x} ${item.startPt.y} Q ${item.mx} ${item.my} ${item.endPt.x} ${item.endPt.y}`}
                            fill="none"
                            stroke={item.strokeColor}
                            strokeWidth={1.4}
                            markerEnd={item.markerEnd}
                          />
                        </g>
                      ))}

                    {/* 14 Concept Nodes */}
                    {nodes.map((node) => {
                      const act = actMap.get(node.actId);
                      const color = act?.accentColor ?? '#A66A38';
                      const isSelected = activeNode?.id === node.id;
                      const isConnected = connectedNodeIds.has(node.id);
                      const inFilter = isNodeVisibleInFilter(node);
                      const hasSeal = Boolean(earnedSeals[node.chapterId]);
                      const chapter = chapterMap.get(node.chapterId);

                      const opacity = !inFilter
                        ? 0.22
                        : isSelected || isConnected
                          ? 1
                          : 0.45;

                      const pillWidth = getPillWidth(node);

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x}, ${node.y})`}
                          opacity={opacity}
                          onClick={() => setSelectedNodeId(node.id)}
                          onMouseEnter={() => setHoveredNodeId(node.id)}
                          onMouseLeave={() => setHoveredNodeId(null)}
                          className="cursor-pointer transition-opacity duration-200"
                          data-testid={`graph-node-${node.id}`}
                        >
                          {/* Outer halo for selected node */}
                          {isSelected && (
                            <rect
                              x={-pillWidth / 2 - 5}
                              y={-25}
                              width={pillWidth + 10}
                              height={50}
                              rx={14}
                              fill="none"
                              stroke={color}
                              strokeWidth={2}
                              strokeDasharray="4 3"
                              opacity={0.85}
                            />
                          )}

                          {/* Node Card */}
                          <rect
                            x={-pillWidth / 2}
                            y={-20}
                            width={pillWidth}
                            height={40}
                            rx={11}
                            fill={isSelected ? color : '#FBF8F2'}
                            stroke={color}
                            strokeWidth={isSelected ? 2.2 : 1.5}
                          />

                          {/* Chapter index dot */}
                          {chapter && (
                            <text
                              x={-pillWidth / 2 + 12}
                              y={1}
                              fontSize={10}
                              fontWeight={700}
                              dominantBaseline="central"
                              fill={isSelected ? '#FBF8F2' : color}
                              opacity={0.85}
                            >
                              {String(chapter.number).padStart(2, '0')}
                            </text>
                          )}

                          {/* Concept label */}
                          <text
                            x={chapter ? 8 : 0}
                            y={1}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={13.5}
                            fontWeight={700}
                            fill={isSelected ? '#FBF8F2' : '#1F1D1A'}
                            style={{ fontFamily: 'serif' }}
                          >
                            {node.label}
                          </text>

                          {/* Cinnabar earned seal badge on node corner */}
                          {hasSeal && (
                            <g transform={`translate(${pillWidth / 2 - 4}, -18)`}>
                              <circle
                                r={8}
                                fill="#B8432E"
                                stroke="#FBF8F2"
                                strokeWidth={1.6}
                              />
                              <text
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={8.5}
                                fontWeight={700}
                                fill="#FBF8F2"
                              >
                                印
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}

                    {/* Foreground highlighted causal edges & relation pills (never occluded) */}
                    {computedEdges
                      .filter((item) => item.isHighlighted)
                      .map((item) => {
                        const relW = Math.max(
                          46,
                          item.edge.relation.length * 12 + 16,
                        );
                        return (
                          <g
                            key={`${item.key}-hi`}
                            opacity={item.filterDimmed ? 0.2 : 0.98}
                            className="pointer-events-none transition-opacity duration-200"
                          >
                            <path
                              d={`M ${item.startPt.x} ${item.startPt.y} Q ${item.mx} ${item.my} ${item.endPt.x} ${item.endPt.y}`}
                              fill="none"
                              stroke={item.strokeColor}
                              strokeWidth={2.6}
                              markerEnd={item.markerEnd}
                            />
                            {item.edge.relation && (
                              <g
                                transform={`translate(${item.labelX}, ${item.labelY})`}
                              >
                                <rect
                                  x={-relW / 2}
                                  y={-11}
                                  width={relW}
                                  height={22}
                                  rx={11}
                                  fill="#FBF8F2"
                                  stroke={item.strokeColor}
                                  strokeWidth={1.2}
                                />
                                <text
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fontSize={10.5}
                                  fontWeight={600}
                                  fill={item.strokeColor}
                                >
                                  {item.edge.relation}
                                </text>
                              </g>
                            )}
                          </g>
                        );
                      })}
                  </>
                );
              })()}
            </svg>
          </div>

          {/* Right Inspector Panel */}
          <div className="flex flex-col justify-between bg-[#FBF8F2] p-5 sm:p-6 lg:col-span-4">
            {activeNode ? (
              <div className="space-y-5">
                {/* Node Header */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#FBF8F2]"
                      style={{
                        backgroundColor:
                          actMap.get(activeNode.actId)?.accentColor ?? '#A66A38',
                      }}
                    >
                      {actMap.get(activeNode.actId)?.number} ·{' '}
                      {actMap.get(activeNode.actId)?.title}
                    </span>

                    {earnedSeals[activeNode.chapterId] ? (
                      <span className="inline-flex items-center gap-1 rounded-sm border border-[#B8432E] bg-[#B8432E]/10 px-2 py-0.5 font-serif text-[11px] font-bold text-[#B8432E]">
                        <Stamp className="h-3 w-3" />
                        已获「{earnedSeals[activeNode.chapterId].label}」印
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#857C70]">
                        尚未集章
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 font-serif text-2xl font-bold text-[#1F1D1A]">
                    {activeNode.label}
                  </h3>
                  {chapterMap.get(activeNode.chapterId) && (
                    <p className="mt-0.5 text-xs text-[#857C70]">
                      出自第 {chapterMap.get(activeNode.chapterId)?.number} 篇《
                      {chapterMap.get(activeNode.chapterId)?.title}》
                    </p>
                  )}

                  <p className="mt-3 rounded-xl border border-[#E7DEC9] bg-[#F6F1E7] p-3.5 text-sm leading-[1.85] text-[#3B3732]">
                    {activeNode.definition}
                  </p>
                </div>

                {/* Upstream Causes */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4A6B5D]">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>上游成因（{upstreamEdges.length}）</span>
                  </div>
                  {upstreamEdges.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {upstreamEdges.map((edge, idx) => {
                        const src = nodeMap.get(edge.from);
                        if (!src) return null;
                        return (
                          <button
                            key={`up-${idx}`}
                            type="button"
                            onClick={() => setSelectedNodeId(src.id)}
                            className="flex w-full items-center justify-between rounded-lg border border-[#4A6B5D]/25 bg-[#4A6B5D]/6 px-3 py-2 text-left text-xs transition hover:border-[#4A6B5D] cursor-pointer"
                          >
                            <span className="font-serif font-semibold text-[#1F1D1A]">
                              {src.label}
                            </span>
                            <span className="rounded-full bg-[#FBF8F2] px-2 py-0.5 text-[11px] text-[#4A6B5D]">
                              {edge.relation} →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#857C70]">
                      此概念为全书底层逻辑起点。
                    </p>
                  )}
                </div>

                {/* Downstream Consequences */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B8432E]">
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>下游推论（{downstreamEdges.length}）</span>
                  </div>
                  {downstreamEdges.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {downstreamEdges.map((edge, idx) => {
                        const dst = nodeMap.get(edge.to);
                        if (!dst) return null;
                        return (
                          <button
                            key={`down-${idx}`}
                            type="button"
                            onClick={() => setSelectedNodeId(dst.id)}
                            className="flex w-full items-center justify-between rounded-lg border border-[#B8432E]/25 bg-[#B8432E]/6 px-3 py-2 text-left text-xs transition hover:border-[#B8432E] cursor-pointer"
                          >
                            <span className="rounded-full bg-[#FBF8F2] px-2 py-0.5 text-[11px] text-[#B8432E]">
                              {edge.relation} →
                            </span>
                            <span className="font-serif font-semibold text-[#1F1D1A]">
                              {dst.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#857C70]">
                      此概念指向现代社会转型的终点。
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            {/* Jump to Chapter Button */}
            {activeNode && (
              <div className="mt-6 border-t border-[#E5DBC8] pt-4">
                <button
                  type="button"
                  onClick={() => handleJump(activeNode.chapterId)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1F1D1A] px-5 py-2.5 text-sm font-medium text-[#FBF8F2] transition hover:bg-[#A66A38] cursor-pointer"
                >
                  <Compass className="h-4 w-4" />
                  <span>跳转至该章精读</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
