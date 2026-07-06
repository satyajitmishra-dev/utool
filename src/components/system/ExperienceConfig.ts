// src/components/system/ExperienceConfig.ts

export type ExperienceState =
  | "404"
  | "offline"
  | "slow-network"
  | "loading"
  | "maintenance"
  | "500"
  | "403"
  | "session-expired"
  | "rate-limited"
  | "upload-failed"
  | "file-too-large"
  | "corrupted-file"
  | "browser-unsupported"
  | "coming-soon"
  // New Smart Categories
  | "401"
  | "502-503-504"
  | "timeout"
  | "api-failure"
  | "ai-failure"
  | "conversion-failed"
  | "unsupported-file"
  | "success";

export interface ExperienceAction {
  label: string;
  actionType:
    | "home"
    | "back"
    | "retry"
    | "surprise-me"
    | "sign-in"
    | "upgrade"
    | "request-access"
    | "notify-me"
    | "system-status"
    | "support"
    | "diagnostics"
    | "report-broken"
    | "switch-model";
  variant?: "primary" | "secondary" | "danger" | "ghost";
}

export interface StateConfig {
  state: ExperienceState;
  title: string;
  subtitle?: string;
  description: string;
  illustrationVariant: string;
  gradientVariant: "primary" | "premium" | "warning" | "error" | "purple" | "indigo" | "cool";
  noIndex?: boolean;
  
  // Interactive features enabled for this state
  features: {
    showSearch?: boolean;
    showGame?: boolean;
    showRecommendations?: boolean;
    showRecentTools?: boolean;
    showHistory?: boolean;
    showFacts?: boolean;
    showTips?: boolean;
    showProgress?: boolean;
    showStatus?: boolean;
    showRetry?: boolean;
    showFeedback?: boolean;
  };
  
  // Secondary widgets configuration
  extraConfig?: {
    countdownSeconds?: number;
    showRobotSpeech?: boolean;
    errorCode?: string;
    maxSizeMB?: number;
    supportedFormats?: string[];
  };

  actions: ExperienceAction[];
}

export const STATE_CONFIGS: Record<ExperienceState, StateConfig> = {
  "404": {
    state: "404",
    title: "This page doesn’t exist",
    subtitle: "Error 404 — Page Not Found",
    description: "The link you followed may be broken, the page may have been removed, or you might have typed the URL incorrectly.",
    illustrationVariant: "glitch-portal",
    gradientVariant: "purple",
    noIndex: true,
    features: {
      showSearch: true,
      showGame: true,
      showRecommendations: true,
      showRecentTools: true,
      showFacts: true,
      showTips: true,
      showFeedback: true,
    },
    extraConfig: {
      showRobotSpeech: true,
      errorCode: "ERR_NOT_FOUND_404",
    },
    actions: [
      { label: "Search All Tools", actionType: "home", variant: "primary" },
      { label: "Surprise Me", actionType: "surprise-me", variant: "secondary" },
      { label: "Go Back", actionType: "back", variant: "ghost" },
      { label: "Report Broken Link", actionType: "report-broken", variant: "ghost" },
    ],
  },
  "offline": {
    state: "offline",
    title: "You are offline",
    subtitle: "Offline Mode Active",
    description: "Your local files can still be processed. We will auto-reconnect once your signal returns.",
    illustrationVariant: "unplugged-robot",
    gradientVariant: "cool",
    noIndex: true,
    features: {
      showGame: true,
      showRecentTools: true,
      showHistory: true,
      showFacts: true,
      showRetry: true,
    },
    extraConfig: {
      showRobotSpeech: true,
    },
    actions: [
      { label: "Retry Connection", actionType: "retry", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "secondary" },
    ],
  },
  "slow-network": {
    state: "slow-network",
    title: "Connection is slow",
    subtitle: "Low Latency Detected",
    description: "Your upload or API call is taking longer. You can pause, cancel, or stay here.",
    illustrationVariant: "slow-connection",
    gradientVariant: "warning",
    noIndex: true,
    features: {
      showRecentTools: true,
      showTips: true,
      showProgress: true,
      showStatus: true,
      showRetry: true,
    },
    actions: [
      { label: "Pause Process", actionType: "retry", variant: "primary" },
      { label: "Browse Tools", actionType: "home", variant: "secondary" },
    ],
  },
  "loading": {
    state: "loading",
    title: "Preparing workspace",
    subtitle: "Initializing client-side WebAssembly",
    description: "Loading offline buffers. Your files are processed securely inside your web browser.",
    illustrationVariant: "loading-gears",
    gradientVariant: "indigo",
    noIndex: true,
    features: {
      showTips: true,
      showProgress: true,
      showFacts: true,
    },
    actions: [],
  },
  "maintenance": {
    state: "maintenance",
    title: "Workspace Tuning",
    subtitle: "Scheduled Maintenance",
    description: "We are optimizing servers. UTool will be back in action shortly.",
    illustrationVariant: "maintenance-robot",
    gradientVariant: "warning",
    noIndex: false,
    features: {
      showStatus: true,
      showFacts: true,
      showFeedback: true,
    },
    extraConfig: {
      countdownSeconds: 1800,
    },
    actions: [
      { label: "Notify Me", actionType: "notify-me", variant: "primary" },
      { label: "System Status", actionType: "system-status", variant: "secondary" },
    ],
  },
  "500": {
    state: "500",
    title: "Something went wrong",
    subtitle: "Internal System Glitch",
    description: "An unexpected exception occurred. Diagnostics logs have been recorded for developers.",
    illustrationVariant: "broken-robot",
    gradientVariant: "error",
    noIndex: true,
    features: {
      showRecommendations: true,
      showRetry: true,
      showFeedback: true,
    },
    extraConfig: {
      errorCode: "ERR_INTERNAL_500",
    },
    actions: [
      { label: "Try Again", actionType: "retry", variant: "primary" },
      { label: "Download Diagnostics", actionType: "diagnostics", variant: "secondary" },
      { label: "Contact Support", actionType: "support", variant: "ghost" },
    ],
  },
  "403": {
    state: "403",
    title: "Permission Denied",
    subtitle: "Exclusive Tool",
    description: "This advanced utility requires specific admin permissions or a UTool Pro subscription.",
    illustrationVariant: "locked-gate",
    gradientVariant: "purple",
    features: {
      showRecommendations: true,
      showFeedback: true,
    },
    actions: [
      { label: "Upgrade to Pro", actionType: "upgrade", variant: "primary" },
      { label: "Request Access", actionType: "request-access", variant: "secondary" },
      { label: "Go Home", actionType: "home", variant: "ghost" },
    ],
  },
  "session-expired": {
    state: "session-expired",
    title: "Session Expired",
    subtitle: "Security Checkpoint",
    description: "Your session has timed out. Please sign in again to restore your draft files.",
    illustrationVariant: "expired-hourglass",
    gradientVariant: "indigo",
    noIndex: true,
    features: {
      showRecentTools: true,
      showTips: true,
    },
    actions: [
      { label: "Sign In Again", actionType: "sign-in", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "secondary" },
    ],
  },
  "rate-limited": {
    state: "rate-limited",
    title: "Taking a breather...",
    subtitle: "Rate Limit Exceeded",
    description: "Too many actions in a short period. Please wait a moment while the platform cools down.",
    illustrationVariant: "cool-down-robot",
    gradientVariant: "warning",
    noIndex: true,
    features: {
      showGame: true,
      showTips: true,
      showRetry: true,
    },
    extraConfig: {
      countdownSeconds: 60,
    },
    actions: [
      { label: "Retry Now", actionType: "retry", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "secondary" },
    ],
  },
  "upload-failed": {
    state: "upload-failed",
    title: "Upload Failed",
    subtitle: "Transfer Disrupted",
    description: "We couldn't read your document. Verify internet connectivity and ensure file is valid.",
    illustrationVariant: "upload-error",
    gradientVariant: "error",
    noIndex: true,
    features: {
      showTips: true,
      showRetry: true,
      showFeedback: true,
    },
    actions: [
      { label: "Retry Upload", actionType: "retry", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "secondary" },
    ],
  },
  "file-too-large": {
    state: "file-too-large",
    title: "File too large",
    subtitle: "Limit Exceeded",
    description: "The file exceeds maximum local buffer limits. Compress the file or upgrade size bounds.",
    illustrationVariant: "giant-file",
    gradientVariant: "error",
    noIndex: true,
    features: {
      showRecommendations: true,
      showTips: true,
    },
    extraConfig: {
      maxSizeMB: 50,
    },
    actions: [
      { label: "Upgrade Plan", actionType: "upgrade", variant: "primary" },
      { label: "Choose Another File", actionType: "back", variant: "secondary" },
    ],
  },
  "corrupted-file": {
    state: "corrupted-file",
    title: "Corrupted File",
    subtitle: "Format Unreadable",
    description: "This document appears incomplete or encrypted. Load a valid unencrypted file.",
    illustrationVariant: "damaged-doc",
    gradientVariant: "error",
    noIndex: true,
    features: {
      showRecommendations: true,
      showTips: true,
    },
    actions: [
      { label: "Choose Another File", actionType: "back", variant: "primary" },
      { label: "Contact Support", actionType: "support", variant: "secondary" },
    ],
  },
  "browser-unsupported": {
    state: "browser-unsupported",
    title: "Browser Unsupported",
    subtitle: "API Access Required",
    description: "UTool requires modern WebAssembly and Web Worker APIs. Please update your browser.",
    illustrationVariant: "old-monitor",
    gradientVariant: "cool",
    features: {
      showFacts: true,
      showFeedback: true,
    },
    extraConfig: {
      supportedFormats: ["Chrome 110+", "Safari 16.4+", "Firefox 115+", "Edge 110+"],
    },
    actions: [
      { label: "Diagnostics", actionType: "diagnostics", variant: "primary" },
      { label: "Learn More", actionType: "support", variant: "secondary" },
    ],
  },
  "coming-soon": {
    state: "coming-soon",
    title: "Coming soon",
    subtitle: "Roadmap Item",
    description: "We are actively engineering this utility. Register to be notified when it releases.",
    illustrationVariant: "starry-sky",
    gradientVariant: "purple",
    features: {
      showRecommendations: true,
      showFeedback: true,
      showRecentTools: true,
    },
    actions: [
      { label: "Notify Me On Release", actionType: "notify-me", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "ghost" },
    ],
  },
  // New Smart Category Configs
  "401": {
    state: "401",
    title: "Unauthorized Access",
    subtitle: "Authentication Required",
    description: "Please sign in to access this premium converter or developer workbench.",
    illustrationVariant: "locked-gate",
    gradientVariant: "indigo",
    features: { showRecommendations: true },
    actions: [
      { label: "Sign In", actionType: "sign-in", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "secondary" },
    ],
  },
  "502-503-504": {
    state: "502-503-504",
    title: "Server Unavailable",
    subtitle: "Gateway Or Service Overload",
    description: "Our server node did not respond in time. Gpu workloads might be overloaded. Please retry.",
    illustrationVariant: "server-firewall",
    gradientVariant: "error",
    features: { showRetry: true, showStatus: true, showFeedback: true },
    actions: [
      { label: "Try Again", actionType: "retry", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "secondary" },
    ],
  },
  "timeout": {
    state: "timeout",
    title: "Request Timed Out",
    subtitle: "Timeout Limit Exceeded",
    description: "The action took longer than the allotted client browser time window to finish.",
    illustrationVariant: "hourglass-timeout",
    gradientVariant: "warning",
    features: { showRetry: true, showTips: true },
    actions: [
      { label: "Retry Now", actionType: "retry", variant: "primary" },
      { label: "Go Back", actionType: "back", variant: "secondary" },
    ],
  },
  "api-failure": {
    state: "api-failure",
    title: "API Connection Loss",
    subtitle: "Service Down",
    description: "We are currently unable to reach UTool backend servers. Your text input is cached safely.",
    illustrationVariant: "api-disconnected",
    gradientVariant: "error",
    features: { showRetry: true, showTips: true },
    actions: [
      { label: "Retry API", actionType: "retry", variant: "primary" },
      { label: "Support", actionType: "support", variant: "secondary" },
    ],
  },
  "ai-failure": {
    state: "ai-failure",
    title: "AI Pipeline Offline",
    subtitle: "AI Model Busy",
    description: "The selected AI model is currently asleep or rates have been exceeded. Select another model.",
    illustrationVariant: "ai-sleeping",
    gradientVariant: "purple",
    features: { showRecommendations: true, showTips: true },
    actions: [
      { label: "Retry Generation", actionType: "retry", variant: "primary" },
      { label: "Change AI Model", actionType: "switch-model", variant: "secondary" },
    ],
  },
  "conversion-failed": {
    state: "conversion-failed",
    title: "Conversion Failed",
    subtitle: "Processing Fault",
    description: "We encountered an error parsing the internal pages of the file.",
    illustrationVariant: "broken-file",
    gradientVariant: "error",
    features: { showRecommendations: true, showFeedback: true },
    actions: [
      { label: "Choose Another File", actionType: "back", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "ghost" },
    ],
  },
  "unsupported-file": {
    state: "unsupported-file",
    title: "Unsupported File Format",
    subtitle: "Wrong Format Loaded",
    description: "The file extension or mime type loaded is not supported by this editor.",
    illustrationVariant: "damaged-doc",
    gradientVariant: "warning",
    features: { showRecommendations: true },
    actions: [
      { label: "Choose Another File", actionType: "back", variant: "primary" },
      { label: "Go Home", actionType: "home", variant: "ghost" },
    ],
  },
  "success": {
    state: "success",
    title: "Conversion Complete!",
    subtitle: "Successful processing",
    description: "Files saved and fully optimized on-device.",
    illustrationVariant: "success-check",
    gradientVariant: "cool",
    features: { showRecommendations: true, showFeedback: true },
    actions: [],
  },
};
