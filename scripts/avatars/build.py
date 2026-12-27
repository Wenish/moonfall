"""Runs in Blender: blender -b --factory-startup -P scripts/avatars/build.py -- <out folder> <slot/id…>. `make.mjs` calls it."""
import importlib.util, os, sys, time, traceback
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from kit.mesh import FINISHES, PAINTS, pack
from kit.rig import ARM, BONES, HAND, REGIONS, SCALE, WRIST

out, *names = sys.argv[sys.argv.index("--") + 1:]
failed = False
if "body/body" in names and os.path.normpath(out) == os.path.normpath("public/assets/avatars"):
    n = lambda x: f"{float(x) * SCALE:.4f}".rstrip("0").rstrip(".")
    index = {name: i for i, (name, _, _) in enumerate(BONES)}
    rows = "\n".join(f'  ["{name}", {-1 if parent is None else index[parent]}, [{", ".join(n(x) for x in at)}]],' for name, parent, at in BONES)
    with open("src/client/avatarRig.ts", "w", encoding="utf8", newline="\n") as file:
        file.write(f"""/** Written by `npm run avatars body` from scripts/avatars/kit: the bones of every guest and the lists its files count in. Sizes are the café's. */
export const BONES: readonly (readonly [name: string, parent: number, at: readonly [number, number, number]])[] = [
{rows}
];
/** The way an arm hangs, down from its shoulder, on the side of +x. */
export const ARM = [{", ".join(f"{float(x):.4f}" for x in ARM)}] as const;
/** How far from the shoulder the wrist and the middle of the hand are. */
export const WRIST = {n(WRIST)}, HAND = {n(HAND)};
export const REGIONS = [{", ".join(f'"{r}"' for r in REGIONS)}] as const;
export const PAINTS = [{", ".join(f'"{r}"' for r in PAINTS)}] as const;
export const FINISHES = [{", ".join(f'"{r}"' for r in FINISHES)}] as const;
""")
for name in names:
    began = time.time()
    slot, id = name.split("/")
    sys.path.insert(1, os.path.join(here, "items", slot))  # for its _shared.py
    sys.modules.pop("_shared", None)
    try:
        spec = importlib.util.spec_from_file_location(id.replace("-", "_"), os.path.join(here, "items", slot, f"{id}.py"))
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        pack(module.build(), os.path.join(out, f"{id}.bin"), name)
        print(f"TIME {name} {time.time() - began:.1f}", flush=True)
    except Exception:
        failed = True
        print(f"FAILED {name}\n{traceback.format_exc()}", flush=True)
sys.exit(1 if failed else 0)
