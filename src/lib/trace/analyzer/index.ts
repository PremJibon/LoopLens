import type { NormalizedTrace } from '../types';
import { analyzeFailures, type FailureFinding } from './failureAnalyzer';
import { detectLoops, type LoopFinding } from './loopDetector';

export {
  detectLoops,
  type LoopClassification,
  type LoopEvidence,
  type LoopFinding,
} from './loopDetector';

export {
  analyzeFailures,
  type FailureCategory,
  type FailureEvidence,
  type FailureFinding,
  type FailureSeverity,
} from './failureAnalyzer';

export {
  calculateTraceMetrics,
  type EventDistributionItem,
  type TraceMetrics,
} from './metricsCalculator';

export type OverallDiagnosticStatus = 'healthy' | 'warning' | 'critical';

export interface TraceAnalysisSummary {
  confirmedLoops: number;
  possibleLoops: number;
  normalRetries: number;
  insufficientEvidence: number;
  totalLoops: number;
  errorCount: number;
  warningCount: number;
  totalFailures: number;
  overallStatus: OverallDiagnosticStatus;
}

export interface TraceAnalysisResult {
  loops: LoopFinding[];
  failures: FailureFinding[];
  summary: TraceAnalysisSummary;
}

/**
 * Runs loop detection and failure analysis over a NormalizedTrace,
 * returning structured findings and an overall diagnostic summary.
 */
export function analyzeTrace(trace: NormalizedTrace): TraceAnalysisResult {
  const loops = detectLoops(trace);
  const failures = analyzeFailures(trace);

  const confirmedLoops = loops.filter(
    (l) => l.classification === 'confirmed_loop'
  ).length;
  const possibleLoops = loops.filter(
    (l) => l.classification === 'possible_loop'
  ).length;
  const normalRetries = loops.filter(
    (l) => l.classification === 'normal_retry'
  ).length;
  const insufficientEvidence = loops.filter(
    (l) => l.classification === 'insufficient_evidence'
  ).length;

  const errorCount = failures.filter((f) => f.severity === 'error').length;
  const warningCount = failures.filter((f) => f.severity === 'warning').length;

  let overallStatus: OverallDiagnosticStatus = 'healthy';
  if (confirmedLoops > 0 || errorCount > 0) {
    overallStatus = 'critical';
  } else if (possibleLoops > 0 || warningCount > 0 || normalRetries > 0) {
    overallStatus = 'warning';
  }

  return {
    loops,
    failures,
    summary: {
      confirmedLoops,
      possibleLoops,
      normalRetries,
      insufficientEvidence,
      totalLoops: loops.length,
      errorCount,
      warningCount,
      totalFailures: failures.length,
      overallStatus,
    },
  };
}
