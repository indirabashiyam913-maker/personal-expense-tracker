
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

            try {
                const response = await fetch("/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password })
                });

                const result = await response.json();

                message.textContent = result.message;
                message.style.color = response.ok ? "green" : "red";

                if (response.ok) {
                    window.location.href = result.redirect;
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
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, email, password })
                });

                const result = await response.json();

                message.textContent = result.message;
                message.style.color = response.ok ? "green" : "red";

                if (response.ok) {
                    registerForm.reset();

                    setTimeout(function () {
                        window.location.href = "/login";
                    }, 1500);
                }

            } catch (error) {
                console.error("Registration error:", error);
                message.textContent = "Unable to connect to server.";
                message.style.color = "red";
            }
        });
    }

// =====================================
// TRANSACTION DATE VALIDATION
// =====================================

const transactionDate = document.getElementById("date");

function setTransactionDateLimit() {
    if (!transactionDate) return;

    const now = new Date();

    const today =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    transactionDate.max = today;

    if (!transactionDate.value) {
        transactionDate.value = today;
    }
}

setTransactionDateLimit();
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
            message.textContent =
                "Please enter all transaction details correctly.";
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

            if (response.ok) {

                message.textContent = "Transaction added successfully!";
                message.style.color = "green";

                // Automatically redirect to dashboard
                setTimeout(function () {
                    window.location.href = "/dashboard";
                }, 700);

            } else {
                message.textContent =
                    result.message || "Unable to save transaction.";
                message.style.color = "red";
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

        const transactionList =
            document.getElementById("transactionList");

        if (!transactionList) return;

        try {
            const response = await fetch("/get-transactions");

            if (!response.ok) {
                transactionList.innerHTML =
                    "<tr><td colspan='7'>Please login to view transactions.</td></tr>";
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

            const incomeElement =
                document.getElementById("totalIncome");

            const expenseElement =
                document.getElementById("totalExpense");

            const balanceElement =
                document.getElementById("balance");

            if (incomeElement) {
                incomeElement.textContent =
                    "₹" + totalIncome.toFixed(2);
            }

            if (expenseElement) {
                expenseElement.textContent =
                    "₹" + totalExpense.toFixed(2);
            }

            if (balanceElement) {
                balanceElement.textContent =
                    "₹" + (totalIncome - totalExpense).toFixed(2);
            }
// =====================================
// SAVINGS VS SPENDING PIE CHART
// =====================================

const chartCanvas = document.getElementById("savingsSpentChart");
const chartBalance = document.getElementById("chartBalance");

const availableBalance = totalIncome - totalExpense;
const savings = Math.max(availableBalance, 0);
const spent = totalExpense;

// Percentages based on savings + spending
const total = savings + spent;

const savingsPercentage = total > 0
    ? (savings / total) * 100
    : 0;

const spentPercentage = total > 0
    ? (spent / total) * 100
    : 0;

if (chartBalance) {
    chartBalance.textContent =
        "₹" + availableBalance.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
}

if (chartCanvas && typeof Chart !== "undefined") {

    if (window.savingsSpentChart instanceof Chart) {
        window.savingsSpentChart.destroy();
    }

    window.savingsSpentChart = new Chart(chartCanvas, {
        type: "doughnut",

        data: {
            labels: ["Savings", "Spent"],
            datasets: [{
                data: total > 0 ? [savings, spent] : [1],
                backgroundColor: total > 0
                    ? ["#34d399", "#fb7185"]
                    : ["#475569"],
                borderColor: "#141e30",
                borderWidth: 4,
                hoverOffset: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "65%",

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: "#e5eaf5",
                        padding: 20
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {
                            if (total <= 0) {
                                return "No transaction data";
                            }

                            const percentage = context.dataIndex === 0
                                ? savingsPercentage
                                : spentPercentage;

                            return context.label + ": ₹" +
                                context.raw.toLocaleString("en-IN") +
                                " (" + percentage.toFixed(1) + "%)";
                        }
                    }
                }
            }
        },

        plugins: [{
            id: "percentageLabels",

            afterDatasetsDraw(chart) {
                if (total <= 0) return;

                const ctx = chart.ctx;
                const meta = chart.getDatasetMeta(0);

                meta.data.forEach((arc, index) => {
                    const position = arc.tooltipPosition();
                    const percentage = index === 0
                        ? savingsPercentage
                        : spentPercentage;

                    ctx.save();
                    ctx.fillStyle = "#ffffff";
                    ctx.font = "bold 13px Arial";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(
                        percentage.toFixed(1) + "%",
                        position.x,
                        position.y
                    );
                    ctx.restore();
                });
            }
        }]
    });

}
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
// MONTHLY SPENDING BUDGET
// =====================================

async function loadBudget() {

    const budgetAmount = document.getElementById("budgetAmount");
    const budgetSpent = document.getElementById("budgetSpent");
    const budgetRemaining = document.getElementById("budgetRemaining");
    const budgetProgress = document.getElementById("budgetProgress");
    const budgetStatus = document.getElementById("budgetStatus");
    const budgetMessage = document.getElementById("budgetMessage");

    const budgetAlert = document.getElementById("budgetAlert");
    const budgetAlertIcon = document.getElementById("budgetAlertIcon");
    const budgetAlertText = document.getElementById("budgetAlertText");

    if (!budgetAmount) return;

    const formatCurrency = function (amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR"
        }).format(amount);
    };

    try {

        const response = await fetch("/get-budget");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load budget.");
        }

        const limit = Number(result.spending_limit) || 0;
        const spent = Number(result.total_expenses) || 0;
        const remaining = limit - spent;

        const percentage = limit > 0
            ? (spent / limit) * 100
            : 0;

        budgetAmount.textContent = formatCurrency(limit);
        budgetSpent.textContent = formatCurrency(spent);
        budgetRemaining.textContent = formatCurrency(remaining);

        // Hide old warning
        if (budgetAlert) {
            budgetAlert.style.display = "none";
            budgetAlert.className = "budget-alert";
        }

        if (limit <= 0) {

            if (budgetProgress) {
                budgetProgress.style.width = "0%";
            }

            if (budgetStatus) {
                budgetStatus.textContent = "No monthly budget set yet.";
                budgetStatus.style.color = "#777";
            }

            if (budgetMessage) {
                budgetMessage.textContent =
                    "Set your monthly spending limit to start tracking.";
            }

            return;
        }

        const progress = Math.min(percentage, 100);

        if (budgetProgress) {
            budgetProgress.style.width = progress + "%";

            if (percentage >= 100) {
                budgetProgress.style.backgroundColor = "#dc2626";
            } else if (percentage >= 80) {
                budgetProgress.style.backgroundColor = "#f59e0b";
            } else {
                budgetProgress.style.backgroundColor = "#16a34a";
            }
        }

        let alertClass = "";
        let alertIcon = "";
        let alertText = "";

        if (percentage >= 100) {

            alertClass = "danger";
            alertIcon = "🚨";
            alertText =
                "Monthly budget exceeded! You have crossed your limit by " +
                formatCurrency(Math.abs(remaining)) + ".";

            budgetStatus.textContent = "Monthly budget exceeded!";
            budgetStatus.style.color = "#dc2626";

            budgetMessage.textContent =
                "You have exceeded your monthly spending limit.";

        } else if (percentage >= 90) {

            alertClass = "danger";
            alertIcon = "⚠️";
            alertText =
                "Critical warning! You have used " +
                percentage.toFixed(1) +
                "% of your budget. Only " +
                formatCurrency(remaining) + " remaining.";

            budgetStatus.textContent = "Critical budget warning!";
            budgetStatus.style.color = "#dc2626";

            budgetMessage.textContent =
                "Your monthly spending limit is almost reached.";

        } else if (percentage >= 80) {

            alertClass = "warning";
            alertIcon = "⚠️";
            alertText =
                "Budget warning! You have used " +
                percentage.toFixed(1) +
                "% of your budget. Only " +
                formatCurrency(remaining) + " remaining.";

            budgetStatus.textContent = "You are approaching your limit!";
            budgetStatus.style.color = "#d97706";

            budgetMessage.textContent =
                "Be careful with your spending this month.";

        } else {

            budgetStatus.textContent = "You are within your budget.";
            budgetStatus.style.color = "#16a34a";

            budgetMessage.textContent =
                "You have " + formatCurrency(remaining) +
                " remaining this month.";
        }

        // Display automatic warning
        if (budgetAlert && alertClass) {

            budgetAlert.className = "budget-alert " + alertClass;
            budgetAlert.style.display = "flex";

            budgetAlertIcon.textContent = alertIcon;
            budgetAlertText.textContent = alertText;
        }

    } catch (error) {

        console.error("Budget loading error:", error);

        if (budgetMessage) {
            budgetMessage.textContent =
                "Unable to load monthly budget.";
        }
    }
}


// =====================================
// SAVE MONTHLY BUDGET
// =====================================

const monthlyBudgetForm =
    document.getElementById("monthlyBudgetForm");

if (monthlyBudgetForm) {

    monthlyBudgetForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const budgetInput =
            document.getElementById("budgetLimit");

        const budgetMessage =
            document.getElementById("budgetMessage");

        const amount = Number(budgetInput.value);

        if (!Number.isFinite(amount) || amount <= 0) {
            budgetMessage.textContent =
                "Please enter a valid monthly spending limit.";
            budgetMessage.style.color = "red";
            return;
        }

        try {

            const response = await fetch("/save-budget", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    spending_limit: amount
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to save budget."
                );
            }

            budgetInput.value = "";

            await loadBudget();

            budgetMessage.textContent = result.message;
            budgetMessage.style.color = "green";

        } catch (error) {

            console.error("Budget saving error:", error);

            budgetMessage.textContent = error.message;
            budgetMessage.style.color = "red";
        }
    });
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
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    amount: amount,
                    description: newDescription.trim()
                })
            });

            const result = await response.json();

            if (response.ok) {
                alert(result.message);
                await loadDashboard();
                await loadBudget();
            } else {
                alert(result.message);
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
                alert(result.message);
                await loadDashboard();
                await loadBudget();
            } else {
                alert(result.message);
            }

        } catch (error) {
            console.error("Delete error:", error);
            alert("Something went wrong while deleting.");
        }
    }


   // 7. LOAD DASHBOARD AND BUDGET AUTOMATICALLY

loadDashboard();
loadBudget();


    // =====================================
    // 8. COMMON JSON REQUEST FUNCTION
    // =====================================

    async function sendRequest(url, data) {

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (error) {
            console.error(
                "Server returned non-JSON response:",
                response.status,
                responseText
            );

            throw new Error(
                "Server returned an unexpected response. Check Flask terminal."
            );
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Something went wrong."
            );
        }

        return result;
    }


    // =====================================
    // 9. FORGOT PASSWORD - EMAIL OTP
    // =====================================

    const sendOtpBtn =
        document.getElementById("sendOtpBtn");

    if (sendOtpBtn) {

        const emailSection =
            document.getElementById("emailSection");

        const otpSection =
            document.getElementById("otpSection");

        const passwordSection =
            document.getElementById("passwordSection");

        const emailInput =
            document.getElementById("resetEmail");

        const otpInput =
            document.getElementById("resetOtp");

        const message =
            document.getElementById("resetMessage");

        const verifyOtpBtn =
            document.getElementById("verifyOtpBtn");

        const resetPasswordBtn =
            document.getElementById("resetPasswordBtn");


        function showMessage(text, success = false) {
            message.textContent = text;
            message.style.color = success ? "green" : "red";
        }


        // SEND OTP

        sendOtpBtn.addEventListener("click", async function () {

            const email = emailInput.value.trim();

            if (!email) {
                showMessage("Please enter your email.");
                return;
            }

            sendOtpBtn.disabled = true;
            showMessage("Sending OTP...", true);

            try {
                const result = await sendRequest(
                    "/send-otp",
                    { email: email }
                );

                showMessage(result.message, true);
                otpSection.hidden = false;

            } catch (error) {
                showMessage(error.message);
                console.error("Send OTP error:", error);

            } finally {
                sendOtpBtn.disabled = false;
            }
        });


        // VERIFY OTP

        if (verifyOtpBtn) {

            verifyOtpBtn.addEventListener("click", async function () {

                const email = emailInput.value.trim();
                const otp = otpInput.value.trim();

                if (!email || !otp) {
                    showMessage("Please enter your email and OTP.");
                    return;
                }

                try {
                    const result = await sendRequest(
                        "/verify-otp",
                        {
                            email: email,
                            otp: otp
                        }
                    );

                    emailSection.hidden = true;
                    otpSection.hidden = true;
                    passwordSection.hidden = false;

                    showMessage(result.message, true);

                } catch (error) {
                    showMessage(error.message);
                    console.error("Verify OTP error:", error);
                }
            });
        }


        // RESET PASSWORD

        if (resetPasswordBtn) {

            resetPasswordBtn.addEventListener("click", async function () {

                const newPassword =
                    document.getElementById("newPassword").value;

                const confirmPassword =
                    document.getElementById("confirmPassword").value;

                if (!newPassword || !confirmPassword) {
                    showMessage("Please fill in both password fields.");
                    return;
                }

                if (newPassword !== confirmPassword) {
                    showMessage("Passwords do not match.");
                    return;
                }

                try {
                    const result = await sendRequest(
                        "/reset-password",
                        {
                            new_password: newPassword,
                            confirm_password: confirmPassword
                        }
                    );

                    showMessage(result.message, true);

                    resetPasswordBtn.disabled = true;

                    setTimeout(function () {
                        window.location.href = "/login";
                    }, 2000);

                } catch (error) {
                    showMessage(error.message);
                    console.error("Reset password error:", error);
                }
            });
        }
    }

});
