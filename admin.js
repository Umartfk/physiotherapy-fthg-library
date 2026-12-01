(() => {
  const config = window.APP_CONFIG || {};

  if (!window.supabase || !config.supabaseUrl || !config.supabaseAnonKey) {
    console.error("Supabase configuration is missing.");
    return;
  }

  const db = window.supabase.createClient(
    config.supabaseUrl,
    config.supabaseAnonKey
  );

  let dashboard = null;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function addStyles() {
    if (document.getElementById("adminStyles")) return;

    const style = element("style");
    style.id = "adminStyles";
    style.textContent = `
      #adminDashboard {
        margin: 30px 8%;
        padding: 25px;
        background: white;
        border: 1px solid #dce8e2;
        border-radius: 12px;
      }
      #adminDashboard h2 { color: #123e35; }
      .admin-user {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding: 14px 0;
        border-bottom: 1px solid #e5ece8;
      }
      .admin-user button {
        padding: 9px 13px;
        border: 0;
        border-radius: 5px;
        cursor: pointer;
        background: #123e35;
        color: white;
      }
      .admin-status { color: #65736e; font-size: 13px; }
      #adminMessage { margin-top: 12px; }
    `;
    document.head.appendChild(style);
  }

  function showMessage(message, error = false) {
    const target = document.getElementById("adminMessage");
    if (!target) return;
    target.textContent = message;
    target.style.color = error ? "#b42318" : "#16734b";
  }

  async function loadDashboard() {
    const { data: sessionData } = await db.auth.getSession();
    const session = sessionData.session;

    if (!session) {
      removeDashboard();
      return;
    }

    const { data: profile, error } = await db
      .from("profiles")
      .select("full_name, username, role")
      .eq("id", session.user.id)
      .single();

    if (error || !profile) {
      removeDashboard();
      return;
    }

    if (!["admin", "super_admin"].includes(profile.role)) {
      removeDashboard();
      return;
    }

    addStyles();
    createDashboard(profile);

    if (profile.role === "super_admin") {
      await loadUsers();
    } else {
      const info = document.getElementById("adminInfo");
      info.textContent = "You have administrator access.";
    }
  }

  function createDashboard(profile) {
    removeDashboard();

    dashboard = element("section");
    dashboard.id = "adminDashboard";

    const heading = element("h2", "Administrator Dashboard");
    const welcome = element(
      "p",
      `Welcome, ${profile.full_name || profile.username || "Administrator"}`
    );

    const role = element(
      "p",
      `Access level: ${profile.role.replace("_", " ").toUpperCase()}`
    );

    const info = element("p", "Loading dashboard...");
    info.id = "adminInfo";

    dashboard.append(heading, welcome, role, info);

    if (profile.role === "super_admin") {
      dashboard.append(
        element("h3", "User and Administrator Management"),
        element("p", "Appoint users as administrators or revoke their access.")
      );

      const message = element("p");
      message.id = "adminMessage";
      dashboard.appendChild(message);
    }

    const hero = document.querySelector(".hero");
    if (hero) {
      hero.insertAdjacentElement("afterend", dashboard);
    } else {
      document.body.prepend(dashboard);
    }
  }

  async function loadUsers() {
    const info = document.getElementById("adminInfo");
    if (!info) return;

    info.textContent = "Loading registered users...";

    const { data: users, error } = await db
      .from("profiles")
      .select("id, full_name, username, role, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      info.textContent = "Unable to load users: " + error.message;
      return;
    }

    info.textContent = `Registered accounts: ${users.length}`;

    const list = element("div");
    list.id = "adminUserList";

    users.forEach(user => {
      const row = element("div", undefined, "admin-user");

      const details = element("div");
      const name = element("strong", user.full_name || "Unnamed user");
      const username = element("p", "@" + (user.username || "no username"));
      const status = element(
        "p",
        "Role: " + user.role.replace("_", " "),
        "admin-status"
      );

      details.append(name, username, status);
      row.appendChild(details);

      if (user.role !== "super_admin") {
        const button = element(
          "button",
          user.role === "admin" ? "Revoke Admin" : "Make Admin"
        );

        button.addEventListener("click", async () => {
          const makeAdmin = user.role !== "admin";

          const confirmed = confirm(
            makeAdmin
              ? `Appoint ${user.full_name || user.username} as an administrator?`
              : `Revoke administrator access from ${user.full_name || user.username}?`
          );

          if (!confirmed) return;

          button.disabled = true;
          showMessage("Updating administrator access...");

          const { error } = await db.rpc("set_admin_status", {
            target_user_id: user.id,
            make_admin: makeAdmin
          });

          if (error) {
            showMessage(error.message, true);
            button.disabled = false;
            return;
          }

          showMessage("Administrator access updated successfully.");
          await loadUsers();
        });

        row.appendChild(button);
      } else {
        row.appendChild(element("span", "Protected account", "admin-status"));
      }

      list.appendChild(row);
    });

    const oldList = document.getElementById("adminUserList");
    if (oldList) oldList.remove();

    dashboard.appendChild(list);
  }

  function removeDashboard() {
    const existing = document.getElementById("adminDashboard");
    if (existing) existing.remove();
    dashboard = null;
  }

  db.auth.onAuthStateChange(() => {
    setTimeout(loadDashboard, 0);
  });

  loadDashboard();
})();
