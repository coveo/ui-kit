import type {WebStorage} from '../storage';
import {AnalyticsFetchClient} from '../client/analyticsFetchClient';
import type {IRuntimeEnvironment} from '../client/runtimeEnvironment';
import type {PreprocessAnalyticsRequest} from '../client/analyticsRequestClient';
import {generateVisitorId} from './react-native-utils';
import {buildBaseUrl} from '../client/analytics';

export type ReactNativeStorage = WebStorage;

export interface ReactNativeRuntimeOptions {
  /**
   * Mandatory Storage implementation.
   *
   * We recommend using a storage library. There are a few options presented in the readme: https://github.com/coveo/ui-kit/tree/main/packages/coveo-analytics#using-react-native
   */
  storage: ReactNativeStorage;
  /**
   * Key for storing the visitor ID value.
   * @default visitorId
   */
  visitorIdKey?: string;
  token?: string;
  version?: string;
  endpoint?: string;
  preprocessRequest?: PreprocessAnalyticsRequest;
}

export class ReactNativeRuntime implements IRuntimeEnvironment {
  public client: AnalyticsFetchClient;
  public storage: ReactNativeStorage;

  constructor(options: ReactNativeRuntimeOptions) {
    const visitorIdKey = options.visitorIdKey ?? 'visitorId';
    this.storage = options.storage;
    this.client = new AnalyticsFetchClient({
      preprocessRequest: options.preprocessRequest,
      token: options.token,
      baseUrl: buildBaseUrl(options.endpoint, options.version),
      visitorIdProvider: {
        getCurrentVisitorId: async () =>
          (await this.storage.getItem(visitorIdKey)) || generateVisitorId(),
        setCurrentVisitorId: (visitorId: string) => this.storage.setItem(visitorIdKey, visitorId),
      },
    });
  }

  public getClientDependingOnEventType() {
    return this.client;
  }
}
