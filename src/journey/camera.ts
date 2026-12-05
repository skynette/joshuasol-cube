// Same rule as blender/camspec.py: stay at minDist unless the view would be narrower than minWidth at z = 0.
import cams from "../../public/scene/cameras.json";
import type { Vec3 } from "./tracks";

const FOV = cams.hero.fov;
const TARGET = cams.hero.target as Vec3;
const LIFT = (cams.hero.position[1] - TARGET[1]) / cams.hero.position[2];

export function cameraFor(aspect: number): { fov: number; position: Vec3; target: Vec3 } {
  const need = cams.fit.minWidth / (2 * Math.tan(((FOV * Math.PI) / 180) / 2) * aspect);
  const d = Math.max(cams.fit.minDist, need);
  return { fov: FOV, position: [0, TARGET[1] + LIFT * d, d], target: TARGET };
}

export const DESK = cams.deskSpot;
