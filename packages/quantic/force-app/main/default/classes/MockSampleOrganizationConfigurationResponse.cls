@isTest
public class MockSampleOrganizationConfigurationResponse implements HttpCalloutMock {
  public static final String SAMPLE_HEADLESS_CONFIGURATION = '{"accessToken":"xx-test-access-token","organizationId":"searchuisamples"}';

  private Integer statusCode;
  private String body;

  public MockSampleOrganizationConfigurationResponse() {
    this(
      200,
      '{"organizationId":"searchuisamples","accessToken":"xx-test-access-token"}'
    );
  }

  public MockSampleOrganizationConfigurationResponse(
    Integer statusCode,
    String body
  ) {
    this.statusCode = statusCode;
    this.body = body;
  }

  public HttpResponse respond(HttpRequest request) {
    System.assertEquals(
      'https://static.cloud.coveo.com/sample-config/v1/sample-config.json',
      request.getEndpoint()
    );
    System.assertEquals('GET', request.getMethod());

    HttpResponse response = new HttpResponse();
    response.setHeader('Content-Type', 'application/json');
    response.setBody(this.body);
    response.setStatusCode(this.statusCode);
    return response;
  }
}
