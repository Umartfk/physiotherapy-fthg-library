(() => {
  const config = window.APP_CONFIG || {};

  const supabase = window.supabase.createClient(
    config.supabaseUrl,
    config.supabaseAnonKey
  );

  const $ = id => document.getElementById(id);

  const modal = $("authModal");
  const form = $("authForm");
  let mode = "signup";

  function showMessage(message, error = false) {
    $("message").textContent = message;
    $("message").style.color = error ? "#b42318" : "#16734b";
  }

  function openAuth(selectedMode) {
    mode = selectedMode;

    $("formTitle").textContent =
      mode === "signup" ? "Create your account" : "Log in";

    $("submitBtn").textContent =
      mode === "signup" ? "Register" : "Log in";

    $("fullName").parentElement.style.display =
      mode === "signup" ? "block" : "none";

    $("username").parentElement.style.display =
      mode === "signup" ? "block" : "none";

    $("fullName").required = mode === "signup";
    $("username").required = mode === "signup";

    showMessage("");
    modal.style.display = "flex";
  }

  function closeAuth() {
    modal.style.display = "none";
    form.reset();
    showMessage("");
  }

  $("registerBtn").addEventListener("click", () => openAuth("signup"));
  $("loginBtn").addEventListener("click", () => openAuth("login"));
  $("closeModal").addEventListener("click", closeAuth);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = $("submitBtn");
    button.disabled = true;
    showMessage("Please wait...");

    try {
      const email = $("email").value.trim();
      const password = $("password").value;

      let result;

      if (mode === "signup") {
        const fullName = $("fullName").value.trim();
        const username = $("username").value.trim().toLowerCase();

        if (!/^[a-z0-9_]{3,20}$/.test(username)) {
          showMessage(
            "Username must be 3–20 characters and contain only letters, numbers or underscores.",
            true
          );
          return;
        }

        result = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              username: username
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
          email,
          password
        });

        if (result.error) throw result.error;

        showMessage("Login successful.");
        closeAuth();
      }

      await updateHeader();

    } catch (error) {
      showMessage(error.message || "Something went wrong.", true);
    } finally {
      button.disabled = false;
    }
  });

  async function updateHeader() {
    const { data } = await supabase.auth.getSession();
    const loggedIn = !!data.session;

    $("loginBtn").style.display = loggedIn ? "none" : "inline-block";
    $("registerBtn").style.display = loggedIn ? "none" : "inline-block";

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
