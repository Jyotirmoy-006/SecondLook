/** Share of script words found, in order, in a transcript (0–1). Penalises extra words. */
export function wordAccuracy(script, transcript) {
  const norm = (s) =>
    s.toLowerCase().replace(/secondlook/g, "second look").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const a = norm(script);
  const b = norm(transcript);
  // Longest common subsequence.
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const common = dp[a.length][b.length];
  return a.length === 0 ? 0 : (2 * common) / (a.length + b.length);
}
