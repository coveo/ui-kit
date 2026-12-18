@isTest
private class CaseAssistControllerTest {
  @IsTest
  static void shouldReturnStringifiedConfiguration() {
    Test.setMock(
      HttpCalloutMock.class,
      new MockSampleOrganizationConfigurationResponse()
    );
    Test.startTest();
    System.assertEquals(
      MockSampleOrganizationConfigurationResponse.SAMPLE_HEADLESS_CONFIGURATION,
      CaseAssistController.getHeadlessConfiguration()
    );
    Test.stopTest();
  }
}
