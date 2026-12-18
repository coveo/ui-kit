/**
 * Return the configuration of the sample organization, fetched from the Coveo CDN (Case Assist use case).
 */
global with sharing class SampleCaseAssistTokenProvider implements ITokenProvider {
  /**
   * @see `ITokenProvider.getHeadlessConfiguration`.
   */
  @AuraEnabled
  global static String getHeadlessConfiguration() {
    return SampleOrganizationConfiguration.getHeadlessConfiguration();
  }
}
