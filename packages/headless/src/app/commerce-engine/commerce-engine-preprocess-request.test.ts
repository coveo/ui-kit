import {warnOnDeprecatedFacetRequestProperties} from '../../api/commerce/deprecated-facet-request-properties.js';
import type {PreprocessRequest} from '../../api/preprocess-request.js';
import {buildCommerceEngine} from './commerce-engine.js';

import {buildSampleCommerceEngineConfiguration} from './commerce-engine-configuration.js';
import {testSampleCredentials} from '../../test/sample-credentials.js';
vi.mock('../../api/commerce/deprecated-facet-request-properties.js', {spy: true});

describe('buildCommerceEngine #preprocessRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('when the configuration has a #preprocessRequest hook, watches it for deprecated facet request properties', () => {
    const preprocessRequest: PreprocessRequest = (request) => request;

    const engine = buildCommerceEngine({
      configuration: {
        ...buildSampleCommerceEngineConfiguration(testSampleCredentials),
        preprocessRequest,
      },
      loggerOptions: {level: 'silent'},
    });

    expect(warnOnDeprecatedFacetRequestProperties).toHaveBeenCalledExactlyOnceWith(
      preprocessRequest,
      engine.logger
    );
  });

  it('when the configuration has no #preprocessRequest hook, watches nothing', () => {
    buildCommerceEngine({
      configuration: buildSampleCommerceEngineConfiguration(testSampleCredentials),
      loggerOptions: {level: 'silent'},
    });

    expect(warnOnDeprecatedFacetRequestProperties).not.toHaveBeenCalled();
  });
});
