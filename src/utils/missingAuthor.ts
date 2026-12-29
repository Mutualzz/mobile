export const missingAuthorKey = (
  message?: { authorId?: string | null } | null,
) => (message && !message.authorId ? "deletedUser" : "unknown");
