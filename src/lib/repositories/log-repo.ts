import { db } from "../db";

export class LogRepository {
  /**
   * Inserts a new request log and updates the key's lastUsedAt timestamp.
   * This is optimized to run asynchronously (fire and forget) in the API middleware.
   */
  static async logRequest(
    apiKeyId: string,
    endpoint: string,
    method: string,
    statusCode: number,
    latencyMs: number,
    ipAddress?: string,
    userAgent?: string
  ) {
    try {
      // Execute as a batch/transaction to ensure both happen or fail together,
      // but in a high-throughput scenario we could separate these or use Prisma's nested writes.
      await db.$transaction([
        db.requestLog.create({
          data: {
            apiKeyId,
            endpoint,
            method,
            statusCode,
            latencyMs,
            ipAddress,
            userAgent,
          },
        }),
        db.apiKey.update({
          where: { id: apiKeyId },
          data: { lastUsedAt: new Date() },
        })
      ]);
    } catch (error) {
      // In a production system, we might push this to a dead-letter queue or ClickHouse.
      console.error("[LogRepository] Failed to log request:", error);
    }
  }

  /**
   * Retrieves paginated logs for a specific project.
   */
  static async getLogsForProject(projectId: string, userId: string, limit: number = 50, skip: number = 0) {
    const project = await db.project.findFirst({
      where: { id: projectId, userId, deletedAt: null }
    });

    if (!project) throw new Error("Unauthorized");

    return db.requestLog.findMany({
      where: {
        apiKey: {
          projectId,
        }
      },
      include: {
        apiKey: {
          select: { name: true, keyPrefix: true }
        }
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip,
    });
  }
}
