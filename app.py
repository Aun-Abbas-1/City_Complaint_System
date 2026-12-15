from flask import Flask, request, jsonify, session, render_template, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
from datetime import datetime

app = Flask(__name__)

app.config["SECRET_KEY"] = "city-complaint-dev-secret-change-later"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///city_complaints.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)


# ==========================================
# DATABASE MODELS
# ==========================================

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default="citizen", nullable=False)


class Complaint(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), nullable=False)
    address = db.Column(db.String(250), nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    status = db.Column(db.String(30), default="Pending", nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    user = db.relationship("User", backref="complaints")


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def login_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"error": "Please log in first"}), 401
        return func(*args, **kwargs)
    return wrapper


def admin_required(func):
    @wraps(func)
    @login_required
    def wrapper(*args, **kwargs):
        user = db.session.get(User, session["user_id"])

        if not user or user.role != "admin":
            return jsonify({"error": "Admin access required"}), 403

        return func(*args, **kwargs)
    return wrapper


def complaint_to_dict(complaint):
    return {
        "id": complaint.id,
        "title": complaint.title,
        "description": complaint.description,
        "category": complaint.category,
        "address": complaint.address,
        "latitude": complaint.latitude,
        "longitude": complaint.longitude,
        "status": complaint.status,
        "created_at": complaint.created_at.isoformat(),
        "user_id": complaint.user_id,
        "citizen_name": complaint.user.full_name
    }


def valid_coordinates(latitude, longitude):
    if latitude is None and longitude is None:
        return True

    try:
        latitude = float(latitude)
        longitude = float(longitude)

        return -90 <= latitude <= 90 and -180 <= longitude <= 180
    except (ValueError, TypeError):
        return False


# ==========================================
# HOME
# ==========================================

@app.route("/", methods=["GET"])
def home():
    return render_template("index.html")


def page_for_signed_in_user(template, required_role=None):
    """Render a frontend page only for an authenticated, appropriately scoped user."""
    user_id = session.get("user_id")
    if not user_id:
        return redirect(url_for("login_page"))

    user = db.session.get(User, user_id)
    if not user:
        session.clear()
        return redirect(url_for("login_page"))

    if required_role and user.role != required_role:
        return redirect(url_for("dashboard_page"))

    return render_template(template)


@app.route("/login")
def login_page():
    if session.get("user_id"):
        user = db.session.get(User, session["user_id"])
        if user:
            return redirect(url_for("dashboard_page"))
        session.clear()
    return render_template("login.html")


@app.route("/register")
def register_page():
    return render_template("register.html")


@app.route("/dashboard")
def dashboard_page():
    user = db.session.get(User, session["user_id"]) if session.get("user_id") else None
    if not user:
        if session.get("user_id"):
            session.clear()
        return redirect(url_for("login_page"))
    return redirect(url_for("admin_page" if user.role == "admin" else "citizen_dashboard_page"))


@app.route("/citizen/dashboard")
def citizen_dashboard_page():
    return page_for_signed_in_user("citizen_dashboard.html", "citizen")


@app.route("/complaints/new")
def submit_complaint_page():
    return page_for_signed_in_user("submit_complaint.html", "citizen")


@app.route("/complaints")
def my_complaints_page():
    return page_for_signed_in_user("my_complaints.html", "citizen")


@app.route("/admin")
def admin_page():
    return page_for_signed_in_user("admin_dashboard.html", "admin")


@app.route("/map")
def map_page():
    return page_for_signed_in_user("map.html")


# ==========================================
# USER REGISTRATION
# ==========================================

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request data"}), 400

    full_name = str(data.get("full_name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    if not full_name or not email or not password:
        return jsonify({"error": "All fields are required"}), 400

    if "@" not in email:
        return jsonify({"error": "Invalid email address"}), 400

    if not isinstance(password, str) or len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered"}), 409

    new_user = User(
        full_name=full_name,
        email=email,
        password_hash=generate_password_hash(password),
        role="citizen"
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "message": "Registration successful",
        "user_id": new_user.id
    }), 201


# ==========================================
# USER LOGIN
# ==========================================

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request data"}), 400

    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    user = User.query.filter_by(email=email).first()

    if not user or not isinstance(password, str) or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid email or password"}), 401

    session.clear()
    session["user_id"] = user.id

    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role
        }
    }), 200


# ==========================================
# CURRENT USER
# ==========================================

@app.route("/api/me", methods=["GET"])
@login_required
def current_user():
    user = db.session.get(User, session["user_id"])

    if not user:
        session.clear()
        return jsonify({"error": "User not found"}), 404

    return jsonify({
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role
    }), 200


# ==========================================
# USER LOGOUT
# ==========================================

@app.route("/api/logout", methods=["POST"])
@login_required
def logout():
    session.clear()
    return jsonify({"message": "Logout successful"}), 200


# ==========================================
# CREATE COMPLAINT
# ==========================================

@app.route("/api/complaints", methods=["POST"])
@login_required
def create_complaint():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request data"}), 400

    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()
    category = str(data.get("category", "")).strip()
    address = str(data.get("address", "")).strip()

    latitude = data.get("latitude")
    longitude = data.get("longitude")

    if not title or not description or not category or not address:
        return jsonify({"error": "All complaint fields are required"}), 400

    if not valid_coordinates(latitude, longitude):
        return jsonify({"error": "Invalid map coordinates"}), 400

    if latitude is not None:
        latitude = float(latitude)
        longitude = float(longitude)

    complaint = Complaint(
        title=title,
        description=description,
        category=category,
        address=address,
        latitude=latitude,
        longitude=longitude,
        user_id=session["user_id"]
    )

    db.session.add(complaint)
    db.session.commit()

    return jsonify({
        "message": "Complaint submitted successfully",
        "complaint": complaint_to_dict(complaint)
    }), 201


# ==========================================
# VIEW ALL / OWN COMPLAINTS
# ==========================================

@app.route("/api/complaints", methods=["GET"])
@login_required
def get_complaints():
    user = db.session.get(User, session["user_id"])

    if user.role == "admin":
        complaints = Complaint.query.order_by(Complaint.created_at.desc()).all()
    else:
        complaints = Complaint.query.filter_by(
            user_id=user.id
        ).order_by(Complaint.created_at.desc()).all()

    return jsonify([
        complaint_to_dict(item) for item in complaints
    ]), 200


# ==========================================
# VIEW SINGLE COMPLAINT
# ==========================================

@app.route("/api/complaints/<int:complaint_id>", methods=["GET"])
@login_required
def get_complaint(complaint_id):
    complaint = db.session.get(Complaint, complaint_id)
    user = db.session.get(User, session["user_id"])

    if not complaint:
        return jsonify({"error": "Complaint not found"}), 404

    if user.role != "admin" and complaint.user_id != user.id:
        return jsonify({"error": "Access denied"}), 403

    return jsonify(complaint_to_dict(complaint)), 200


# ==========================================
# UPDATE COMPLAINT
# ==========================================

@app.route("/api/complaints/<int:complaint_id>", methods=["PUT"])
@login_required
def update_complaint(complaint_id):
    complaint = db.session.get(Complaint, complaint_id)
    user = db.session.get(User, session["user_id"])

    if not complaint:
        return jsonify({"error": "Complaint not found"}), 404

    if user.role != "admin" and complaint.user_id != user.id:
        return jsonify({"error": "Access denied"}), 403

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request data"}), 400

    if user.role == "admin":
        if "status" in data:
            allowed_statuses = ["Pending", "In Progress", "Resolved", "Rejected"]

            if data["status"] not in allowed_statuses:
                return jsonify({"error": "Invalid complaint status"}), 400

            complaint.status = data["status"]

    for field in ["title", "description", "category", "address"]:
        if field in data and user.role == "citizen":
            value = str(data[field]).strip()

            if not value:
                return jsonify({"error": f"{field} cannot be empty"}), 400

            setattr(complaint, field, value)

    if user.role == "admin":
        for field in ["title", "description", "category", "address"]:
            if field in data:
                value = str(data[field]).strip()

                if not value:
                    return jsonify({"error": f"{field} cannot be empty"}), 400

                setattr(complaint, field, value)

    if "latitude" in data or "longitude" in data:
        latitude = data.get("latitude", complaint.latitude)
        longitude = data.get("longitude", complaint.longitude)

        if not valid_coordinates(latitude, longitude):
            return jsonify({"error": "Invalid map coordinates"}), 400

        complaint.latitude = float(latitude) if latitude is not None else None
        complaint.longitude = float(longitude) if longitude is not None else None

    db.session.commit()

    return jsonify({
        "message": "Complaint updated successfully",
        "complaint": complaint_to_dict(complaint)
    }), 200


# ==========================================
# DELETE COMPLAINT
# ==========================================

@app.route("/api/complaints/<int:complaint_id>", methods=["DELETE"])
@login_required
def delete_complaint(complaint_id):
    complaint = db.session.get(Complaint, complaint_id)
    user = db.session.get(User, session["user_id"])

    if not complaint:
        return jsonify({"error": "Complaint not found"}), 404

    if user.role != "admin" and complaint.user_id != user.id:
        return jsonify({"error": "Access denied"}), 403

    db.session.delete(complaint)
    db.session.commit()

    return jsonify({"message": "Complaint deleted successfully"}), 200


# ==========================================
# ADMIN DASHBOARD STATISTICS
# ==========================================

@app.route("/api/admin/dashboard", methods=["GET"])
@admin_required
def admin_dashboard():
    total = Complaint.query.count()
    pending = Complaint.query.filter_by(status="Pending").count()
    in_progress = Complaint.query.filter_by(status="In Progress").count()
    resolved = Complaint.query.filter_by(status="Resolved").count()
    rejected = Complaint.query.filter_by(status="Rejected").count()
    total_citizens = User.query.filter_by(role="citizen").count()

    return jsonify({
        "total_complaints": total,
        "pending": pending,
        "in_progress": in_progress,
        "resolved": resolved,
        "rejected": rejected,
        "total_citizens": total_citizens
    }), 200


# ==========================================
# MAP DATA
# ==========================================

@app.route("/api/map/complaints", methods=["GET"])
@login_required
def map_complaints():
    complaints = Complaint.query.filter(
        Complaint.latitude.isnot(None),
        Complaint.longitude.isnot(None)
    ).all()

    map_data = []

    for item in complaints:
        map_data.append({
            "id": item.id,
            "title": item.title,
            "category": item.category,
            "address": item.address,
            "latitude": item.latitude,
            "longitude": item.longitude,
            "status": item.status
        })

    return jsonify(map_data), 200


# ==========================================
# CREATE DATABASE AND START SERVER
# ==========================================

if __name__ == "__main__":
    with app.app_context():
        db.create_all()

    app.run(debug=True)
