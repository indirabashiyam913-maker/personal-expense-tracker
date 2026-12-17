
console.log("JavaScript file connected successfully!");

document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const email = document.getElementById("loginEmail").value.trim();
            const password = document.getElementById("loginPassword").value;
            const message = document.getElementById("loginMessage");

            if (email === "" || password === "") {
                message.textContent = "Please fill all fields.";
                message.style.color = "red";
                return;
            }

            if (password.length < 6) {
                message.textContent = "Password must contain at least 6 characters.";
                message.style.color = "red";
                return;
            }

            message.textContent = "Login form is working! Backend connection is next.";
            message.style.color = "green";

            console.log("Login form submitted successfully!");

        });

    } else {
        console.error("Login form not found!");
    }

});
