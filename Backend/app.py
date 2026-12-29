
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from database import get_db_connection, create_tables
from werkzeug.security import generate_password_hash, check_password_hash
from email.message import EmailMessage
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
import os
import smtplib
import secrets
import ssl


# =================================
# 1. FLASK CONFIGURATION
# =================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

# Load environment variables from project root
load_dotenv(os.path.join(BASE_DIR, ".env"))

MAIL_USERNAME = os.getenv("MAIL_USERNAME")
MAIL_PASSWORD = os.getenv("MAIL_PASSWORD")

print("MAIL_USERNAME loaded:", bool(MAIL_USERNAME))
print("MAIL_PASSWORD loaded:", bool(MAIL_PASSWORD))
print("MAIL_PASSWORD length:", len(MAIL_PASSWORD or ""))

app = Flask(
    __name__,
    template_folder=os.path.join(FRONTEND_DIR, "templates"),
    static_folder=os.path.join(FRONTEND_DIR, "static")
)

app.secret_key = os.getenv(
    "FLASK_SECRET_KEY",
    "expense-tracker-development-key"
)

create_tables()


# =================================
# 2. SEND OTP EMAIL FUNCTION
# =================================

def send_otp_email(receiver_email, otp):

    if not MAIL_USERNAME or not MAIL_PASSWORD:
        raise ValueError("Email credentials are missing in .env file.")

    message = EmailMessage()

    message["Subject"] = "ExpenseTrack - Password Reset OTP"
    message["From"] = MAIL_USERNAME.strip()
    message["To"] = receiver_email

    message.set_content(f"""
Hello,

We received a request to reset your ExpenseTrack password.

Your verification code is: {otp}

This OTP is valid for 5 minutes.

If you did not request this, please ignore this email.

Regards,
ExpenseTrack Team
""")

    context = ssl.create_default_context()

    with smtplib.SMTP(
        "smtp.gmail.com",
        587,
        timeout=30
    ) as server:

        server.ehlo()
        server.starttls(context=context)
        server.ehlo()

        server.login(
            MAIL_USERNAME.strip(),
            MAIL_PASSWORD.strip()
        )

        server.send_message(message)


# =================================
# 3. HOME PAGE
# =================================

@app.route("/")
def home():
    return redirect(url_for("login"))


# =================================
# 4. LOGIN
# =================================

@app.route("/login", methods=["GET", "POST"])
def login():

    if request.method == "GET":
        return render_template("login.html")

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Please enter email and password."
        }), 400

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if user and check_password_hash(user["password"], password):

            session["user_id"] = user["id"]
            session["user_name"] = user["name"]

            return jsonify({
                "message": "Login successful!",
                "redirect": "/dashboard"
            })

        return jsonify({
            "message": "Invalid email or password."
        }), 401

    finally:
        connection.close()


# =================================
# 5. REGISTRATION
# =================================

@app.route("/register", methods=["GET", "POST"])
def register():

    if request.method == "GET":
        return render_template("register.html")

    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({
            "message": "Please fill all fields."
        }), 400

    if len(password) < 6:
        return jsonify({
            "message": "Password must contain at least 6 characters."
        }), 400

    hashed_password = generate_password_hash(password)

    connection = get_db_connection()

    try:
        connection.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            (name, email, hashed_password)
        )

        connection.commit()

        return jsonify({
            "message": "Account created successfully!"
        }), 201

    except Exception as error:

        if "unique constraint" in str(error).lower():
            return jsonify({
                "message": "Email already registered."
            }), 409

        app.logger.exception("Registration failed")

        return jsonify({
            "message": "Registration failed."
        }), 500

    finally:
        connection.close()


# =================================
# 6. FORGOT PASSWORD PAGE
# =================================

@app.route("/forgot_password")
def forgot_password():
    return render_template("forgot_password.html")


# =================================
# 7. DASHBOARD
# =================================

@app.route("/dashboard")
def dashboard():

    if "user_id" not in session:
        return redirect(url_for("login"))

    return render_template("dashboard.html")


# =================================
# 8. SEND OTP
# =================================

@app.route("/send-otp", methods=["POST"])
def send_otp():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()

    if not email:
        return jsonify({
            "message": "Please enter your email."
        }), 400

    connection = get_db_connection()

    try:

        user = connection.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        # Do not reveal whether an email is registered
        if not user:
            return jsonify({
                "message": "If the email is registered, an OTP will be sent."
            }), 200

        # Generate six-digit OTP
        otp = f"{secrets.randbelow(1000000):06d}"

        # Hash OTP before storing
        otp_hash = generate_password_hash(otp)

        now = datetime.now(timezone.utc)

        expires_at = (
            now + timedelta(minutes=5)
        ).isoformat()

        created_at = now.isoformat()

        # Save OTP in database
        connection.execute("""
            INSERT INTO password_reset_otps
            (user_id, otp_hash, expires_at, attempts, created_at)
            VALUES (?, ?, ?, 0, ?)

            ON CONFLICT(user_id) DO UPDATE SET
                otp_hash = excluded.otp_hash,
                expires_at = excluded.expires_at,
                attempts = 0,
                created_at = excluded.created_at
        """, (
            user["id"],
            otp_hash,
            expires_at,
            created_at
        ))

        connection.commit()

        # Send OTP email
        try:

            send_otp_email(email, otp)

        except Exception:

            app.logger.exception("OTP email sending failed")

            connection.execute(
                "DELETE FROM password_reset_otps WHERE user_id = ?",
                (user["id"],)
            )

            connection.commit()

            return jsonify({
                "message": "Unable to send verification email. Please try again."
            }), 500

        return jsonify({
            "message": "OTP sent successfully! Please check your email."
        }), 200

    finally:
        connection.close()


# =================================
# 9. VERIFY OTP
# =================================

@app.route("/verify-otp", methods=["POST"])
def verify_otp():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    otp = data.get("otp", "").strip()

    if not email or not otp:
        return jsonify({
            "message": "Please enter your email and OTP."
        }), 400

    connection = get_db_connection()

    try:

        user = connection.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if not user:
            return jsonify({
                "message": "Invalid or expired OTP."
            }), 400

        record = connection.execute("""
            SELECT * FROM password_reset_otps
            WHERE user_id = ?
        """, (user["id"],)).fetchone()

        if not record:
            return jsonify({
                "message": "Invalid or expired OTP."
            }), 400

        if datetime.now(timezone.utc) >= datetime.fromisoformat(
            record["expires_at"]
        ):

            connection.execute(
                "DELETE FROM password_reset_otps WHERE user_id = ?",
                (user["id"],)
            )

            connection.commit()

            return jsonify({
                "message": "OTP has expired."
            }), 400

        if record["attempts"] >= 5:
            return jsonify({
                "message": "Too many attempts. Request a new OTP."
            }), 429

        if not check_password_hash(record["otp_hash"], otp):

            connection.execute("""
                UPDATE password_reset_otps
                SET attempts = attempts + 1
                WHERE user_id = ?
            """, (user["id"],))

            connection.commit()

            return jsonify({
                "message": "Incorrect OTP."
            }), 400

        # OTP verified successfully
        session["reset_user_id"] = user["id"]

        session["reset_verified_until"] = (
            datetime.now(timezone.utc) + timedelta(minutes=10)
        ).isoformat()

        connection.execute(
            "DELETE FROM password_reset_otps WHERE user_id = ?",
            (user["id"],)
        )

        connection.commit()

        return jsonify({
            "message": "Email verified successfully. You can reset your password."
        }), 200

    finally:
        connection.close()


# =================================
# 10. RESET PASSWORD
# =================================

@app.route("/reset-password", methods=["POST"])
def reset_password():

    user_id = session.get("reset_user_id")
    verified_until = session.get("reset_verified_until")

    if not user_id or not verified_until:
        return jsonify({
            "message": "Please verify your email first."
        }), 401

    if datetime.now(timezone.utc) >= datetime.fromisoformat(verified_until):

        session.pop("reset_user_id", None)
        session.pop("reset_verified_until", None)

        return jsonify({
            "message": "Verification expired. Please verify again."
        }), 401

    data = request.get_json() or {}

    new_password = data.get("new_password", "")
    confirm_password = data.get("confirm_password", "")

    if len(new_password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters."
        }), 400

    if new_password != confirm_password:
        return jsonify({
            "message": "Passwords do not match."
        }), 400

    hashed_password = generate_password_hash(new_password)

    connection = get_db_connection()

    try:

        connection.execute("""
            UPDATE users
            SET password = ?
            WHERE id = ?
        """, (hashed_password, user_id))

        connection.commit()

        session.pop("reset_user_id", None)
        session.pop("reset_verified_until", None)

        return jsonify({
            "message": "Password reset successfully! Please login."
        }), 200

    finally:
        connection.close()


# =================================
# 11. ADD EXPENSE PAGE
# =================================

@app.route("/add-expense")
def add_expense():

    if "user_id" not in session:
        return redirect(url_for("login"))

    return render_template("add-expense.html")


# =================================
# 12. SAVE TRANSACTION
# =================================

@app.route("/save-transaction", methods=["POST"])
def save_transaction():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first."
        }), 401

    data = request.get_json() or {}

    transaction_type = data.get("type")
    amount = data.get("amount")
    category = data.get("category")
    description = data.get("description")
    date = data.get("date")

    if not all([
        transaction_type,
        amount,
        category,
        description,
        date
    ]):
        return jsonify({
            "message": "Please fill all fields."
        }), 400

    try:

        amount = float(amount)

        if amount <= 0:
            return jsonify({
                "message": "Amount must be greater than zero."
            }), 400

        if transaction_type not in ["income", "expense"]:
            return jsonify({
                "message": "Invalid transaction type."
            }), 400

    except (ValueError, TypeError):

        return jsonify({
            "message": "Invalid amount."
        }), 400

    connection = get_db_connection()

    try:

        connection.execute("""
            INSERT INTO transactions
            (user_id, type, amount, category, description, date)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            session["user_id"],
            transaction_type,
            amount,
            category,
            description,
            date
        ))

        connection.commit()

        return jsonify({
            "message": "Transaction saved successfully!"
        }), 201

    finally:
        connection.close()


# =================================
# 13. GET TRANSACTIONS
# =================================

@app.route("/get-transactions", methods=["GET"])
def get_transactions():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first."
        }), 401

    connection = get_db_connection()

    try:

        transactions = connection.execute("""
            SELECT * FROM transactions
            WHERE user_id = ?
            ORDER BY date DESC, id DESC
        """, (session["user_id"],)).fetchall()

        transaction_list = [
            dict(row) for row in transactions
        ]

        return jsonify(transaction_list)

    finally:
        connection.close()


# =================================
# 14. UPDATE TRANSACTION
# =================================

@app.route("/update-transaction/<int:transaction_id>", methods=["PUT"])
def update_transaction(transaction_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first."
        }), 401

    data = request.get_json() or {}

    amount = data.get("amount")
    description = data.get("description", "").strip()

    if not amount or not description:
        return jsonify({
            "message": "Please enter valid details."
        }), 400

    try:

        amount = float(amount)

        if amount <= 0:
            return jsonify({
                "message": "Amount must be greater than zero."
            }), 400

    except (ValueError, TypeError):

        return jsonify({
            "message": "Invalid amount."
        }), 400

    connection = get_db_connection()

    try:

        cursor = connection.execute("""
            UPDATE transactions
            SET amount = ?, description = ?
            WHERE id = ? AND user_id = ?
        """, (
            amount,
            description,
            transaction_id,
            session["user_id"]
        ))

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "message": "Transaction not found."
            }), 404

        return jsonify({
            "message": "Transaction updated successfully!"
        }), 200

    finally:
        connection.close()


# =================================
# 15. DELETE TRANSACTION
# =================================

@app.route("/delete-transaction/<int:transaction_id>", methods=["DELETE"])
def delete_transaction(transaction_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first."
        }), 401

    connection = get_db_connection()

    try:

        cursor = connection.execute("""
            DELETE FROM transactions
            WHERE id = ? AND user_id = ?
        """, (
            transaction_id,
            session["user_id"]
        ))

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "message": "Transaction not found."
            }), 404

        return jsonify({
            "message": "Transaction deleted successfully!"
        }), 200

    finally:
        connection.close()

# =====================================
# MONTHLY SPENDING BUDGET
# =====================================

@app.route("/save-budget", methods=["POST"])
def save_budget():

    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Please login first."
        }), 401

    data = request.get_json()

    try:
        spending_limit = float(data.get("spending_limit", 0))

        if spending_limit <= 0:
            return jsonify({
                "success": False,
                "message": "Please enter a valid spending limit."
            }), 400

        from datetime import datetime
        month = datetime.now().strftime("%Y-%m")

        connection = get_db_connection()

        connection.execute("""
            INSERT INTO monthly_budgets (user_id, month, spending_limit)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id, month)
            DO UPDATE SET spending_limit = excluded.spending_limit
        """, (session["user_id"], month, spending_limit))

        connection.commit()
        connection.close()

        return jsonify({
            "success": True,
            "message": "Monthly spending limit saved successfully!"
        })

    except (ValueError, TypeError):
        return jsonify({
            "success": False,
            "message": "Please enter a valid amount."
        }), 400



@app.route("/get-budget", methods=["GET"])
def get_budget():

    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Please login first."
        }), 401

    month = datetime.now().strftime("%Y-%m")

    connection = get_db_connection()

    try:
        budget = connection.execute("""
            SELECT spending_limit
            FROM monthly_budgets
            WHERE user_id = ? AND month = ?
        """, (session["user_id"], month)).fetchone()

        expenses = connection.execute("""
            SELECT COALESCE(SUM(amount), 0) AS total
            FROM transactions
            WHERE user_id = ?
            AND type = 'expense'
            AND substr(date, 1, 7) = ?
        """, (session["user_id"], month)).fetchone()

        spending_limit = float(budget["spending_limit"]) if budget else 0
        total_expenses = float(expenses["total"]) if expenses else 0

        remaining = spending_limit - total_expenses

        percentage = (
            (total_expenses / spending_limit) * 100
            if spending_limit > 0 else 0
        )

        # Budget warning system
        warning_level = "normal"
        warning_message = ""

        if spending_limit > 0:

            if percentage >= 100:
                warning_level = "danger"
                warning_message = (
                    "Budget exceeded! You have crossed your monthly spending limit."
                )

            elif percentage >= 90:
                warning_level = "danger"
                warning_message = (
                    f"Critical warning! You have used {percentage:.1f}% "
                    f"of your budget. Only ₹{remaining:.2f} remaining."
                )

            elif percentage >= 80:
                warning_level = "warning"
                warning_message = (
                    f"Budget alert! You have used {percentage:.1f}% "
                    f"of your monthly budget. Only ₹{remaining:.2f} remaining."
                )

        return jsonify({
            "success": True,
            "spending_limit": spending_limit,
            "total_expenses": total_expenses,
            "remaining": remaining,
            "percentage": round(percentage, 2),
            "warning_level": warning_level,
            "warning_message": warning_message
        })

    finally:
        connection.close()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )