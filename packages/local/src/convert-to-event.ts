import type { APIGatewayProxyEvent, APIGatewayProxyEventHeaders, APIGatewayProxyEventQueryStringParameters } from "aws-lambda";
import type { Request } from "express";

/**
 * Converts an Express request into the API Gateway proxy event shape the Lambda handlers expect.
 * The body is re-serialised to a string because API Gateway delivers raw text bodies.
 * @param req - express request
 * @returns API Gateway proxy event
 */
export const convertToEvent = (req: Request): APIGatewayProxyEvent => {
  const hasBody = req.body !== undefined && req.body !== null && Object.keys(req.body).length > 0;

  return {
    body: hasBody ? JSON.stringify(req.body) : null,
    headers: req.headers as APIGatewayProxyEventHeaders,
    httpMethod: req.method,
    path: req.path,
    resource: req.route?.path ?? req.path,
    isBase64Encoded: false,
    pathParameters: { ...(req.params as Record<string, string>) },
    queryStringParameters: { ...(req.query as APIGatewayProxyEventQueryStringParameters) },
    multiValueHeaders: {},
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {
      accountId: "local",
      apiId: "local",
      authorizer: undefined,
      protocol: req.protocol,
      httpMethod: req.method,
      identity: {
        accessKey: null,
        accountId: null,
        apiKey: null,
        apiKeyId: null,
        caller: null,
        clientCert: null,
        cognitoAuthenticationProvider: null,
        cognitoAuthenticationType: null,
        cognitoIdentityId: null,
        cognitoIdentityPoolId: null,
        principalOrgId: null,
        sourceIp: req.ip ?? "",
        user: null,
        userAgent: req.get("user-agent") ?? null,
        userArn: null,
      },
      path: req.path,
      stage: "local",
      requestId: crypto.randomUUID(),
      requestTimeEpoch: Date.now(),
      resourceId: "",
      resourcePath: req.route?.path ?? req.path,
    },
  };
};
