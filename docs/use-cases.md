# Use Cases

Status: ✅ implemented · 🟡 partly implemented · ⬜ planned

## Actors

| Actor | Description |
|---|---|
| Gardener | Main user. Plans gardens and places plants. |
| Administrator | Maintains the plant catalogue. **TODO** decide whether this role is needed or the gardener does it. |

## Use case diagram

```mermaid
flowchart LR
    gardener(["👤 Gardener"])
    admin(["👤 Administrator"])

    subgraph MyGarden
        UC1(["UC1 Manage gardens"])
        UC2(["UC2 View garden in the planner"])
        UC3(["UC3 Place plant in garden"])
        UC4(["UC4 Move / remove placed plant"])
        UC5(["UC5 Browse plant catalogue"])
        UC6(["UC6 Check plant requirements"])
        UC7(["UC7 Maintain plant catalogue"])
        UC8(["UC8 Draw areas in garden"])
    end

    gardener --- UC1
    gardener --- UC2
    gardener --- UC3
    gardener --- UC4
    gardener --- UC5
    gardener --- UC6
    gardener --- UC8
    admin --- UC7

    UC3 -. include .-> UC5
    UC3 -. include .-> UC6
```

## UC1 – Manage gardens 🟡

| | |
|---|---|
| Actor | Gardener |
| Goal | Create, rename, resize and delete gardens. |
| Precondition | – |
| Main flow | 1. Gardener opens the garden list. 2. Enters name, width and length (cm). 3. Clicks "Create garden". 4. System validates the input and shows the new garden in the list. |
| Alternative flows | 2a. Name empty or size ≤ 0 → system shows a validation error. |
| Postcondition | Garden is stored. |
| Status | Create and list are implemented; edit and delete are planned. |

## UC2 – View garden in the planner ✅

| | |
|---|---|
| Actor | Gardener |
| Goal | See the garden to scale with a grid, all placed plants and all areas. |
| Precondition | Garden exists. |
| Main flow | 1. Gardener selects a garden in the list. 2. System loads the garden and its saved plan and draws it with a 1 m grid. 3. Gardener zooms in or out if needed. |
| Status | Implemented. Plants are drawn as circles, but not to scale yet: every circle is between 0.24 and 0.7 m wide. |

## UC3 – Place plant in garden 🟡

| | |
|---|---|
| Actor | Gardener |
| Goal | Add a plant from the catalogue to a position in the garden. |
| Precondition | Garden is open in the planner. |
| Main flow | 1. Gardener chooses a plant from the list. 2. Clicks on the position in the garden. 3. Clicks "Speichern"; the system stores the position in cm. 4. System checks spacing to neighbouring plants (UC6). |
| Alternative flows | 2a. Dropped outside the garden → placement is rejected. 4a. Too close to another plant → warning is shown, placement is still allowed. |
| Postcondition | Placement is stored. |
| Status | Placing and saving are implemented; the spacing check is planned. Only plants can be placed, not materials or garden objects. |

## UC4 – Move / remove placed plant 🟡

| | |
|---|---|
| Actor | Gardener |
| Goal | Correct a plan by moving or removing plants. |
| Main flow | 1. Gardener drags a placed plant to a new position, or selects it and clicks "Objekt löschen". 2. Clicks "Speichern"; the system stores the change. 3. System re-checks spacing. |
| Status | Moving, removing and saving are implemented; the spacing check is planned. |

## UC5 – Browse plant catalogue ✅

| | |
|---|---|
| Actor | Gardener |
| Goal | Find a plant and read its data (size, blossom, sun, soil, origin, price). |
| Main flow | 1. Gardener opens the catalogue. 2. Searches by name or filters (e.g. by sun exposure). 3. Reads the details on the plant's card. |
| Status | Implemented for plants. Pictures are switched off until every plant has one. |

## UC6 – Check plant requirements ⬜

| | |
|---|---|
| Actor | Gardener (included in UC3/UC4) |
| Goal | Be warned about plants that are too close or have conflicting needs. |
| Main flow | 1. System compares the distance between placements with the plants' spacing. 2. Marks conflicting plants on the canvas and lists the reason. |

## UC7 – Maintain plant catalogue ⬜

| | |
|---|---|
| Actor | Administrator |
| Goal | Add, edit and delete plants and their care data. |
| Alternative flows | Deleting a plant that is placed in a garden → **TODO** decide: block or remove placements (see [ER diagram notes](er-diagram.md#notes)). |

## UC8 – Draw areas in garden ✅

| | |
|---|---|
| Actor | Gardener |
| Goal | Divide the garden into lawn, beds, pool, pond, terrace and paths. |
| Precondition | Garden is open in the planner. |
| Main flow | 1. Gardener chooses rectangle, circle or polygon. 2. Draws the area in the garden. 3. Sets its type (e.g. "Pool"). 4. Clicks "Speichern"; the system stores all areas. |
| Postcondition | Areas are stored and shown again when the garden is opened. |
| Status | Implemented. Areas are drawn on top of plants, and their size in m² is not calculated yet. |
