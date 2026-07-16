import { db } from "../db";

export class ProjectRepository {
  /**
   * Retrieves all projects belonging to a specific user.
   * Includes soft-deleted filter.
   */
  static async getProjectsByUserId(userId: string) {
    return db.project.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  /**
   * Retrieves a single project, ensuring the user owns it.
   */
  static async getProjectByIdAndUserId(projectId: string, userId: string) {
    return db.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
      include: {
        apiKeys: {
          where: { status: "ACTIVE" },
        }
      }
    });
  }

  /**
   * Creates a new project and logs the activity.
   */
  static async createProject(userId: string, name: string, description?: string) {
    return db.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          name,
          description,
          userId,
        },
      });

      await tx.activityLog.create({
        data: {
          projectId: project.id,
          userId,
          action: "PROJECT_CREATED",
        },
      });

      return project;
    });
  }

  /**
   * Soft deletes a project by setting deletedAt.
   */
  static async softDeleteProject(projectId: string, userId: string) {
    const project = await this.getProjectByIdAndUserId(projectId, userId);
    
    if (!project) throw new Error("Project not found or unauthorized");

    return db.$transaction(async (tx) => {
      const deletedProject = await tx.project.update({
        where: { id: projectId },
        data: { deletedAt: new Date() },
      });

      // Revoke all associated keys securely
      await tx.apiKey.updateMany({
        where: { projectId },
        data: { status: "REVOKED" }
      });

      await tx.activityLog.create({
        data: {
          projectId,
          userId,
          action: "PROJECT_DELETED",
        },
      });

      return deletedProject;
    });
  }
}
