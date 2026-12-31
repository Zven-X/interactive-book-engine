import type { BookPackage, RawEpubData } from '@engine/types';
import { ACTS, CHAPTERS, GRAPH_EDGES, GRAPH_NODES, HERO_DATA } from './data';
import meta from './meta.json';
import { labs } from './labs';

export const book: BookPackage = {
  hero: HERO_DATA,
  acts: ACTS,
  chapters: CHAPTERS,
  graphNodes: GRAPH_NODES,
  graphEdges: GRAPH_EDGES,
  loadRaw: () => import('./raw.json').then((m) => m.default as unknown as RawEpubData),
  labs,
  copy: {
    shortTitle: meta.title,
    author: '佚名',
    sealName: '示例印',
    storageKey: 'book_template_progress_v1',
    heroQuote: '「示例题记。」',
    seoDescription: meta.description,
    sealStripLabel: '卷末藏书票',
    completeTitle: '满卷朱砂 · 通读达成',
    completeDesc: '你已集齐全部印章。',
    quizHint: '提示：再想想，答对即可集得「{seal}」印章。',
    quoteAttribution: '—— 《{chapter}》原文摘句',
    footerTitle: '示例之书 · 交互式视觉阅读',
    footerNote: '仅供演示。',
    graphAria: '概念因果图谱',
  },
};
