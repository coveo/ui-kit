import {createContext} from '@lit/context';
import type {ConverseStream} from './converse-stream.js';

/** What a `<converse-surface>` shares with the items it draws. */
export interface ConverseEnv {
  stream: ConverseStream;
  surfaceId: string;
  /** The surface belongs to an earlier or restored turn: its controls send nothing. */
  readOnly: boolean;
  /** The turn the surface belongs to failed, so a progress block still running shows as failed. */
  turnFailed: boolean;
}

export const converseEnvContext = createContext<ConverseEnv | undefined>(Symbol('converse-env'));
