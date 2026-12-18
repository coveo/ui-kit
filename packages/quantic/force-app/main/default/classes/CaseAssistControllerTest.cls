@isTest
private class CaseAssistControllerTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(HttpCalloutMock.class, new MockSampleConfigurationResponse());
    Test.startTest();
    System.assertEquals(
      MockSampleConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      CaseAssistController.getHeadlessConfiguration()
    );
    Test.stopTest();
  }
}
