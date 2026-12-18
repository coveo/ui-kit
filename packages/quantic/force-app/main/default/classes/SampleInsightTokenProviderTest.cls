@isTest
private class SampleInsightTokenProviderTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(HttpCalloutMock.class, new MockSampleConfigurationResponse());
    Test.startTest();
    System.assertEquals(
      MockSampleConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      SampleInsightTokenProvider.getHeadlessConfiguration('')
    );
    Test.stopTest();
  }

  @IsTest
  static void shouldReturnStringifiedConfigurationWithNoArgs() {
    Test.setMock(HttpCalloutMock.class, new MockSampleConfigurationResponse());
    Test.startTest();
    System.assertEquals(
      MockSampleConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      SampleInsightTokenProvider.getHeadlessConfiguration()
    );
    Test.stopTest();
  }

  @IsTest
  static void shouldThrowWhenTheConfigurationCannotBeFetched() {
    Test.setMock(
      HttpCalloutMock.class,
      new MockSampleConfigurationResponse(404, 'Not Found')
    );
    Test.startTest();
    try {
      SampleInsightTokenProvider.getHeadlessConfiguration('');
      System.assert(false, 'An exception should have been thrown.');
    } catch (SampleOrganizationConfiguration.SampleConfigurationException e) {
      System.assertEquals(
        'Unable to fetch the sample configuration (HTTP 404).',
        e.getMessage()
      );
    }
    Test.stopTest();
  }
}
