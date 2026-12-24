
from flask import Flask, render_template, request, jsonify, session
from database import get_db_connection, create_tables
from werkzeug.security import generate_password_hash, check_password_hash
import os

# =================================
# 1. FLASK CONFIGURATION
# =================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

app = Flask(
    __name__,
    template_folder=os.path.join(FRONTEND_DIR, "templates"),
    static_folder=os.path.join(FRONTEND_DIR, "static")
)

app.secret_key = os.environ.get(
    "FLASK_SECRET_KEY",
    "expense-tracker-development-key"
)

# Create database tables
create_tables()


# =================================
# 2. HOME PAGE
# =================================

@app.route("/")
def home():
    return render_template("index.html")


# =================================
# 3. DASHBOARD PAGE
# =================================

@app.route("/dashboard")
def dashboard():
    return render_template("dashboard.html")


# =================================
# 4. ADD EXPENSE PAGE
# =================================

@app.route("/add-expense")
def add_expense():
    return render_template("add-expense.html")


# =================================
# 5. USER REGISTRATION
# =================================

@app.route("/register", methods=["POST"])
def register():

    data = request.get_json()

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"message": "Please fill all fields."}), 400

    if len(password) < 6:
        return jsonify({"message": "Password must contain at least 6 characters."}), 400

    hashed_password = generate_password_hash(password)

    connection = get_db_connection()

    try:
        connection.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            (name, email, hashed_password)
        )

        connection.commit()

        return jsonify({"message": "Account created successfully!"}), 201

    except Exception as error:
        if "UNIQUE constraint failed" in str(error):
            return jsonify({"message": "Email already registered."}), 409

        return jsonify({"message": "Registration failed."}), 500

    finally:
        connection.close()


# =================================
# 6. USER LOGIN
# =================================

@app.route("/login", methods=["POST"])
def login():

    data = request.get_json()

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"message": "Please enter email and password."}), 400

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
# 7. RUN FLASK
# =================================

@app.route("/save-transaction", methods=["POST"])
def save_transaction():

    if "user_id" not in session:
        return jsonify({"message": "Please login first."}), 401

    data = request.get_json()

    transaction_type = data.get("type")
    amount = data.get("amount")
    category = data.get("category")
    description = data.get("description")
    date = data.get("date")

    if not all([transaction_type, amount, category, description, date]):
        return jsonify({"message": "Please fill all fields."}), 400

    try:
        amount = float(amount)

        if amount <= 0:
            return jsonify({"message": "Amount must be greater than zero."}), 400

        if transaction_type not in ["income", "expense"]:
            return jsonify({"message": "Invalid transaction type."}), 400

    except (ValueError, TypeError):
        return jsonify({"message": "Invalid amount."}), 400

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


@app.route("/get-transactions", methods=["GET"])
def get_transactions():

    if "user_id" not in session:
        return jsonify({"message": "Please login first."}), 401

    connection = get_db_connection()

    try:
        transactions = connection.execute("""
            SELECT * FROM transactions
            WHERE user_id = ?
            ORDER BY date DESC, id DESC
        """, (session["user_id"],)).fetchall()

        transaction_list = [dict(row) for row in transactions]

        return jsonify(transaction_list)

    finally:
        connection.close()



# =================================
# 8. UPDATE TRANSACTION
# =================================

@app.route("/update-transaction/<int:transaction_id>", methods=["PUT"])
def update_transaction(transaction_id):

    if "user_id" not in session:
        return jsonify({"message": "Please login first."}), 401

    data = request.get_json() or {}

    amount = data.get("amount")
    description = data.get("description", "").strip()

    if not amount or not description:
        return jsonify({"message": "Please enter valid details."}), 400

    try:
        amount = float(amount)

        if amount <= 0:
            return jsonify({"message": "Amount must be greater than zero."}), 400

    except (ValueError, TypeError):
        return jsonify({"message": "Invalid amount."}), 400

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
            return jsonify({"message": "Transaction not found."}), 404

        return jsonify({
            "message": "Transaction updated successfully!"
        }), 200

    finally:
        connection.close()


# =================================
# 9. DELETE TRANSACTION
# =================================

@app.route("/delete-transaction/<int:transaction_id>", methods=["DELETE"])
def delete_transaction(transaction_id):

    if "user_id" not in session:
        return jsonify({"message": "Please login first."}), 401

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
            return jsonify({"message": "Transaction not found."}), 404

        return jsonify({
            "message": "Transaction deleted successfully!"
        }), 200

    finally:
        connection.close()



if __name__ == "__main__":
    app.run(debug=True)
