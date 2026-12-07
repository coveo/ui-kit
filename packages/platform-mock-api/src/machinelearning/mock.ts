import type {DefaultBodyType, HttpHandler, HttpResponse} from 'msw';
import {EndpointHarness, type MockApi} from '../_base.js';
import type {APIErrorWithStatusCode} from '../_common/error.js';
import {baseResponse as baseStreamingResponse} from './streaming-response.js';
import {baseResponse as baseUserActionsResponse} from './user-actions-response.js';

export class MockMachineLearningApi implements MockApi {
  readonly userActionsEndpoint;
  readonly streamingEndpoint;

  constructor(basePath: string = 'https://:orgId.org.coveo.com') {
    this.userActionsEndpoint = new EndpointHarness<
      typeof baseUserActionsResponse | APIErrorWithStatusCode
    >(
      'POST',
      `${basePath}/rest/organizations/:orgId/machinelearning/user/actions`,
      baseUserActionsResponse
    );
    this.streamingEndpoint = new EndpointHarness<() => HttpResponse<DefaultBodyType>>(
      'GET',
      `${basePath}/rest/organizations/:orgId/machinelearning/streaming/:streamId`,
      baseStreamingResponse,
      (response) => response()
    );
  }

  get handlers(): HttpHandler[] {
    return [this.userActionsEndpoint.generateHandler(), this.streamingEndpoint.generateHandler()];
  }

  clearAll(): void {
    this.userActionsEndpoint.clear();
    this.streamingEndpoint.clear();
  }
}
