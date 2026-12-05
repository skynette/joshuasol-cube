# The one camera rule shared by Blender stills and the live three.js Stage (three.js units, Y-up).
import json, math, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'public', 'scene', 'cameras.json')

FOV = 30.0                      # vertical, degrees
TARGET = [0.0, -0.25, 0.0]
LIFT = 0.65 / 13.5              # camera height above the target per unit of distance
FIT = {'minDist': 13.5, 'minWidth': 7.4}
PORTRAIT_ASPECT = 390 / 844


def distance(aspect):
    """Stay at minDist unless the view would be narrower than minWidth at z = 0."""
    need = FIT['minWidth'] / (2 * math.tan(math.radians(FOV) / 2) * aspect)
    return max(FIT['minDist'], need)


def cam(aspect):
    d = distance(aspect)
    return {'fov': FOV, 'position': [0.0, TARGET[1] + LIFT * d, d], 'target': TARGET, 'aspect': aspect}


def load_partial():
    data = {}
    if os.path.exists(OUT):
        try: data = json.load(open(OUT))
        except Exception: data = {}
    data.update({'hero': cam(16 / 9), 'heroPortrait': cam(PORTRAIT_ASPECT), 'fit': FIT})
    return data
