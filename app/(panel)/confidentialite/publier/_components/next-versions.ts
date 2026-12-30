export interface NextVersion {
  version: string;
  type: string;
}

/**
 * Les deux seules versions que l'API accepte après `current`. Une version ne se
 * retire pas : un numéro saisi à la main pourrait en sauter dix.
 */
export function nextVersions(current: string): NextVersion[] {
  const [major, minor] = current.split('.').map(Number);
  return [
    { version: `${major}.${minor + 1}`, type: 'Mineure' },
    { version: `${major + 1}.0`, type: 'Majeure' },
  ];
}
