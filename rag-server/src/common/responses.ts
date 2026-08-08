const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };

export const createSuccessResponse = <T>(
  data: T,
  status: 200 | 201 = 200
): Response =>
  new Response(JSON.stringify({ success: true, data }), {
    status,
    headers: JSON_HEADERS,
  });

export const createErrorResponse = (
  error: string,
  status: 400 | 500,
  message?: string
): Response =>
  new Response(
    JSON.stringify({
      success: false,
      error,
      ...(message && { message }),
    }),
    {
      status,
      headers: JSON_HEADERS,
    }
  );

export const createBadRequestResponse = (error: string): Response =>
  createErrorResponse(error, 400);

export const createInternalErrorResponse = (
  error: string,
  message?: string
): Response => createErrorResponse(error, 500, message);

export const createNotFoundResponse = (message: string): Response =>
  new Response(
    JSON.stringify({
      success: false,
      error: "Not Found",
      message,
    }),
    {
      status: 404,
      headers: JSON_HEADERS,
    }
  );
