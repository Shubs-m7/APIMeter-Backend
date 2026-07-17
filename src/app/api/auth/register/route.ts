import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcrypt";
import { z } from "zod";
import { createErrorResponse, createSuccessResponse } from "@/lib/utils/api-error";

const registerSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  name: z.string().min(2, "Name must be at least 2 characters").optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    const parseResult = registerSchema.safeParse(body);
    if (!parseResult.success) {
      return createErrorResponse(parseResult.error.issues[0].message, 400);
    }

    const { email, password, name } = parseResult.data;

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return createErrorResponse("User with this email already exists", 409);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const newUser = await db.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    return createSuccessResponse(
      {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
      },
      undefined,
      201
    );
  } catch (error) {
    console.error("Registration error:", error);
    return createErrorResponse("Internal server error", 500);
  }
}
