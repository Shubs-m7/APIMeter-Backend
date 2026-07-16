import { NextResponse } from "next/server";

export function createErrorResponse(message: string, code: number = 400) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
      },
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
    },
    { status }
  );
}
