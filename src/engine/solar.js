// Low-precision solar position (NOAA short form). Good to a fraction of a degree,
// which is plenty for sunlight on a wall and for drawing the sky.
const RAD = Math.PI / 180;

/** Sun altitude and azimuth in degrees. Azimuth is clockwise from north. */
export function sunPosition(unixSeconds, lat, lon) {
  const d = unixSeconds / 86400 - 10957.5; // days since J2000
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) * 15;
  const ha = (gmst + lon) * RAD - ra;
  const la = lat * RAD;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { altitude: alt / RAD, azimuth: (az / RAD + 360) % 360 };
}

export const FACING = { north: 0, east: 90, south: 180, west: 270 };

/** Sunlight on a vertical wall, W/m2, from direct-normal and diffuse irradiance. */
export function wallSun({ dni, dhi }, sun, facing) {
  const diffuse = 0.5 * dhi;
  if (sun.altitude <= 0) return diffuse;
  const cos = Math.cos(sun.altitude * RAD) * Math.cos((sun.azimuth - FACING[facing]) * RAD);
  return diffuse + Math.max(0, cos) * dni;
}
