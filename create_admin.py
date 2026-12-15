from getpass import getpass
from app import app, db, User
from werkzeug.security import generate_password_hash

with app.app_context():
    name = input("Admin full name: ").strip()
    email = input("Admin email: ").strip().lower()
    password = getpass("Admin password (minimum 8 characters): ")

    if not name or not email or len(password) < 8:
        print("Invalid details. Please try again.")
    elif User.query.filter_by(email=email).first():
        print("This email is already registered.")
    else:
        admin = User(
            full_name=name,
            email=email,
            password_hash=generate_password_hash(password),
            role="admin"
        )

        db.session.add(admin)
        db.session.commit()

        print("Admin account created successfully!")