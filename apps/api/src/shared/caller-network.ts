// One connection at home has a whole block of IPv6 addresses, the /64. Counting single addresses
// would let one person start again with each of them, so the limit counts the block.
export function findCallerNetwork(address: string) {
  if (!address.includes(":")) return address;

  const [start = "", end] = address.toLowerCase().split("::");
  const startGroups = start ? start.split(":") : [];
  const endGroups = end ? end.split(":") : [];
  const zeros = Array<string>(Math.max(0, 8 - startGroups.length - endGroups.length)).fill("0");
  const groups = end === undefined ? startGroups : [...startGroups, ...zeros, ...endGroups];

  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}
