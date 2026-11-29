(function () {
    const $ = id => document.getElementById(id);
    const form = $("profileForm");
    const pwForm = $("passwordForm");
    if (!form || !pwForm) return;

    let original = null;

    const f = {
        username: $("pf-username"), name: $("pf-name"), age: $("pf-age"),
        email: $("pf-email"), address: $("pf-address")
    };

    function setMsg(el, type, text) {
        if (!el) return;
        el.textContent = text || "";
        el.className = "acc-msg" + (type ? " " + type : "");
    }

    function clearInvalid(scope) {
        scope.querySelectorAll(".invalid").forEach(el => el.classList.remove("invalid"));
    }

    function flag(el) { el.classList.add("invalid"); el.focus(); }

    async function readJson(res) {
        try { return await res.json(); } catch { return {}; }
    }

    function showLoginNeeded() {
        try { sessionStorage.setItem("notemeReturnTo", window.location.href); } catch {}
        $("profileLoading").hidden = true;
        $("profileBody").hidden = true;
        $("profileLoginNeeded").hidden = false;
    }

    function fillProfile(user) {
        original = user;
        f.username.value = user.username ?? "";
        f.name.value = user.name ?? "";
        f.age.value = user.age ?? "";
        f.email.value = user.email ?? "";
        f.address.value = user.address ?? "";

        const display = (user.name || user.username || "").trim();
        $("profileDisplayName").textContent = display || "My Account";
        $("profileHandle").textContent = user.username ? "@" + user.username : "";
        $("profileAvatar").textContent = (display.charAt(0) || "?").toUpperCase();
    }

    async function loadProfile() {
        try {
            const res = await fetch("profile.php", { credentials: "same-origin" });
            if (res.status === 401 || res.status === 403) { showLoginNeeded(); return; }

            const data = await readJson(res);
            if (!res.ok || !data.ok || !data.user) {
                $("profileLoading").textContent = data.message || "We couldn't load your information. Please try again.";
                return;
            }

            fillProfile(data.user);
            $("profileLoading").hidden = true;
            $("profileBody").hidden = false;
        } catch {
            $("profileLoading").textContent = "Unable to reach the server. Make sure PHP/Apache is running.";
        }
    }

    // ---------- save profile ----------
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const msg = $("profileMsg");
        const btn = $("profileSave");
        clearInvalid(form);
        setMsg(msg, "", "");

        const name = f.name.value.trim();
        const age = Number(f.age.value);
        const email = f.email.value.trim();
        const address = f.address.value.trim();

        if (!name) { flag(f.name); return setMsg(msg, "error", "Please enter your name."); }
        if (!Number.isInteger(age) || age < 1 || age > 120) { flag(f.age); return setMsg(msg, "error", "Please enter a valid age (1–120)."); }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { flag(f.email); return setMsg(msg, "error", "Please enter a valid email address."); }
        if (!address) { flag(f.address); return setMsg(msg, "error", "Please enter your address."); }

        btn.disabled = true;
        btn.textContent = "Saving…";

        try {
            const res = await fetch("profile.php", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "update_profile", name, age, email, address })
            });
            const data = await readJson(res);

            if (res.status === 401) { showLoginNeeded(); return; }
            if (!res.ok || !data.ok) {
                setMsg(msg, "error", data.message || "Unable to save your changes. Please try again.");
                return;
            }

            fillProfile(data.user || { ...original, name, age, email, address });
            setMsg(msg, "success", data.message || "Your information has been updated.");
        } catch {
            setMsg(msg, "error", "Unable to reach the server. Make sure PHP/Apache is running.");
        } finally {
            btn.disabled = false;
            btn.textContent = "Save Changes";
        }
    });

    form.addEventListener("input", () => { clearInvalid(form); setMsg($("profileMsg"), "", ""); });

    // ---------- change password ----------
    pwForm.addEventListener("submit", async event => {
        event.preventDefault();
        const msg = $("passwordMsg");
        const btn = $("passwordSave");
        const cur = $("pw-current");
        const next = $("pw-new");
        const confirm = $("pw-confirm");
        clearInvalid(pwForm);
        setMsg(msg, "", "");

        if (!cur.value) { flag(cur); return setMsg(msg, "error", "Enter your current password."); }
        if (next.value.length <= 5) { flag(next); return setMsg(msg, "error", "New password must be more than 5 characters."); }
        if (next.value !== confirm.value) { flag(confirm); return setMsg(msg, "error", "The new passwords don't match."); }

        btn.disabled = true;
        btn.textContent = "Saving…";

        try {
            const res = await fetch("profile.php", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "change_password", currentPassword: cur.value, newPassword: next.value })
            });
            const data = await readJson(res);

            if (res.status === 401) { showLoginNeeded(); return; }
            if (!res.ok || !data.ok) {
                setMsg(msg, "error", data.message || "Unable to change your password. Please try again.");
                return;
            }

            pwForm.reset();
            setMsg(msg, "success", data.message || "Your password has been changed.");
        } catch {
            setMsg(msg, "error", "Unable to reach the server. Make sure PHP/Apache is running.");
        } finally {
            btn.disabled = false;
            btn.textContent = "Save Password";
        }
    });

    pwForm.addEventListener("input", () => { clearInvalid(pwForm); setMsg($("passwordMsg"), "", ""); });

    // "pending-orders.html#profile" scrolls straight to this section
    if (location.hash === "#profile") {
        const section = $("accountSection");
        if (section) setTimeout(() => section.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }

    loadProfile();
})();
