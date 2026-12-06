/** Public links. Set NEXT_PUBLIC_REPO_URL in the hosting dashboard after creating the GitHub repo. */
export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL?.replace(/\/$/, "") || "https://github.com";
export const APK_URL = `${REPO_URL}/releases/latest`;
