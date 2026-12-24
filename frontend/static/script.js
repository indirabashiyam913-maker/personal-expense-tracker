
console.log("JavaScript connected successfully!");

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // 1. LOGIN FORM
    // =====================================

    const loginForm = document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const email = document.getElementById("loginEmail").value.trim();
            const password = document.getElementById("loginPassword").value;
            const message = document.getElementById("loginMessage");

            if (!email || !password) {
                message.textContent = "Please fill all fields.";
                message.style.color = "red";
                return;
            }

            try {

                const response = await fetch("/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                });

                const result = await response.json();

                if (response.ok) {

                    message.textContent = result.message;
                    message.style.color = "green";

                    window.location.href = result.redirect;

                } else {

                    message.textContent = result.message || "Login failed.";
                    message.style.color = "red";

                }

            } catch (error) {

                console.error("Login error:", error);

                message.textContent = "Unable to connect to server.";
                message.style.color = "red";

            }

        });

    }


    // =====================================
    // 2. REGISTRATION FORM
    // =====================================

    const registerForm = document.getElementById("registerForm");

    if (registerForm) {

        registerForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("registerEmail").value.trim();
            const password = document.getElementById("registerPassword").value;

            const message = document.getElementById("registerMessage");

            if (!name || !email || !password) {

                message.textContent = "Please fill all fields.";
                message.style.color = "red";
                return;

            }

            if (password.length < 6) {

                message.textContent = "Password must contain at least 6 characters.";
                message.style.color = "red";
                return;

            }

            try {

                const response = await fetch("/register", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: name,
                        email: email,
                        password: password
                    })
                });

                const result = await response.json();

                message.textContent = result.message || "Registration completed.";
                message.style.color = response.ok ? "green" : "red";

                if (response.ok) {
                    registerForm.reset();
                }

            } catch (error) {

                console.error("Registration error:", error);

                message.textContent = "Unable to connect to server.";
                message.style.color = "red";

            }

        });

    }


    // =====================================
    // 3. SAVE TRANSACTION
    // =====================================

    const expenseForm = document.getElementById("expenseForm");

    if (expenseForm) {

        expenseForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const message = document.getElementById("transactionMessage");

            const transaction = {
                type: document.getElementById("type").value,
                amount: Number(document.getElementById("amount").value),
                category: document.getElementById("category").value,
                description: document.getElementById("description").value.trim(),
                date: document.getElementById("date").value
            };

            if (
                !transaction.type ||
                !Number.isFinite(transaction.amount) ||
                transaction.amount <= 0 ||
                !transaction.category ||
                !transaction.description ||
                !transaction.date
            ) {

                message.textContent = "Please enter all transaction details correctly.";
                message.style.color = "red";
                return;

            }

            try {

                const response = await fetch("/save-transaction", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(transaction)
                });

                const result = await response.json();

                message.textContent = result.message || "Transaction request completed.";
                message.style.color = response.ok ? "green" : "red";

                if (response.ok) {

                    expenseForm.reset();

                }

            } catch (error) {

                console.error("Transaction error:", error);

                message.textContent = "Unable to save transaction.";
                message.style.color = "red";

            }

        });

    }


    // =====================================
    // 4. LOAD DASHBOARD
    // =====================================

    async function loadDashboard() {

        const transactionList = document.getElementById("transactionList");

        // Check whether the current page is dashboard

        if (!transactionList) {
            return;
        }

        try {

            const response = await fetch("/get-transactions");

            if (!response.ok) {

                transactionList.innerHTML =
                    "<tr><td colspan='6'>Please login to view transactions.</td></tr>";

                return;

            }

            const transactions = await response.json();

            let totalIncome = 0;
            let totalExpense = 0;

            transactionList.innerHTML = "";

            transactions.forEach(function (transaction) {

                const amount = Number(transaction.amount);

                if (transaction.type === "income") {

                    totalIncome += amount;

                } else {

                    totalExpense += amount;

                }

                const row = document.createElement("tr");

                const values = [
                    transaction.date,
                    transaction.description,
                    transaction.category,
                    transaction.type,
                    "₹" + amount.toFixed(2)
                ];

                values.forEach(function (value) {

                    const cell = document.createElement("td");

                    cell.textContent = value;

                    row.appendChild(cell);

                });

                // EDIT BUTTON

                const editCell = document.createElement("td");

                const editButton = document.createElement("button");

                editButton.textContent = "Edit";

                editButton.type = "button";

                editButton.addEventListener("click", function () {
                    editTransaction(transaction.id);
                });

                editCell.appendChild(editButton);

                row.appendChild(editCell);

                // DELETE BUTTON

                const deleteCell = document.createElement("td");

                const deleteButton = document.createElement("button");

                deleteButton.textContent = "Delete";

                deleteButton.type = "button";

                deleteButton.addEventListener("click", function () {
                    deleteTransaction(transaction.id);
                });

                deleteCell.appendChild(deleteButton);

                row.appendChild(deleteCell);

                transactionList.appendChild(row);

            });


            // UPDATE TOTAL INCOME

            document.getElementById("totalIncome").textContent =
                "₹" + totalIncome.toFixed(2);


            // UPDATE TOTAL EXPENSE

            document.getElementById("totalExpense").textContent =
                "₹" + totalExpense.toFixed(2);


            // UPDATE BALANCE

            document.getElementById("balance").textContent =
                "₹" + (totalIncome - totalExpense).toFixed(2);


            if (transactions.length === 0) {

                transactionList.innerHTML =
                    "<tr><td colspan='7'>No transactions yet.</td></tr>";

            }

        } catch (error) {

            console.error("Dashboard error:", error);

            transactionList.innerHTML =
                "<tr><td colspan='7'>Unable to load transactions.</td></tr>";

        }

    }


    // =====================================
    // 5. EDIT TRANSACTION
    // =====================================

    async function editTransaction(id) {

        const newAmount = prompt("Enter new amount:");

        if (newAmount === null) return;

        const amount = Number(newAmount);

        if (!Number.isFinite(amount) || amount <= 0) {

            alert("Please enter a valid amount.");
            return;

        }

        const newDescription = prompt("Enter new description:");

        if (newDescription === null) return;

        if (newDescription.trim() === "") {

            alert("Description cannot be empty.");
            return;

        }

        try {

            const response = await fetch("/update-transaction/" + id, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    amount: amount,
                    description: newDescription.trim()
                })
            });

            const result = await response.json();

            if (response.ok) {

                alert(result.message || "Transaction updated successfully!");

                await loadDashboard();

            } else {

                alert(result.message || "Unable to update transaction.");

            }

        } catch (error) {

            console.error("Edit error:", error);

            alert("Something went wrong while updating.");

        }

    }


    // =====================================
    // 6. DELETE TRANSACTION
    // =====================================

    async function deleteTransaction(id) {

        const confirmDelete = confirm(
            "Are you sure you want to delete this transaction?"
        );

        if (!confirmDelete) return;

        try {

            const response = await fetch("/delete-transaction/" + id, {
                method: "DELETE"
            });

            const result = await response.json();

            if (response.ok) {

                alert(result.message || "Transaction deleted successfully!");

                await loadDashboard();

            } else {

                alert(result.message || "Unable to delete transaction.");

            }

        } catch (error) {

            console.error("Delete error:", error);

            alert("Something went wrong while deleting.");

        }

    }


    // =====================================
    // 7. LOAD DASHBOARD AUTOMATICALLY
    // =====================================

    loadDashboard();

});
