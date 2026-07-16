import { db } from "../db";
import crypto from "crypto";

export class ApiKeyRepository {
  /**
   * Generates a secure API key, stores the hash, and returns the raw key ONCE.
   */
  static async createApiKey(projectId: string, userId: string, name: string) {
    // 1. Generate the raw secure key
    const rawSecret = crypto.randomBytes(32).toString("hex");
    const prefix = "apim_";
    const rawKey = `${prefix}${rawSecret}`;
    
    // Create an identifying prefix for the UI (e.g. apim_a1b2c3...)
    const keyPrefix = rawKey.substring(0, 12);

    // 2. Hash the key for storage using SHA-256
    // Since API keys have high entropy, SHA-256 is sufficient and very fast for edge validation
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

    // 3. Store in DB within a transaction to log activity
    const apiKey = await db.$transaction(async (tx) => {
      // Verify project ownership
      const project = await tx.project.findFirst({
        where: { id: projectId, userId, deletedAt: null }
      });

      if (!project) throw new Error("Project not found or unauthorized");

      const key = await tx.apiKey.create({
        data: {
          name,
          keyPrefix,
          keyHash,
          projectId,
        },
      });

      await tx.activityLog.create({
        data: {
          projectId,
          userId,
          action: "KEY_GENERATED",
          metadata: { keyId: key.id, keyName: name }
        },
      });

      return key;
    });

    // Return the raw key ONLY this one time.
    return {
      apiKey,
      rawKey
    };
  }

  /**
   * Retrieves keys for a project (without revealing the hash/secret)
   */
  static async getKeysForProject(projectId: string, userId: string) {
    const project = await db.project.findFirst({
      where: { id: projectId, userId, deletedAt: null }
    });

    if (!project) throw new Error("Unauthorized");

    return db.apiKey.findMany({
      where: { projectId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        status: true,
        lastUsedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" }
    });
  }

  /**
   * Revokes an API key instantly
   */
  static async revokeApiKey(keyId: string, projectId: string, userId: string) {
    return db.$transaction(async (tx) => {
      const project = await tx.project.findFirst({
        where: { id: projectId, userId, deletedAt: null }
      });

      if (!project) throw new Error("Unauthorized");

      const revokedKey = await tx.apiKey.update({
        where: { id: keyId, projectId },
        data: { status: "REVOKED" }
      });

      await tx.activityLog.create({
        data: {
          projectId,
          userId,
          action: "KEY_REVOKED",
          metadata: { keyId }
        },
      });

      return revokedKey;
    });
  }
}
