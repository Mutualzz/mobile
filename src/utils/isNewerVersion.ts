const parseVersion = (version: string) => {
  const [core, ...preParts] = version.trim().replace(/^v/i, "").split("-");
  const numbers = core.split(".").map((part) => {
    const number = parseInt(part, 10);
    return Number.isFinite(number) ? number : 0;
  });
  while (numbers.length < 3) numbers.push(0);
  return { numbers: numbers.slice(0, 3), pre: preParts.join("-") };
};

export function isNewerVersion(candidate: string, current: string): boolean {
  const candidateVersion = parseVersion(candidate);
  const currentVersion = parseVersion(current);

  for (let i = 0; i < 3; i++) {
    if (candidateVersion.numbers[i] !== currentVersion.numbers[i])
      return candidateVersion.numbers[i] > currentVersion.numbers[i];
  }

  if (candidateVersion.pre && !currentVersion.pre) return false;
  if (!candidateVersion.pre && currentVersion.pre) return true;
  return candidateVersion.pre > currentVersion.pre;
}
