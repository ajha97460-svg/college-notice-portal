# System diagrams

Diagrams for the College Notice & Announcement Portal. Each one has a PNG (for slides) and a Mermaid source file (`.mmd`, editable text; GitHub also renders the Mermaid blocks in the files themselves).

| # | Diagram | Image | What it shows |
|---|---|---|---|
| 1 | Use case | [01-use-case.png](diagrams/01-use-case.png) | Who can do what: students, staff/teachers, admins |
| 2 | DFD level 0 | [02-dfd-level-0.png](diagrams/02-dfd-level-0.png) | The whole system as one process with its two external users |
| 3 | DFD level 1 | [03-dfd-level-1.png](diagrams/03-dfd-level-1.png) | Five processes, three data stores and the data between them |
| 4 | ER diagram | [04-er.png](diagrams/04-er.png) | The two database tables (`admins`, `notices`) and their relationship |
| 5 | Class diagram | [05-class.png](diagrams/05-class.png) | Main entities and services (Account, Notice, Session, Auth, Upload) |
| 6 | Sequence: publish | [06-sequence-publish.png](diagrams/06-sequence-publish.png) | Login, upload a file and publish a notice |
| 7 | Sequence: browse | [07-sequence-browse.png](diagrams/07-sequence-browse.png) | A student searches, filters and opens a notice |
| 8 | Activity | [08-activity.png](diagrams/08-activity.png) | The full flow from login and publishing to a student reading the notice |
| 9 | Architecture | [09-architecture.png](diagrams/09-architecture.png) | Browser, Express server, SQLite database and uploads folder |

## Notes for the team
- The code is not written with classes. The class diagram shows the logical design. In the code, the services are the route handlers in `routes/` and the helper functions in `lib/`, and the tables are created in `db.js`.
- The `created_by` column stores the author's username, so the link between `admins` and `notices` is by username, not by a database foreign key.
- To change a diagram, edit its `.mmd` file and paste it into https://mermaid.live to export a new image.
