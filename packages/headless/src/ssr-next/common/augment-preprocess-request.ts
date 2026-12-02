import type {EngineConfiguration} from '../../app/engine-configuration.js';
import {buildLogger, type LoggerOptions} from '../../app/logger.js';
import type {NavigatorContext} from '../../app/navigator-context-provider.js';
import {isBrowser} from './utils.js';

type PreprocessRequest = NonNullable<EngineConfiguration['preprocessRequest']>;
type PlatformRequestOptions = Parameters<PreprocessRequest>[0];
type PlatformClientOrigin = Parameters<PreprocessRequest>[1];
type RequestMetadata = Parameters<PreprocessRequest>[2];

export interface AugmentPreprocessRequestOptions {
  navigatorContext: NavigatorContext;
  preprocessRequest?: PreprocessRequest;
  loggerOptions?: LoggerOptions;
}

const AUGMENTED_MARKER = Symbol('augmentedWithForwardedFor');

interface AugmentedPreprocessRequest extends PreprocessRequest {
  [AUGMENTED_MARKER]?: boolean;
}

export function augmentPreprocessRequestWithForwardedFor(options: AugmentPreprocessRequestOptions) {
  const originalPreprocessRequest = options.preprocessRequest as AugmentedPreprocessRequest;

  if (originalPreprocessRequest?.[AUGMENTED_MARKER]) {
    return originalPreprocessRequest;
  }

  const augmentedFunction: AugmentedPreprocessRequest = async (
    request: PlatformRequestOptions,
    clientOrigin: PlatformClientOrigin,
    metadata?: RequestMetadata
  ) => {
    if (!isBrowser()) {
      const headers = new Headers(request.headers);
      const forwardedFor = options.navigatorContext?.forwardedFor;
      if (forwardedFor) {
        headers.set('x-forwarded-for', forwardedFor as string);
      } else {
        const logger = buildLogger(options.loggerOptions);
        logger.warn(
          "[WARNING] Unable to set x-forwarded-for header. Set the 'forwardedFor' property of the navigator context passed to fetchStaticState()."
        );
      }
      request.headers = headers;
    }
    if (originalPreprocessRequest) {
      return originalPreprocessRequest(request, clientOrigin, metadata);
    }
    return request;
  };

  augmentedFunction[AUGMENTED_MARKER] = true;

  return augmentedFunction;
}
