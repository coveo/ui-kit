/**
 * Fetches the configuration of the Coveo sample organization from the Coveo CDN.
 * Its public API key is rotated, so it is fetched on every call instead of being hard-coded.
 * The callout is allowed by the `QuanticSampleConfiguration` remote site setting.
 */
public with sharing class SampleOrganizationConfiguration {
  public with sharing class SampleConfigurationException extends Exception {
  }

  private static final String SAMPLE_CONFIGURATION_URL = 'https://static.cloud.coveo.com/sample-config/v1/sample-config.json';

  /**
   * Get the configuration object (serialized) of the Coveo sample organization.
   * @return {String} A serialized object containing the `organizationId` and `accessToken` keys.
   */
  public static String getHeadlessConfiguration() {
    HttpRequest request = new HttpRequest();
    request.setEndpoint(SAMPLE_CONFIGURATION_URL);
    request.setMethod('GET');
    request.setHeader('Cache-Control', 'no-cache');

    HttpResponse response = (new Http()).send(request);
    if (response.getStatusCode() != 200) {
      throw new SampleConfigurationException(
        'Unable to fetch the sample configuration (HTTP ' +
          response.getStatusCode() +
          ').'
      );
    }

    Object sampleConfiguration = JSON.deserializeUntyped(response.getBody());
    if (!(sampleConfiguration instanceof Map<String, Object>)) {
      throw new SampleConfigurationException(
        'The sample configuration is not a JSON object.'
      );
    }
    Map<String, Object> fields = (Map<String, Object>) sampleConfiguration;
    String organizationId = getNonEmptyString(fields, 'organizationId');
    String accessToken = getNonEmptyString(fields, 'accessToken');

    Map<String, String> headlessConfiguration = new Map<String, String>();
    headlessConfiguration.put('organizationId', organizationId);
    headlessConfiguration.put('accessToken', accessToken);
    return JSON.serialize(headlessConfiguration);
  }

  private static String getNonEmptyString(
    Map<String, Object> fields,
    String key
  ) {
    Object value = fields.get(key);
    if (!(value instanceof String) || String.isBlank((String) value)) {
      throw new SampleConfigurationException(
        'The sample configuration has no ' + key + '.'
      );
    }
    return (String) value;
  }
}
