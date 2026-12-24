# ExpenseTrack – Personal Expense Tracker

##  Project Overview

ExpenseTrack is a web-based Personal Expense Tracker application developed to help users manage their personal finances efficiently.

The application allows users to register, log in, record their income and expenses, view transaction history, edit transactions, and delete transactions. It also automatically calculates total income, total expenses, and the available balance.

The main objective of this project is to provide a simple and user-friendly platform for tracking daily financial activities.

##  Project Objectives

- Manage personal income and expenses.
- Maintain a record of daily transactions.
- Calculate total income and expenses automatically.
- Track the available account balance.
- Allow users to update and delete transactions.
- Store user and transaction information in a database.

##  Technologies Used

Technology          Purpose

HTML5               Structure of web pages

CSS3                Styling and user interface

JavaScript          Frontend functionality and API communication

Python              Backend programming

Flask               Web framework and API handling

SQLite              Database management

DBeaver             Database viewing and management

##  Features

### 1. User Registration
- New users can create an account.
- User details are stored in the SQLite database.
- Passwords are stored as securely generated hashes.

### 2. User Login
- Registered users can log in using their email and password.
- Flask sessions are used to identify logged-in users.

### 3. Dashboard
- Displays total income.
- Displays total expenses.
- Calculates the available balance.
- Displays transaction history.

### 4. Transaction Management
- Add new income transactions.
- Add new expense transactions.
- Edit existing transactions.
- Delete transactions.

### 5. Database Management
- Stores user information.
- Stores transaction details.
- Uses SQLite for persistent data storage.

##  Database Structure

The application uses SQLite with two main tables.

**Users Table**

- id
- name
- email
- password

**Transactions Table**

- id
- user_id
- type
- amount
- category
- description
- date

##  Project Structure

```text
Personal Expense Tracker/
│
├── Backend/
│   ├── app.py
│   ├── database.py
│   └── expense.db
│
├── frontend/
│   ├── templates/
│   │   ├── index.html
│   │   ├── dashboard.html
│   │   └── add-expense.html
│   │
│   └── static/
│       ├── style.css
│       └── script.js
│
├── requirements.txt
├── .gitignore
└── README.md
```

*Note: The SQLite database file is created locally when the Flask application initializes. It is excluded from the GitHub repository.*

##  Installation and Setup

### Step 1: Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the project directory

```bash
cd Personal-Expense-Tracker
```

### Step 3: Install the required dependencies

```bash
pip install -r requirements.txt
```

### Step 4: Run the Flask application

```bash
python Backend/app.py
```

### Step 5: Open the application

Visit the following address in your browser:

```text
http://127.0.0.1:5000/
```

##  CRUD Operations

The project implements CRUD operations:

- **Create:** Add new income and expense transactions.
- **Read:** View saved transactions.
- **Update:** Edit existing transaction details.
- **Delete:** Remove transactions from the database.

##  Balance Calculation

The application calculates the available balance using the following formula:

**Available Balance = Total Income − Total Expenses**

##  Future Enhancements

- Monthly and yearly expense reports.
- Graphical representation of income and expenses.
- Expense category analysis.
- Monthly budget management.
- Downloadable financial reports.
- Improved mobile responsiveness.

##  Learning Outcomes

Through this project, I gained practical experience in:

- Frontend and backend development.
- Python Flask web application development.
- SQLite database connectivity.
- API communication using JavaScript Fetch API.
- User registration and authentication.
- CRUD operations.
- Database management using DBeaver.

##  Developer

Developed as a Personal Expense Tracker project to demonstrate full-stack web development skills using HTML, CSS, JavaScript, Python Flask, and SQLite.

---

**ExpenseTrack – Manage your income and expenses easily!**
