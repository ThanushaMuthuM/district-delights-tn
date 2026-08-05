function toggleForm() {
  const signInForm = document.getElementById("signInForm");
  const signUpForm = document.getElementById("signUpForm");
  const toggleText = document.getElementById("toggleText");
  const toggleButton = document.querySelector(".toggle-panel button");

  const signInVisible = signInForm.style.display !== "none";
  signInForm.style.display = signInVisible ? "none" : "block";
  signUpForm.style.display = signInVisible ? "block" : "none";
  toggleText.textContent = signInVisible ? "Already have an account?" : "Don't have an account?";
  toggleButton.textContent = signInVisible ? "Switch to Sign In" : "Switch to Sign Up";

  document.getElementById("loginMsg").textContent = "";
  document.getElementById("signupMsg").textContent = "";
}

// ✅ LOGIN handler
document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const email = this.email.value;
  const password = this.password.value;

  fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  })
    .then(res => res.json())
    .then(data => {
      const msgBox = document.getElementById("loginMsg");
      if (data.error) {
        msgBox.textContent = data.error;
        msgBox.style.color = "red";
      } else {
        msgBox.textContent = data.message;
        msgBox.style.color = "green";
      }
    })
    .catch(err => {
      const msgBox = document.getElementById("loginMsg");
      msgBox.textContent = "Login failed. Please try again.";
      msgBox.style.color = "red";
      console.error("Login error:", err);
    });
});

// ✅ SIGNUP handler (with fixed closing brace)
document.getElementById("signupForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = this.name.value;
  const email = this.email.value;
  const password = this.password.value;

  fetch("/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  })
    .then(res => res.json())
    .then(data => {
      const msgBox = document.getElementById("signupMsg");
      if (data.error) {
        msgBox.textContent = data.error;
        msgBox.style.color = "red";
      } else {
        msgBox.textContent = data.message;
        msgBox.style.color = "green";
        setTimeout(() => {
          toggleForm(); // Switch to login form
          const loginMsg = document.getElementById("loginMsg");
          loginMsg.textContent = "Signup successful! You can now log in.";
          loginMsg.style.color = "green";
        }, 1500);
      }
    })
    .catch(err => {
      const msgBox = document.getElementById("signupMsg");
      msgBox.textContent = err.message || "Signup failed. Please try again.";
      msgBox.style.color = "red";
      console.error("Signup error:", err);
    });
});
