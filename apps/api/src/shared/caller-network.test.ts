import { expect, test } from "bun:test";
import { findCallerNetwork } from "./caller-network";

test.each([
  { address: "203.0.113.7", network: "203.0.113.7" },
  { address: "2001:db8:1:2:3:4:5:6", network: "2001:db8:1:2" },
  { address: "2001:DB8:1:2:ffff::1", network: "2001:db8:1:2" },
  { address: "2001:0db8:0001:0002::9", network: "2001:db8:1:2" },
  { address: "2001:db8::1", network: "2001:db8:0:0" },
  { address: "::1", network: "0:0:0:0" },
  { address: "unknown", network: "unknown" },
])("$address is counted as $network", ({ address, network }) => {
  expect(findCallerNetwork(address)).toBe(network);
});
