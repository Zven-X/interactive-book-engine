import type { ActData, ChapterData, GraphEdge, GraphNode, HeroData } from '@engine/types';

const IMG = '/assets/images/placeholder.svg';

export const HERO_DATA: HeroData = {
  title: '示例之书',
  subtitle: '一本用来演示引擎的虚构小书',
  author: '佚名 著',
  year: '示例',
  tagline: '复制本目录，让 LLM 按 docs/PIPELINE.md 为你的书生成这些数据',
  coverImage: IMG,
};

export const ACTS: ActData[] = [
  {
    id: 'act-1',
    number: '第一幕',
    title: '开端',
    subtitle: '示例幕',
    summary: '示例幕简介。',
    accentColor: '#A66A38',
    chapterIds: ['ch-01', 'ch-02'],
  },
];

const chapter = (n: number, epubId: string): ChapterData => ({
  id: `ch-0${n}`,
  number: n,
  epubId,
  actId: 'act-1',
  title: `第${n}章`,
  subtitle: '示例副标题',
  tldr: '一句话读懂本章。',
  readMinutes: 2,
  concepts: ['概念甲', '概念乙'],
  imagePath: IMG,
  imageCaption: '示例插图',
  keyQuote: '这是示例原文第一段。',
  beats: [
    { id: `b${n}-1`, eyebrow: '分镜一', heading: '示例标题', body: '示例正文。', callout: '示例要点' },
    { id: `b${n}-2`, eyebrow: '分镜二', heading: '示例标题二', body: '示例正文二。' },
  ],
  quiz: {
    scenario: '示例情景题：下面哪个正确？',
    options: ['选项 A', '选项 B'],
    correctIndex: 0,
    explanation: '因为示例如此。',
    sealLabel: `示${n}`,
  },
});

export const CHAPTERS: ChapterData[] = [chapter(1, 'c1'), chapter(2, 'c2')];

export const GRAPH_NODES: GraphNode[] = [
  { id: 'n1', label: '概念甲', chapterId: 'ch-01', actId: 'act-1', definition: '示例定义甲', x: 25, y: 50 },
  { id: 'n2', label: '概念乙', chapterId: 'ch-02', actId: 'act-1', definition: '示例定义乙', x: 70, y: 50 },
];

export const GRAPH_EDGES: GraphEdge[] = [{ from: 'n1', to: 'n2', relation: '导致' }];
