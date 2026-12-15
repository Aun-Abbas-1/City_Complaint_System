# City Complaint & Issue Reporting System

A Flask application with a responsive citizen and administrator frontend for reporting and managing city complaints. It uses the existing Flask session APIs and SQLite database.

## Run on Windows

From the project folder in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

Open <http://127.0.0.1:5000> in a browser. Keep the terminal running while using the site. The app initializes its configured SQLite database when it starts; each developer has a local database, which is excluded from Git.

## Create an administrator account

In another terminal opened in the project folder, run:

```powershell
.\.venv\Scripts\python.exe create_admin.py
```

Follow the prompts. The administrator signs in at <http://127.0.0.1:5000/login>; the app redirects to the admin dashboard based on the account role. Citizen accounts can be created from the registration page.

## Frontend pages

- `/` — landing page
- `/register` and `/login` — citizen registration and shared sign-in
- `/citizen/dashboard` — citizen dashboard
- `/complaints/new` — submit or edit a complaint, including map location
- `/complaints` — view, edit, and delete the signed-in citizen's reports
- `/admin` — administrator statistics and complaint status management
- `/map` — interactive complaint GIS map

The frontend uses Bootstrap, Bootstrap Icons, Leaflet, and OpenStreetMap tiles. Map tiles and CDN-hosted libraries require an internet connection.
