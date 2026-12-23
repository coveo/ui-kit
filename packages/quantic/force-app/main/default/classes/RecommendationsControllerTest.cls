@isTest
private class RecommendationsControllerTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(HttpCalloutMock.class, new MockSampleConfigurationResponse());
    Test.startTest();
    System.assertEquals(
      MockSampleConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      RecommendationsController.getHeadlessConfiguration()
    );
    Test.stopTest();
  }
}
