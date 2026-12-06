// The FURNACE rover: a six-wheel surface rig with a mast lamp, crawling the lava
// ridges to the miners' beacon tower. The landing is a second gameplay mode —
// surface ops, not a banner: the rover drives, the beacon lights, the crew boards.
export function createRover() {
  return {
    x: 0, y: 0,
    beaconX: 0, beaconY: 0,
    reached: false,
    wheels: 6,
  };
}
