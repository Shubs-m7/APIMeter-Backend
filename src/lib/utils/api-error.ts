import { NextResponse } from "next/server";
import { ZodError } from "zod";
import crypto from "crypto";

export function createErrorResponse(message: string, code: number = 400, internalCode: string = "SERVER_ERROR") {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: internalCode,
        message,
      },
      timestamp: new Date().toISOString(),
      requestId: `req_${crypto.randomBytes(6).toString("hex")}`,
    },
    { status: code }
  );
}

export function createSuccessResponse(data: any, meta?: any, status: number = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      meta,
      timestamp: new Date().toISOString(),
      requestId: `req_${crypto.randomBytes(6).toString("hex")}`,
    },
    { status }
  );
}

export function formatZodError(error: ZodError) {
  const firstError = error.issues[0];
  const message = firstError ? `${firstError.path.join('.')}: ${firstError.message}` : "Validation failed";
  return createErrorResponse(message, 400, "VALIDATION_FAILED");
}
