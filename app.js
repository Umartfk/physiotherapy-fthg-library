
(() => {
  const config = window.APP_CONFIG || {};

  if (
    !window.supabase ||
    !config.supabaseUrl ||
    !config.supabaseAnonKey
  ) {
    alert("Supabase configuration is missing. Please check config.js.");
    return;
  }

  const supabase = window.supabase.createClient(
    config.supabaseUrl,
    config.supabaseAnonKey
  );

  const $ = id => document.getElementById(id);

  const modal = $("authModal");
  const form = $("authForm");
  const fullName = $("fullName");
  const username = $("username");
  const email = $("email");
  const password = $("password");
  const submitBtn = $("submitBtn");

  let mode = "signup";

  function showMessage(message, error = false) {
    $("message").textContent = message;
    $("message").style.color = error ? "#b42318" : "#16734b";
  }

  function showField(input, visible) {
    input.previousElementSibling.style.display = visible ? "block" : "none";
    input.style.display = visible ? "block" : "none";
    input.required = visible;
  }

  function openAuth(selectedMode) {
    mode = selectedMode;

    $("formTitle").textContent =
      mode === "signup" ? "Create your account" : "Log in";

    submitBtn.textContent =
      mode === "signup" ? "Register" : "Log in";

    showField(fullName, mode === "signup");
    showField(username, mode === "signup");

    email.required = true;
    password.required = true;

    showMessage("");
    modal.style.display = "flex";
  }

  function closeAuth() {
    modal.style.display = "none";
    form.reset();
    showMessage("");
  }

  $("registerBtn").addEventListener("click", () => {
    openAuth("signup");
  });

  $("loginBtn").addEventListener("click", () => {
    openAuth("login");
  });

  $("closeModal").addEventListener("click", closeAuth);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    submitBtn.disabled = true;
    showMessage("Please wait...");

    try {
      const userEmail = email.value.trim();
      const userPassword = password.value;

      let result;

      if (mode === "signup") {
        const name = fullName.value.trim();
        const userName = username.value.trim().toLowerCase();

        if (!/^[a-z0-9_]{3,20}$/.test(userName)) {
          showMessage(
            "Username must be 3–20 characters and contain only letters, numbers or underscores.",
            true
          );
          return;
        }

        result = await supabase.auth.signUp({
          email: userEmail,
          password: userPassword,
          options: {
            data: {
              full_name: name,
              username: userName
            }
          }
        });

        if (result.error) throw result.error;

        if (!result.data.session) {
          showMessage(
            "Registration successful. Please verify your email before logging in."
          );
        } else {
          showMessage("Account created successfully.");
          closeAuth();
        }

      } else {
        result = await supabase.auth.signInWithPassword({
          email: userEmail,
          password: userPassword
        });

        if (result.error) throw result.error;

        showMessage("Login successful.");
        closeAuth();
      }

    } catch (error) {
      showMessage(error.message || "Something went wrong.", true);

    } finally {
      submitBtn.disabled = false;
      await updateHeader();
    }
  });

  async function updateHeader() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.error(error);
      return;
    }

    const loggedIn = !!data.session;

    $("loginBtn").style.display =
      loggedIn ? "none" : "inline-block";

    $("registerBtn").style.display =
      loggedIn ? "none" : "inline-block";

    let logout = $("logoutBtn");

    if (!logout) {
      logout = document.createElement("button");
      logout.id = "logoutBtn";
      logout.className = "btn outline";
      logout.textContent = "Log out";

      $("registerBtn").parentElement.appendChild(logout);

      logout.addEventListener("click", async () => {
        const { error } = await supabase.auth.signOut();

        if (error) {
          alert(error.message);
          return;
        }

        await updateHeader();
      });
    }

    logout.style.display = loggedIn ? "inline-block" : "none";
  }

  supabase.auth.onAuthStateChange(() => {
    updateHeader();
  });

  updateHeader();
})();
