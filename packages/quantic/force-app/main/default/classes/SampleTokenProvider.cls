/**
 * Return the configuration of the sample organization, fetched from the Coveo CDN.
 */
global with sharing class SampleTokenProvider implements ITokenProvider {
  /**
   * @see `ITokenProvider.getHeadlessConfiguration`.
   */
  public static String getHeadlessConfiguration() {
    return SampleOrganizationConfiguration.getHeadlessConfiguration();
  }
}
