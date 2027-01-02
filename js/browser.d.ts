// Ordered, build-free scripts share these APIs through the host window.
interface Window {
  GateAccuracyCharts: ReturnType<typeof createGateAccuracyCharts>;
  GateAccuracyMath: ReturnType<typeof createGateAccuracyMath>;
  GateAccuracy: ReturnType<typeof createGateAccuracy>;
  GateAdvanced: ReturnType<typeof createGateAdvanced>;
  GateCalculator: ReturnType<typeof createGateCalculator>;
  GateActivity: ReturnType<typeof createGateActivity>;
  GateData: ReturnType<typeof createGateData>;
  GateFocus: ReturnType<typeof createGateFocus>;
  GateMobile: ReturnType<typeof createGateMobile>;
  GateMock: ReturnType<typeof createGateMock>;
  GatePlan: ReturnType<typeof createGatePlan>;
  GateStudyTools: ReturnType<typeof createGateStudyTools>;
  GateTasks: ReturnType<typeof createGateTasks>;
  GateTimeCharts: ReturnType<typeof createGateTimeCharts>;
  GateTimeInsights: ReturnType<typeof createGateTimeInsights>;
  GateTimeMath: ReturnType<typeof createGateTimeMath>;
  GateWeakTopics: ReturnType<typeof createGateWeakTopics>;
  GateCloud?: {
    changed(): void;
    leaveQuiz(): void;
    signedIn(): boolean;
    mergeBackup(incoming: ReturnType<typeof empty>): ReturnType<typeof empty>;
  };
  QUESTIONS: StudyQuestion[];
  renderBookmarks(): void;
}
interface Document {
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?(): void;
}
interface HTMLElement { webkitRequestFullscreen?(): void; }

interface StudyQuestion {
  id: string;
  n: number;
  subject: string;
  subtopic: string;
  topic: string;
  sourceId: string;
  title: string;
  year: number | string;
  exam?: string;
  sourcePage?: number;
  sourceVolume?: number;
  page?: number;
  bank?: string;
  aimt?: boolean;
  kind?: string;
  marks?: number;
  images: string[];
  text?: string;
  solution?: string;
  theory?: string;
}

type StudyElement<K extends string> =
  K extends "profileMenu" | "dashboardAnalytics" ? HTMLDetailsElement :
  K extends "focusReminder" | "focusConfig" | "gateCalcDialog" ? HTMLDialogElement :
  K extends "goResponses" | "helpDoubt" | "noteBody" | "noteFormula" | "notes" | "bankDraft" | "taskNote" ? HTMLTextAreaElement :
  K extends "taskFilter" | "taskSubject" | "weakTopicSubject" | "weakSessionSize" | "examDate" | "bankOrder" | "bankLecture" |
    "bankStatus" | "fOrder" | "noteTypeEdit" | "noteSubjectEdit" | "revisionSubject" | "mistakeReason" ? HTMLSelectElement :
  K extends "goImport" | "cloudLogin" | "cloudSync" | "cloudLogout" | "practiceWeakest" | "submitAnswer" ? HTMLButtonElement :
  K extends "focusEnabled" | "focusExceptions" | "focusNotify" | "taskTitle" | "bankQuery" | "nat" | "practiceSize" |
    "aiStart" | "aiEnd" | "tiStart" | "tiEnd" | "revisionDaysInput" | "noteTitle" ? HTMLInputElement :
  HTMLElement;
