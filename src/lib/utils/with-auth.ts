import { NextRequest } from "next/server";
import { getServerSession, Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createErrorResponse } from "./api-error";

type AuthenticatedHandler = (
  req: NextRequest,
  context: any,
  session: Session
) => Promise<Response> | Response;

export function withAuth(handler: AuthenticatedHandler) {
  return async (req: NextRequest, context: any) => {
    try {
      const session = await getServerSession(authOptions);

      if (!session || !session.user) {
        return createErrorResponse("Authentication required.", 401, "AUTH_REQUIRED");
      }

      return await handler(req, context, session);
    } catch (error) {
      console.error("[API Error] Unhandled Exception:", error);
      return createErrorResponse("Internal server error", 500, "SERVER_ERROR");
    }
  };
}
