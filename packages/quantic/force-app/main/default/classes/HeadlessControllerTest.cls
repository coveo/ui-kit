@isTest
private class HeadlessControllerTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(HttpCalloutMock.class, new MockSampleConfigurationResponse());
    Test.startTest();
    System.assertEquals(
      MockSampleConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      HeadlessController.getHeadlessConfiguration()
    );
    Test.stopTest();
  }
}
