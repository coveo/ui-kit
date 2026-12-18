@isTest
private class SampleTokenProviderTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(HttpCalloutMock.class, new MockSampleConfigurationResponse());
    Test.startTest();
    System.assertEquals(
      MockSampleConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      SampleTokenProvider.getHeadlessConfiguration()
    );
    Test.stopTest();
  }
}
