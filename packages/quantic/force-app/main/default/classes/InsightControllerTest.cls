@isTest
private class InsightControllerTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(
      HttpCalloutMock.class,
      new MockSampleOrganizationConfigurationResponse()
    );
    Test.startTest();
    System.assertEquals(
      MockSampleOrganizationConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      InsightController.getHeadlessConfiguration()
    );
    Test.stopTest();
  }
}
