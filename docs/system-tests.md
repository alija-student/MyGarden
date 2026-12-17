# System Tests

Manual tests of the complete, deployed system from the user's point of view. Run all active
test cases **before every sprint review** (on Leocloud, or locally with
`docker compose --profile app up -d --build` → http://localhost:8081) and record the result
in the [execution log](#execution-log).

Automated tests (unit, integration, Playwright E2E) run in CI on every push and are not
listed here.

## Test cases

| ID | Title | Use case | Status |
|---|---|---|---|
| ST-01 | Application is reachable | – | active |
| ST-02 | Create a garden | UC1 | active |
| ST-03 | Reject invalid garden input | UC1 | active |
| ST-04 | Open a garden in the planner | UC2 | active |
| ST-05 | Data survives a restart | UC1 | active |
| ST-06 | Behaviour when the API is down | – | active |
| ST-07 | Direct link to a garden | UC2 | active |
| ST-08 | Place, move and save a plant | UC3, UC4 | active |
| ST-09 | Spacing warning | UC6 | planned |
| ST-10 | Draw and save an area | UC8 | active |
| ST-11 | Search and filter the plant catalogue | UC5 | active |

### ST-01 – Application is reachable

| | |
|---|---|
| Precondition | Application is deployed. |
| Steps | 1. Open the application URL in a browser. 2. Click "Meinen Garten planen". 3. Open `<URL>/api/health`. |
| Expected result | 1. The MyGarden home page appears. 2. The "My gardens" list opens at `/gardens` without errors. 3. The API returns `{"status":"ok"}`. |

### ST-02 – Create a garden

| | |
|---|---|
| Steps | 1. Enter the name "Vegetable bed", width 400, length 250. 2. Click "Create garden". |
| Expected result | "Vegetable bed (4 m × 2.5 m)" appears in the list; the name field is cleared. |

### ST-03 – Reject invalid garden input

| | |
|---|---|
| Steps | 1. Leave the name empty and click "Create garden". 2. Enter a name and width 0, click "Create garden". |
| Expected result | No garden is created in either case. **TODO** once the UI shows validation messages, check the message text. |

### ST-04 – Open a garden in the planner

| | |
|---|---|
| Precondition | A garden 400 × 250 cm exists. |
| Steps | 1. Click the garden in the list. |
| Expected result | The planner opens at `/planner/...` with the garden name and "4 × 2.5 m" above the canvas. The garden is drawn with a 1 m grid and finer 10 cm lines. The plant list on the left is filled, and "Alles gespeichert" is shown. |

### ST-05 – Data survives a restart

| | |
|---|---|
| Precondition | At least one garden exists. |
| Steps | 1. Restart the API and database (locally: `docker compose --profile app restart`; Leocloud: delete the api and db pods). 2. Reload the page. |
| Expected result | All gardens are still there. |

### ST-06 – Behaviour when the API is down

| | |
|---|---|
| Steps | 1. Stop the API (locally: `docker compose stop api`). 2. Reload the garden list. 3. Start the API again and reload. |
| Expected result | 2. "Could not reach the API. Is the backend running?" is shown. 3. The list loads normally again. |

### ST-07 – Direct link to a garden

| | |
|---|---|
| Steps | 1. Open a garden, copy the URL. 2. Open the URL in a new tab. 3. Open `<URL>/planner/does-not-exist`. |
| Expected result | 2. The same garden is shown. 3. "Der Garten konnte nicht geladen werden." is shown, and "Speichern" cannot be clicked. |

### ST-08 – Place, move and save a plant

| | |
|---|---|
| Precondition | A garden is open in the planner. |
| Steps | 1. Choose a plant group, click a plant, then click on the garden. 2. Drag the plant to another position. 3. Click "Speichern". 4. Reload the page. 5. Select the plant, click "Objekt löschen", save and reload. |
| Expected result | 1. The plant appears as a circle with its name, and the status is "Nicht gespeicherte Änderungen". 3. "Alles gespeichert". 4. The plant is at its new position. 5. The plant is gone. |

### ST-09 – Spacing warning (planned, sprint TODO)

### ST-10 – Draw and save an area

| | |
|---|---|
| Precondition | A garden is open in the planner. |
| Steps | 1. Open "Flächen", choose "Rechteck" and drag a rectangle in the garden. 2. Click "Fläche bearbeiten" and choose "Pool". 3. Choose "Polygon", set three corners and finish with a double click. 4. Click "Speichern" and reload the page. |
| Expected result | 1. The rectangle is drawn as a lawn. 2. It turns blue. 3. The polygon is closed. 4. Both areas are shown again with the same type, size and position. |

### ST-11 – Search and filter the plant catalogue

| | |
|---|---|
| Steps | 1. Click "Katalog" in the navigation. 2. Search for "ahorn". 3. Click "Filter zurücksetzen" and set "Immergrün" to "Ja". |
| Expected result | 1. All plants are shown without a further click. 2. Only plants with "ahorn" in their name are shown. 3. Only evergreen plants are shown, and the counter changes. |

## Execution log

Result: ✅ passed · ❌ failed (link the issue) · ⏭ skipped

| Date | Version (commit) | Environment | Tester | ST-01 | ST-02 | ST-03 | ST-04 | ST-05 | ST-06 | ST-07 | ST-08 | ST-10 | ST-11 | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | | | | |
