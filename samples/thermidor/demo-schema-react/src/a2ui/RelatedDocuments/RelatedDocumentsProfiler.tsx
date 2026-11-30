import {Profiler, type ProfilerOnRenderCallback, type ReactNode} from 'react';
import {readRelatedDocumentsPrototypeOptions} from './related-documents-prototype.js';

export interface RelatedDocumentsCommit {
  id: string;
  phase: string;
  actualDuration: number;
  baseDuration: number;
  startTime: number;
  commitTime: number;
  /** `performance.now()` once the browser painted the commit's frame. */
  paintedAt?: number;
  /** Related-document rows in the page once that frame painted. */
  rows?: number;
}

declare global {
  interface Window {
    __relatedDocumentsCommits?: RelatedDocumentsCommit[];
  }
}

const profiling = readRelatedDocumentsPrototypeOptions().profile;

const recordCommit: ProfilerOnRenderCallback = (
  id,
  phase,
  actualDuration,
  baseDuration,
  startTime,
  commitTime
) => {
  const commit: RelatedDocumentsCommit = {
    id,
    phase,
    actualDuration,
    baseDuration,
    startTime,
    commitTime,
  };
  (window.__relatedDocumentsCommits ??= []).push(commit);
  // A task queued from the next animation frame runs once that frame painted.
  requestAnimationFrame(() =>
    setTimeout(() => {
      commit.paintedAt = performance.now();
      commit.rows = document.querySelectorAll('[data-related-document]').length;
    }, 0)
  );
};

/**
 * Related-documents prototype: records the render cost of a related-documents subtree when the page URL
 * has `?profile`, and renders its children as is otherwise. Production builds need the `perf` Vite
 * mode, which swaps in React's profiling build.
 */
export function RelatedDocumentsProfiler({id, children}: {id: string; children: ReactNode}) {
  return profiling ? (
    <Profiler id={id} onRender={recordCommit}>
      {children}
    </Profiler>
  ) : (
    children
  );
}
