# Catalogue pictures

The garden planner draws every placed object as a simple shape (plants as circles, everything
else as rectangles). When a picture exists for an object, the planner draws the picture
instead, cut to the same shape.

## Adding a picture

1. Put a square PNG, seen from above, into the matching folder:

   | Catalogue | Folder | File name made from |
   |---|---|---|
   | Plants | `plants/` | botanical name: `Acer palmatum` → `acer-palmatum.png` |
   | Garden objects | `objects/` | name: `Hochbeet Lärche` → `hochbeet-laerche.png` |
   | Walls and paving | `hardscapes/` | name: `Granitplatte geflammt` → `granitplatte-geflammt.png` |
   | Bulk materials | `bulk/` | name: `Rindenmulch Pinie` → `rindenmulch-pinie.png` |

   File names are lower case, umlauts become ae/oe/ue, ß becomes ss, and everything else
   that is not a letter or digit becomes `-` (see `slug()` in `plan-model.ts`).

2. Add the path to `manifest.json`, for example `["/images/catalog/plants/acer-palmatum.png"]`.
   The planner only loads pictures listed there, so missing pictures don't cause 404 errors.
