@isTest
private class SampleCaseAssistTokenProviderTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(
      HttpCalloutMock.class,
      new MockSampleOrganizationConfigurationResponse()
    );
    Test.startTest();
    System.assertEquals(
      MockSampleOrganizationConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      SampleCaseAssistTokenProvider.getHeadlessConfiguration()
    );
    Test.stopTest();
  }

  @IsTest
  static void shouldThrowWhenTheConfigurationCannotBeFetched() {
    Test.setMock(
      HttpCalloutMock.class,
      new MockSampleOrganizationConfigurationResponse(503, 'Unavailable')
    );
    Test.startTest();
    try {
      SampleCaseAssistTokenProvider.getHeadlessConfiguration();
      System.assert(false, 'An exception should have been thrown.');
    } catch (SampleOrganizationConfiguration.SampleConfigurationException e) {
      System.assertEquals(
        'Unable to fetch the sample configuration (HTTP 503).',
        e.getMessage()
      );
    }
    Test.stopTest();
  }

  @IsTest
  static void shouldThrowWhenTheConfigurationHasNoAccessToken() {
    Test.setMock(
      HttpCalloutMock.class,
      new MockSampleOrganizationConfigurationResponse(
        200,
        '{"organizationId":"searchuisamples","accessToken":""}'
      )
    );
    Test.startTest();
    try {
      SampleCaseAssistTokenProvider.getHeadlessConfiguration();
      System.assert(false, 'An exception should have been thrown.');
    } catch (SampleOrganizationConfiguration.SampleConfigurationException e) {
      System.assertEquals(
        'The sample configuration has no accessToken.',
        e.getMessage()
      );
    }
    Test.stopTest();
  }

  @IsTest
  static void shouldThrowWhenTheConfigurationIsNotAnObject() {
    Test.setMock(
      HttpCalloutMock.class,
      new MockSampleOrganizationConfigurationResponse(200, '[]')
    );
    Test.startTest();
    try {
      SampleCaseAssistTokenProvider.getHeadlessConfiguration();
      System.assert(false, 'An exception should have been thrown.');
    } catch (SampleOrganizationConfiguration.SampleConfigurationException e) {
      System.assertEquals(
        'The sample configuration is not a JSON object.',
        e.getMessage()
      );
    }
    Test.stopTest();
  }
}
