"""
People: smooth bodies, painted faces, hair, clothes and weapons for characters who are human or nearly so. A file in roster/ that starts with
`from people import *` is made by build.py instead of sculpt_all.py and texture.py, but ends up in the same file for the game.
Documentation/CreatureArt/PEOPLE_PIPELINE.md explains it, and leads from an idea to a finished character.

Shapes are distance fields (scripts/avatars/kit/field.py): y is up, a character faces +z, its left hand is at +x, the floor is y = 0.
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "avatars"))
from kit.field import *  # noqa
from .part import *  # noqa
from .figure import *  # noqa
from .face import *  # noqa
from .hair import *  # noqa
from .clothes import *  # noqa
from .arms import *  # noqa
from .gear import *  # noqa
from .guns import *  # noqa
from .things import *  # noqa
from .arms import _inverse as undo  # noqa
