/**
 * Return the configuration of the sample organization, fetched from the Coveo CDN (Insight use case).
 */
global with sharing class SampleInsightTokenProvider implements IInsightTokenProvider {
  @AuraEnabled
  global static String getHeadlessConfiguration() {
    return getHeadlessConfiguration('');
  }

  /**
   * @see `IInsightTokenProvider.getHeadlessConfiguration`.
   */
  @AuraEnabled(continuation=true cacheable=false)
  global static String getHeadlessConfiguration(String recordId) {
    return SampleOrganizationConfiguration.getHeadlessConfiguration();
  }
}
