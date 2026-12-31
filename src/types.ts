export type ActId = string;

/** Key into BookPackage.labs (book-specific interactive experiment). */
export type LabId = string;

export interface StoryBeat {
  id: string;
  eyebrow: string;
  heading: string;
  body: string;
  callout?: string;
}

export interface QuizQuestion {
  scenario: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sealLabel: string;
}

export interface ChapterData {
  id: string;
  number: number;
  epubId: string;
  actId: ActId;
  title: string;
  subtitle: string;
  tldr: string;
  readMinutes: number;
  concepts: string[];
  imagePath: string;
  videoPath?: string;
  imageCaption: string;
  keyQuote: string;
  beats: StoryBeat[];
  quiz: QuizQuestion;
}

export interface ActData {
  id: ActId;
  number: string;
  title: string;
  subtitle: string;
  summary: string;
  accentColor: string;
  /** Optional: book-specific interactive lab rendered at the end of the act. */
  labId?: LabId;
  labTitle?: string;
  labSubtitle?: string;
  chapterIds: string[];
}

export interface GraphNode {
  id: string;
  label: string;
  chapterId: string;
  actId: ActId;
  definition: string;
  x: number;
  y: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  relation: string;
}

export interface RawEpubChapter {
  id: string;
  title: string;
  paragraphs: string[];
  charCount: number;
}

export interface CompanionBook {
  id: string;
  title: string;
  chapterCount: number;
  summary: string;
  highlights: string[];
}

export interface RawEpubData {
  bookTitle: string;
  author: string;
  preface?: RawEpubChapter;
  postscript?: RawEpubChapter;
  chapters: Record<string, RawEpubChapter>;
  companionBooks?: CompanionBook[];
}

export interface HeroData {
  title: string;
  subtitle: string;
  author: string;
  year: string;
  tagline: string;
  coverImage: string;
  heroVideo?: string;
}

/** All book-specific UI copy, so the engine contains no hardcoded book text. */
export interface BookCopy {
  shortTitle: string;
  author: string;
  /** Name of the collectible seal, e.g. “乡土印”. */
  sealName: string;
  /** localStorage key for reading progress. */
  storageKey: string;
  heroQuote: string;
  seoDescription: string;
  sealStripLabel: string;
  completeTitle: string;
  completeDesc: string;
  quizHint: string;
  quoteAttribution: string;
  frontMatter?: {
    eyebrow: string;
    title: string;
    desc: string;
    prefaceLabel: string;
    postscriptLabel: string;
    prefaceTitle?: string;
    postscriptTitle?: string;
  };
  companion?: { eyebrow: string; title: string; desc: string };
  footerTitle: string;
  footerNote: string;
  graphAria: string;
}

/** The contract every book package (books/<slug>/index.ts) must fulfil. */
export interface BookPackage {
  hero: HeroData;
  acts: ActData[];
  chapters: ChapterData[];
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  /** Lazy loader for verbatim raw text (keeps raw.json out of the initial JS bundle). */
  loadRaw: () => Promise<RawEpubData>;
  /** Optional lightweight companion book metadata rendered without loading full raw.json. */
  companionBooks?: CompanionBook[];
  copy: BookCopy;
  /** Book-specific interactive experiments, keyed by ActData.labId. */
  labs: Record<LabId, import('react').ComponentType>;
}
