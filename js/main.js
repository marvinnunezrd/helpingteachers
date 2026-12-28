(function () {
  const TEACHER_NAME_KEY = "helpingTeachersTeacherName";
  const LOCAL_DATA_PREFIX = "helpingTeachers";
  // Teacher whose lists are saved in this browser. Starts with the prefix above
  // so it is removed together with them.
  const LOCAL_OWNER_KEY = "helpingTeachers.owner";
  const FIREBASE_SDK_URL = "https://www.gstatic.com/firebasejs/13.5.1/";
  const MIN_PASSWORD_LENGTH = 8;
  // Firebase only lets a teacher delete the account shortly after signing in.
  const RECENT_SIGN_IN_MS = 4 * 60 * 1000;

  const yearEls = document.querySelectorAll("[data-year], #year");
  yearEls.forEach((yearEl) => {
    yearEl.textContent = new Date().getFullYear();
  });

  const text = getAuthText();
  const mainScript = document.currentScript || Array.from(document.scripts).find((script) => {
    return script.src && script.src.includes("/js/main.js");
  });

  const jsBaseUrl = mainScript
    ? new URL(".", mainScript.src).href
    : new URL("./js/", window.location.href).href;

  // Remove the session left by the previous login service (Supabase).
  Object.keys(localStorage)
    .filter((key) => key.startsWith("helping-teachers-auth-session"))
    .forEach((key) => localStorage.removeItem(key));

  const sharedAuthState = {
    client: null,
    session: null,
    configured: false,
    loading: true,
    ready: false
  };
  const authSubscribers = [];

  window.HelpingTeachersAuth = {
    onReady(callback) {
      if (typeof callback !== "function") return () => {};
      authSubscribers.push(callback);
      if (sharedAuthState.ready) callback(getAuthContext());
      return () => {
        const index = authSubscribers.indexOf(callback);
        if (index >= 0) authSubscribers.splice(index, 1);
      };
    },
    getClient() { return sharedAuthState.client; },
    getSession() { return sharedAuthState.session; },
    isSignedIn() { return Boolean(sharedAuthState.session); },
    getDisplayName() { return getTeacherDisplayName(sharedAuthState.session); },
    saveTeacherProfile(profile) { return saveTeacherProfile(sharedAuthState, profile); },
    getToolSetting(toolKey, settingKey) { return getToolSetting(sharedAuthState, toolKey, settingKey); },
    saveToolSetting(toolKey, settingKey, data) { return saveToolSetting(sharedAuthState, toolKey, settingKey, data); }
  };

  loadScript(`${jsBaseUrl}auth-config.js`)
    .catch(() => null)
    .then(() => initAuthShell(window.HELPING_TEACHERS_AUTH || {}));

  // ─── Text strings ──────────────────────────────────────────────────────────

  function getAuthText() {
    const isSpanish = document.documentElement.lang &&
      document.documentElement.lang.toLowerCase().startsWith("es");

    return isSpanish
      ? {
          triggerSignIn: "Iniciar sesión",
          signedIn: "Sesión iniciada",
          signOut: "Cerrar sesión",
          modalTitle: "Iniciar sesión",
          modalIntro: "Puedes usar las herramientas sin cuenta. Inicia sesión solo si quieres guardar preferencias, listas o configuraciones.",
          connectedTitle: "Login opcional activo",
          connectedMessage: "Las herramientas siguen disponibles sin cuenta. Con la sesión iniciada, tus listas y configuraciones se guardan en tu cuenta. Al cerrar sesión se borran de este navegador.",
          pendingTitle: "Login no disponible",
          pendingMessage: "Las herramientas siguen disponibles sin cuenta. Intenta iniciar sesión más tarde.",
          google: "Continuar con Google",
          orDivider: "o",
          tabSignIn: "Iniciar sesión",
          tabSignUp: "Crear cuenta",
          emailLabel: "Correo electrónico",
          emailPlaceholder: "tu@email.com",
          passwordLabel: "Contraseña",
          passwordPlaceholder: "Contraseña",
          passwordNewPlaceholder: "Contraseña (mín. 8 caracteres)",
          signInButton: "Iniciar sesión",
          signUpButton: "Crear cuenta",
          forgotPassword: "¿Olvidaste tu contraseña?",
          forgotTitle: "Recuperar acceso",
          forgotHelp: "Ingresa tu correo y te enviamos un enlace para crear una contraseña nueva.",
          sendLinkButton: "Enviar enlace",
          backToSignIn: "Volver a iniciar sesión",
          checkEmail: "Si hay una cuenta con ese correo, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.",
          checkEmailConfirm: "Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego inicia sesión. Revisa también la carpeta de spam.",
          emailNotVerified: "Falta confirmar tu correo. Te enviamos el enlace otra vez; ábrelo y luego inicia sesión.",
          emailNotVerifiedWait: "Falta confirmar tu correo. Abre el enlace que ya te enviamos y luego inicia sesión.",
          deleteAccount: "Eliminar mi cuenta y mis datos",
          deleteConfirm: "Sí, eliminar todo para siempre",
          deleteWarning: "Se borrarán tu cuenta y todo lo que guardaste. No se puede deshacer.",
          deleteNeedsSignIn: "Por seguridad, cierra sesión, vuelve a entrar y elimina la cuenta enseguida.",
          deleting: "Eliminando...",
          errors: {
            invalidCredentials: "El correo o la contraseña no son correctos.",
            emailInUse: "Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.",
            invalidEmail: "Ese correo no es válido.",
            weakPassword: "Usa una contraseña más larga y difícil de adivinar.",
            tooManyRequests: "Demasiados intentos. Espera unos minutos e intenta de nuevo.",
            popupBlocked: "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e intenta de nuevo.",
            network: "No hay conexión con el servicio de login. Revisa tu internet e intenta de nuevo.",
            userDisabled: "Esta cuenta está desactivada."
          },
          signingIn: "Iniciando sesión...",
          signingUp: "Creando cuenta...",
          sending: "Enviando...",
          error: "No se pudo completar la acción. Intenta de nuevo.",
          authLoading: "El login todavía está cargando. Intenta de nuevo en unos segundos.",
          requestTimeout: "El servicio de login no respondió. Revisa tu internet e intenta de nuevo.",
          close: "Cerrar",
          displayNameTitle: "Nombre para mostrar",
          displayNameHelp: "Elige cómo quieres que aparezcas en la barra superior.",
          titleLabel: "Título",
          titlePlaceholder: "Título",
          nameLabel: "Nombre o apellido",
          namePlaceholder: "Ej. Núñez",
          saveName: "Guardar nombre",
          nameSaved: "Nombre guardado.",
          nameSavedLocal: "Nombre guardado en este navegador.",
          displayNameOptions: ["Mr.", "Ms.", "Mrs.", "Mx.", "Dr.", "Coach"],
          teacherFallback: "Teacher"
        }
      : {
          triggerSignIn: "Sign in",
          signedIn: "Signed in",
          signOut: "Sign out",
          modalTitle: "Sign in",
          modalIntro: "You can use the tools without an account. Sign in only if you want to save preferences, lists, schedules, or tool settings.",
          connectedTitle: "Optional login is active",
          connectedMessage: "Tools remain available without an account. While you are signed in, your lists and settings are saved to your account. Signing out removes them from this browser.",
          pendingTitle: "Login not available",
          pendingMessage: "Tools remain available without an account. Please try signing in later.",
          google: "Continue with Google",
          orDivider: "or",
          tabSignIn: "Sign in",
          tabSignUp: "Create account",
          emailLabel: "Email",
          emailPlaceholder: "you@email.com",
          passwordLabel: "Password",
          passwordPlaceholder: "Password",
          passwordNewPlaceholder: "Password (min. 8 characters)",
          signInButton: "Sign in",
          signUpButton: "Create account",
          forgotPassword: "Forgot password?",
          forgotTitle: "Reset password",
          forgotHelp: "Enter your email and we'll send you a link to create a new password.",
          sendLinkButton: "Send link",
          backToSignIn: "Back to sign in",
          checkEmail: "If there is an account with that email, we sent a link to create a new password. Check your spam folder too.",
          checkEmailConfirm: "We sent you an email to confirm your account. Open it, then sign in. Check your spam folder too.",
          emailNotVerified: "Your email is not confirmed yet. We sent the link again; open it, then sign in.",
          emailNotVerifiedWait: "Your email is not confirmed yet. Open the link we already sent you, then sign in.",
          deleteAccount: "Delete my account and data",
          deleteConfirm: "Yes, delete everything forever",
          deleteWarning: "This deletes your account and everything you saved. It cannot be undone.",
          deleteNeedsSignIn: "For security, sign out, sign in again, and delete the account right away.",
          deleting: "Deleting...",
          errors: {
            invalidCredentials: "The email or password is not correct.",
            emailInUse: "There is already an account with that email. Sign in or reset your password.",
            invalidEmail: "That email is not valid.",
            weakPassword: "Use a longer password that is harder to guess.",
            tooManyRequests: "Too many attempts. Wait a few minutes and try again.",
            popupBlocked: "The browser blocked the Google window. Allow pop-ups and try again.",
            network: "We could not reach the login service. Check your internet and try again.",
            userDisabled: "This account is disabled."
          },
          signingIn: "Signing in...",
          signingUp: "Creating account...",
          sending: "Sending...",
          error: "Something went wrong. Please try again.",
          authLoading: "Login is still loading. Try again in a few seconds.",
          requestTimeout: "The login service did not respond. Check your internet and try again.",
          close: "Close",
          displayNameTitle: "Display name",
          displayNameHelp: "Choose how you want to appear in the top bar.",
          titleLabel: "Title",
          titlePlaceholder: "Title",
          nameLabel: "Name or last name",
          namePlaceholder: "Ex. Smith",
          saveName: "Save name",
          nameSaved: "Name saved.",
          nameSavedLocal: "Name saved in this browser.",
          displayNameOptions: ["Mr.", "Ms.", "Mrs.", "Mx.", "Dr.", "Coach"],
          teacherFallback: "Teacher"
        };
  }

  // ─── Script loader ─────────────────────────────────────────────────────────

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (Array.from(document.scripts).some((s) => s.src === src)) { resolve(); return; }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // ─── Init ──────────────────────────────────────────────────────────────────

  function initAuthShell(config) {
    const navbar = document.querySelector(".navbar");
    if (!navbar || document.querySelector(".auth-trigger")) return;

    const navActions = getOrCreateNavActions(navbar);
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "auth-trigger";
    trigger.textContent = text.triggerSignIn;
    trigger.setAttribute("aria-haspopup", "dialog");

    Object.assign(sharedAuthState, {
      client: null,
      session: null,
      configured: isAuthConfigured(config),
      loading: isAuthConfigured(config),
      ready: false
    });
    const authState = sharedAuthState;

    const modal = createAuthModal(config, authState.configured);
    document.body.appendChild(modal);
    navActions.appendChild(trigger);

    trigger.addEventListener("click", () => openModal(modal));
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-auth-close]")) closeModal(modal);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(modal); });

    wireAuthActions(modal, config, authState, trigger);

    if (!authState.configured) {
      authState.loading = false;
      updateAuthButton(trigger, null);
      notifyAuthSubscribers();
      return;
    }

    loadFirebaseClient(config)
      .then((client) => {
        authState.client = client;
        client.auth.languageCode = isSpanishPage() ? "es" : "en";

        client.authApi.onAuthStateChanged(client.auth, async (user) => {
          // Some browsers block localStorage while a script from another domain is
          // calling (here, Firebase), and nothing would be cleared. Step out first.
          await null;

          const previousUserId = authState.session
            ? authState.session.user.id
            : localStorage.getItem(LOCAL_OWNER_KEY);
          const session = createSession(user);

          // Signing out (here or in another tab) must not leave a teacher's
          // lists on a shared computer, so clear them and start clean. The saved
          // owner covers sessions that ended while this page was not running.
          if (previousUserId && (!session || session.user.id !== previousUserId)) {
            clearLocalTeacherData();
            window.location.reload();
            return;
          }

          if (session) localStorage.setItem(LOCAL_OWNER_KEY, session.user.id);
          authState.session = session;
          authState.loading = false;
          await loadTeacherProfile(authState);
          if (authState.session !== session) return;

          updateAuthButton(trigger, session);
          updateSignedInView(modal, session, trigger);
          notifyAuthSubscribers();
        });
      })
      .catch(() => {
        authState.loading = false;
        authState.configured = false;
        setConnectionNotice(modal, false);
        showAuthMessage(modal, text.error, "error");
        updateAuthButton(trigger, null);
        notifyAuthSubscribers();
      });
  }

  async function loadFirebaseClient(config) {
    const [appApi, authApi, dbApi] = await Promise.all([
      import(`${FIREBASE_SDK_URL}firebase-app.js`),
      import(`${FIREBASE_SDK_URL}firebase-auth.js`),
      import(`${FIREBASE_SDK_URL}firebase-firestore-lite.js`)
    ]);
    const app = appApi.initializeApp(config.firebase);
    return {
      auth: authApi.getAuth(app),
      db: dbApi.getFirestore(app),
      authApi,
      dbApi
    };
  }

  // Accounts with an unconfirmed email are treated as signed out.
  function createSession(user) {
    if (!user || !user.emailVerified) return null;
    return {
      user: {
        id: user.uid,
        email: user.email || "",
        user_metadata: { full_name: user.displayName || "" }
      }
    };
  }

  function clearLocalTeacherData() {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(LOCAL_DATA_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  }

  function isSpanishPage() {
    return (document.documentElement.lang || "").toLowerCase().startsWith("es");
  }

  function getOrCreateNavActions(navbar) {
    let navActions = navbar.querySelector(".nav-actions");
    if (navActions) return navActions;

    navActions = document.createElement("div");
    navActions.className = "nav-actions";
    Array.from(navbar.children)
      .filter((c) => c.classList && c.classList.contains("language-switch"))
      .forEach((c) => navActions.appendChild(c));
    navbar.appendChild(navActions);
    return navActions;
  }

  // ─── Modal HTML ────────────────────────────────────────────────────────────

  function createAuthModal(config, configured) {
    const providerConfig = getProviderConfig(config);
    const modal = document.createElement("div");
    modal.className = "auth-modal";
    modal.hidden = true;

    const googleBtn = providerConfig.google ? renderGoogleButton(configured) : "";
    const divider = googleBtn
      ? `<div class="auth-divider"><span>${text.orDivider}</span></div>`
      : "";

    modal.innerHTML = `
      <div class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="authModalTitle">
        <button type="button" class="auth-close" data-auth-close aria-label="${text.close}">×</button>
        <h2 id="authModalTitle">${text.modalTitle}</h2>
        <p class="auth-intro">${text.modalIntro}</p>

        <div class="auth-pending" data-auth-status>
          <strong data-auth-status-title></strong>
          <span data-auth-status-message></span>
        </div>

        <div class="auth-user" data-auth-user hidden></div>

        <form class="auth-display-form" data-auth-display-form hidden>
          <strong>${text.displayNameTitle}</strong>
          <span>${text.displayNameHelp}</span>
          <div class="auth-display-row">
            <label>
              ${text.titleLabel}
              <select data-auth-display-title>
                <option value="">${text.titlePlaceholder}</option>
                ${text.displayNameOptions.map((o) => `<option value="${o}">${o}</option>`).join("")}
              </select>
            </label>
            <label>
              ${text.nameLabel}
              <input type="text" data-auth-display-name placeholder="${text.namePlaceholder}" autocomplete="name">
            </label>
          </div>
          <button type="submit" class="btn btn-primary">${text.saveName}</button>
        </form>

        <div data-auth-forms>
          <div class="auth-actions-stack">
            ${googleBtn}
          </div>

          ${divider}

          <div class="auth-tabs" role="tablist">
            <button type="button" class="auth-tab-btn active" data-auth-tab="signin" role="tab" aria-selected="true">${text.tabSignIn}</button>
            <button type="button" class="auth-tab-btn" data-auth-tab="signup" role="tab" aria-selected="false">${text.tabSignUp}</button>
          </div>

          <form class="auth-form-section" data-auth-signin-form>
            <div class="auth-input-group">
              <label for="authSigninEmail">${text.emailLabel}</label>
              <input id="authSigninEmail" type="email" placeholder="${text.emailPlaceholder}" autocomplete="email" ${configured ? "" : "disabled"} required>
            </div>
            <div class="auth-input-group">
              <label for="authSigninPassword">${text.passwordLabel}</label>
              <input id="authSigninPassword" type="password" placeholder="${text.passwordPlaceholder}" autocomplete="current-password" ${configured ? "" : "disabled"} required>
            </div>
            <button type="submit" class="btn btn-primary" ${configured ? "" : "disabled"}>${text.signInButton}</button>
            <div class="auth-link-row">
              <button type="button" class="auth-text-link" data-show-forgot>${text.forgotPassword}</button>
            </div>
          </form>

          <form class="auth-form-section" data-auth-signup-form hidden>
            <div class="auth-input-group">
              <label for="authSignupEmail">${text.emailLabel}</label>
              <input id="authSignupEmail" type="email" placeholder="${text.emailPlaceholder}" autocomplete="email" ${configured ? "" : "disabled"} required>
            </div>
            <div class="auth-input-group">
              <label for="authSignupPassword">${text.passwordLabel}</label>
              <input id="authSignupPassword" type="password" placeholder="${text.passwordNewPlaceholder}" autocomplete="new-password" minlength="${MIN_PASSWORD_LENGTH}" ${configured ? "" : "disabled"} required>
            </div>
            <button type="submit" class="btn btn-primary" ${configured ? "" : "disabled"}>${text.signUpButton}</button>
          </form>

          <form class="auth-form-section" data-auth-forgot-form hidden>
            <p class="auth-forgot-help">${text.forgotHelp}</p>
            <div class="auth-input-group">
              <label for="authForgotEmail">${text.emailLabel}</label>
              <input id="authForgotEmail" type="email" placeholder="${text.emailPlaceholder}" autocomplete="email" ${configured ? "" : "disabled"} required>
            </div>
            <button type="submit" class="btn btn-primary" ${configured ? "" : "disabled"}>${text.sendLinkButton}</button>
            <div class="auth-link-row">
              <button type="button" class="auth-text-link" data-show-signin>${text.backToSignIn}</button>
            </div>
          </form>
        </div>

        <p class="auth-message" data-auth-message aria-live="polite"></p>

        <button type="button" class="btn btn-secondary auth-signout" data-auth-signout hidden>${text.signOut}</button>

        <div class="auth-delete" data-auth-delete-box hidden>
          <button type="button" class="auth-text-link auth-delete-link" data-auth-delete>${text.deleteAccount}</button>
          <div data-auth-delete-confirm hidden>
            <p>${text.deleteWarning}</p>
            <button type="button" class="btn auth-delete-btn" data-auth-delete-yes>${text.deleteConfirm}</button>
          </div>
        </div>
      </div>
    `;

    setConnectionNotice(modal, configured);
    return modal;
  }

  function renderGoogleButton(configured) {
    return `
      <button type="button" class="btn btn-light btn-provider" data-auth-google ${configured ? "" : "disabled"}>
        ${googleIcon()}<span>${text.google}</span>
      </button>
    `;
  }

  function googleIcon() {
    return `<svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>`;
  }

  // ─── Wire actions ──────────────────────────────────────────────────────────

  function wireAuthActions(modal, config, authState, trigger) {
    // Tabs
    modal.querySelectorAll("[data-auth-tab]").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        const tab = tabBtn.dataset.authTab;
        switchTab(modal, tab);
        showAuthMessage(modal, "");
      });
    });

    // Show forgot / back to sign in
    modal.querySelector("[data-show-forgot]").addEventListener("click", () => {
      showForgotForm(modal);
      showAuthMessage(modal, "");
    });
    modal.querySelector("[data-show-signin]").addEventListener("click", () => {
      showTabForms(modal);
      switchTab(modal, "signin");
      showAuthMessage(modal, "");
    });

    // Google
    const googleButton = modal.querySelector("[data-auth-google]");
    if (googleButton) {
      googleButton.addEventListener("click", async () => {
        if (!authState.client) {
          showAuthMessage(modal, authState.loading ? text.authLoading : text.error, "error");
          return;
        }
        const { auth, authApi } = authState.client;
        const provider = new authApi.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        showAuthMessage(modal, "");
        try {
          await authApi.signInWithPopup(auth, provider);
          closeModal(modal);
        } catch (err) {
          if (!isCancelledPopup(err)) showAuthMessage(modal, getAuthErrorMessage(err), "error");
        }
      });
    }

    // Sign in form
    modal.querySelector("[data-auth-signin-form]").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!authState.client) {
        showAuthMessage(modal, authState.loading ? text.authLoading : text.error, "error");
        return;
      }
      const email = modal.querySelector("#authSigninEmail").value.trim();
      const password = modal.querySelector("#authSigninPassword").value;
      const btn = modal.querySelector("[data-auth-signin-form] button[type=submit]");

      setButtonLoading(btn, text.signingIn);
      showAuthMessage(modal, "");
      try {
        const { auth, authApi } = authState.client;
        const { user } = await withTimeout(
          authApi.signInWithEmailAndPassword(auth, email, password),
          15000
        );
        if (user.emailVerified) {
          closeModal(modal);
        } else {
          const sent = await sendVerificationEmail(authState.client, user);
          await authApi.signOut(auth);
          showAuthMessage(modal, sent ? text.emailNotVerified : text.emailNotVerifiedWait, "error");
        }
      } catch (err) {
        showAuthMessage(modal, getAuthErrorMessage(err), "error");
      } finally {
        resetButton(btn, text.signInButton);
      }
    });

    // Sign up form
    modal.querySelector("[data-auth-signup-form]").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!authState.client) {
        showAuthMessage(modal, authState.loading ? text.authLoading : text.error, "error");
        return;
      }
      const email = modal.querySelector("#authSignupEmail").value.trim();
      const password = modal.querySelector("#authSignupPassword").value;
      const btn = modal.querySelector("[data-auth-signup-form] button[type=submit]");

      setButtonLoading(btn, text.signingUp);
      showAuthMessage(modal, "");
      try {
        const { auth, authApi } = authState.client;
        const { user } = await withTimeout(
          authApi.createUserWithEmailAndPassword(auth, email, password),
          15000
        );
        const sent = await sendVerificationEmail(authState.client, user);
        await authApi.signOut(auth);
        modal.querySelector("#authSignupPassword").value = "";
        // If the email could not be sent, signing in sends it again.
        showAuthMessage(modal, sent ? text.checkEmailConfirm : text.error, sent ? "success" : "error");
      } catch (err) {
        showAuthMessage(modal, getAuthErrorMessage(err), "error");
      } finally {
        resetButton(btn, text.signUpButton);
      }
    });

    // Forgot password form
    modal.querySelector("[data-auth-forgot-form]").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!authState.client) {
        showAuthMessage(modal, authState.loading ? text.authLoading : text.error, "error");
        return;
      }
      const email = modal.querySelector("#authForgotEmail").value.trim();
      const btn = modal.querySelector("[data-auth-forgot-form] button[type=submit]");

      setButtonLoading(btn, text.sending);
      showAuthMessage(modal, "");
      try {
        const { auth, authApi } = authState.client;
        await withTimeout(
          authApi.sendPasswordResetEmail(auth, email, { url: getPageUrl() }),
          15000
        );
        showAuthMessage(modal, text.checkEmail, "success");
        modal.querySelector("#authForgotEmail").value = "";
      } catch (err) {
        showAuthMessage(modal, getAuthErrorMessage(err), "error");
      } finally {
        resetButton(btn, text.sendLinkButton);
      }
    });

    // Display name form
    modal.querySelector("[data-auth-display-form]").addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = modal.querySelector("[data-auth-display-title]").value.trim();
      const name = modal.querySelector("[data-auth-display-name]").value.trim();
      const profile = { title, name };

      saveTeacherDisplayName(profile);
      updateAuthButton(trigger, authState.session);
      updateSignedInView(modal, authState.session, trigger);

      let saveResult = { error: null };
      try {
        saveResult = await saveTeacherProfile(authState, profile);
      } catch (err) {
        saveResult = { error: err };
      }
      showAuthMessage(modal, saveResult.error ? text.nameSavedLocal : text.nameSaved, "success");
      notifyAuthSubscribers();
    });

    // Sign out
    modal.querySelector("[data-auth-signout]").addEventListener("click", async () => {
      if (!authState.client) return;
      // onAuthStateChanged clears this browser's saved data and reloads the page.
      await authState.client.authApi.signOut(authState.client.auth);
    });

    // Delete account
    const deleteConfirm = modal.querySelector("[data-auth-delete-confirm]");
    modal.querySelector("[data-auth-delete]").addEventListener("click", () => {
      deleteConfirm.hidden = !deleteConfirm.hidden;
      showAuthMessage(modal, "");
    });
    modal.querySelector("[data-auth-delete-yes]").addEventListener("click", async (e) => {
      if (!authState.client || !authState.session) return;
      const user = authState.client.auth.currentUser;
      if (Date.now() - Date.parse(user.metadata.lastSignInTime) > RECENT_SIGN_IN_MS) {
        showAuthMessage(modal, text.deleteNeedsSignIn, "error");
        return;
      }

      const btn = e.currentTarget;
      setButtonLoading(btn, text.deleting);
      try {
        await deleteTeacherData(authState);
        await user.delete();
      } catch (err) {
        showAuthMessage(modal, getAuthErrorMessage(err), "error");
        resetButton(btn, text.deleteConfirm);
      }
    });
  }

  async function sendVerificationEmail({ authApi }, user) {
    try {
      await authApi.sendEmailVerification(user, { url: getPageUrl() });
      return true;
    } catch (_) {
      return false;
    }
  }

  function isCancelledPopup(error) {
    return ["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(error && error.code);
  }

  // ─── Tab helpers ───────────────────────────────────────────────────────────

  function switchTab(modal, tab) {
    modal.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      const active = btn.dataset.authTab === tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    const signinForm = modal.querySelector("[data-auth-signin-form]");
    const signupForm = modal.querySelector("[data-auth-signup-form]");
    signinForm.hidden = tab !== "signin";
    signupForm.hidden = tab !== "signup";
  }

  function showForgotForm(modal) {
    modal.querySelector(".auth-tabs").hidden = true;
    modal.querySelector("[data-auth-signin-form]").hidden = true;
    modal.querySelector("[data-auth-signup-form]").hidden = true;
    modal.querySelector("[data-auth-forgot-form]").hidden = false;
  }

  function showTabForms(modal) {
    modal.querySelector(".auth-tabs").hidden = false;
    modal.querySelector("[data-auth-forgot-form]").hidden = true;
  }

  // ─── Button state helpers ──────────────────────────────────────────────────

  function setButtonLoading(btn, loadingText) {
    btn._originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = loadingText;
  }

  function resetButton(btn, fallbackText) {
    btn.disabled = false;
    btn.textContent = btn._originalText || fallbackText;
  }

  // ─── Auth helpers ──────────────────────────────────────────────────────────

  function isAuthConfigured(config) {
    return Boolean(
      config &&
      config.enabled &&
      config.firebase &&
      config.firebase.apiKey &&
      config.firebase.projectId
    );
  }

  function getProviderConfig(config) {
    const providers = config && config.providers ? config.providers : {};
    return { google: providers.google === true };
  }

  function getPageUrl() {
    return window.location.origin + window.location.pathname;
  }

  function getAuthContext() {
    return {
      client: sharedAuthState.client,
      session: sharedAuthState.session,
      configured: sharedAuthState.configured,
      loading: sharedAuthState.loading,
      signedIn: Boolean(sharedAuthState.session)
    };
  }

  function notifyAuthSubscribers() {
    sharedAuthState.ready = true;
    const context = getAuthContext();
    authSubscribers.forEach((cb) => cb(context));
    document.dispatchEvent(new CustomEvent("helpingteachers:auth", { detail: context }));
  }

  // ─── Teacher profile ───────────────────────────────────────────────────────

  // Firestore layout: users/{uid} is the profile and
  // users/{uid}/settings/{toolKey}__{settingKey} holds each saved setting.

  function getProfileRef(authState) {
    const { db, dbApi } = authState.client;
    return dbApi.doc(db, "users", authState.session.user.id);
  }

  function getSettingRef(authState, toolKey, settingKey) {
    const { db, dbApi } = authState.client;
    return dbApi.doc(db, "users", authState.session.user.id, "settings", `${toolKey}__${settingKey}`);
  }

  async function loadTeacherProfile(authState) {
    if (!authState.client || !authState.session) return;
    try {
      const snapshot = await authState.client.dbApi.getDoc(getProfileRef(authState));
      const profile = snapshot.data();
      if (profile && profile.name) {
        saveTeacherDisplayName({ title: profile.title || "", name: profile.name });
      }
    } catch (_) {
      // The profile is only a display name; the tools work without it.
    }
  }

  async function saveTeacherProfile(authState, profile) {
    if (!authState.client || !authState.session) return { error: new Error("Not signed in") };
    try {
      const { dbApi } = authState.client;
      await dbApi.setDoc(getProfileRef(authState), {
        title: profile.title || "",
        name: profile.name || "",
        language: isSpanishPage() ? "es" : "en",
        updatedAt: dbApi.serverTimestamp()
      });
      return { error: null };
    } catch (err) {
      return { error: err };
    }
  }

  async function getToolSetting(authState, toolKey, settingKey) {
    if (!authState.client || !authState.session) return { data: null, error: new Error("Not signed in") };
    try {
      const snapshot = await authState.client.dbApi.getDoc(getSettingRef(authState, toolKey, settingKey));
      return { data: snapshot.exists() ? JSON.parse(snapshot.data().payload) : null, error: null };
    } catch (err) {
      return { data: null, error: err };
    }
  }

  async function saveToolSetting(authState, toolKey, settingKey, data) {
    if (!authState.client || !authState.session) return { error: new Error("Not signed in") };
    try {
      const { dbApi } = authState.client;
      await dbApi.setDoc(getSettingRef(authState, toolKey, settingKey), {
        payload: JSON.stringify(data),
        updatedAt: dbApi.serverTimestamp()
      });
      return { error: null };
    } catch (err) {
      return { error: err };
    }
  }

  async function deleteTeacherData(authState) {
    const { db, dbApi } = authState.client;
    const settings = await dbApi.getDocs(
      dbApi.collection(db, "users", authState.session.user.id, "settings")
    );
    await Promise.all(settings.docs.map((item) => dbApi.deleteDoc(item.ref)));
    await dbApi.deleteDoc(getProfileRef(authState));
  }

  // ─── UI update helpers ─────────────────────────────────────────────────────

  function updateAuthButton(trigger, session) {
    if (!session) {
      trigger.textContent = text.triggerSignIn;
      trigger.classList.remove("auth-trigger-signed-in");
      return;
    }
    trigger.textContent = getTeacherDisplayName(session);
    trigger.classList.add("auth-trigger-signed-in");
  }

  function updateSignedInView(modal, session, trigger) {
    const userBox = modal.querySelector("[data-auth-user]");
    const signOutBtn = modal.querySelector("[data-auth-signout]");
    const displayForm = modal.querySelector("[data-auth-display-form]");
    const authForms = modal.querySelector("[data-auth-forms]");
    const intro = modal.querySelector(".auth-intro");
    const deleteBox = modal.querySelector("[data-auth-delete-box]");
    deleteBox.hidden = !session;

    if (!session) {
      userBox.hidden = true;
      userBox.textContent = "";
      signOutBtn.hidden = true;
      displayForm.hidden = true;
      if (authForms) authForms.hidden = false;
      if (intro) intro.hidden = false;
      return;
    }

    hydrateTeacherDisplayForm(modal, session);
    const email = session && session.user ? session.user.email || "" : "";
    userBox.hidden = false;
    userBox.innerHTML = `<span>${text.signedIn}: <strong data-auth-user-name></strong></span>`;
    userBox.querySelector("[data-auth-user-name]").textContent = getTeacherDisplayName(session);
    if (email) {
      const emailEl = document.createElement("span");
      emailEl.className = "auth-user-email";
      emailEl.textContent = email;
      userBox.appendChild(emailEl);
    }
    signOutBtn.hidden = false;
    displayForm.hidden = false;
    if (authForms) authForms.hidden = true;
    if (intro) intro.hidden = true;
    updateAuthButton(trigger, session);
  }

  function getTeacherDisplayName(session) {
    const saved = readTeacherDisplayName();
    if (saved && saved.name) return [saved.title, saved.name].filter(Boolean).join(" ");

    const metadata = session && session.user ? session.user.user_metadata || {} : {};
    const fullName = metadata.full_name || metadata.name;
    if (fullName) return fullName;

    const email = session && session.user ? session.user.email || "" : "";
    const guessedName = guessReadableName(email.split("@")[0]);
    return guessedName || email || text.teacherFallback;
  }

  function guessReadableName(value) {
    if (!value) return "";
    const cleaned = value.replace(/[._-]+/g, " ").replace(/\d+/g, " ").trim();
    if (!cleaned) return "";
    return cleaned.split(/\s+/).slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }

  function hydrateTeacherDisplayForm(modal, session) {
    const saved = readTeacherDisplayName();
    const titleSelect = modal.querySelector("[data-auth-display-title]");
    const nameInput = modal.querySelector("[data-auth-display-name]");
    titleSelect.value = saved.title || "";
    nameInput.value = saved.name || "";
    if (!saved.name && session && session.user && session.user.email) {
      nameInput.placeholder = guessReadableName(session.user.email.split("@")[0]) || text.namePlaceholder;
    }
  }

  function readTeacherDisplayName() {
    try { return JSON.parse(localStorage.getItem(TEACHER_NAME_KEY)) || {}; }
    catch (_) { return {}; }
  }

  function saveTeacherDisplayName(value) {
    localStorage.setItem(TEACHER_NAME_KEY, JSON.stringify(value));
  }

  function setConnectionNotice(modal, configured) {
    const title = modal.querySelector("[data-auth-status-title]");
    const message = modal.querySelector("[data-auth-status-message]");
    title.textContent = configured ? text.connectedTitle : text.pendingTitle;
    message.textContent = configured ? text.connectedMessage : text.pendingMessage;
  }

  function showAuthMessage(modal, message, type) {
    const el = modal.querySelector("[data-auth-message]");
    el.textContent = message;
    el.className = "auth-message" + (type ? ` auth-message-${type}` : "");
  }

  function getAuthErrorMessage(error) {
    if (error && error.name === "TimeoutError") return text.requestTimeout;
    const messages = {
      "auth/invalid-credential": text.errors.invalidCredentials,
      "auth/wrong-password": text.errors.invalidCredentials,
      "auth/user-not-found": text.errors.invalidCredentials,
      "auth/email-already-in-use": text.errors.emailInUse,
      "auth/invalid-email": text.errors.invalidEmail,
      "auth/weak-password": text.errors.weakPassword,
      "auth/password-does-not-meet-requirements": text.errors.weakPassword,
      "auth/too-many-requests": text.errors.tooManyRequests,
      "auth/popup-blocked": text.errors.popupBlocked,
      "auth/network-request-failed": text.errors.network,
      "auth/user-disabled": text.errors.userDisabled,
      "auth/requires-recent-login": text.deleteNeedsSignIn
    };
    return messages[error && error.code] || text.error;
  }

  function withTimeout(promise, timeoutMs) {
    let id;
    const timeout = new Promise((_, reject) => {
      id = window.setTimeout(() => {
        const e = new Error("Request timed out");
        e.name = "TimeoutError";
        reject(e);
      }, timeoutMs);
    });
    return Promise.race([promise, timeout]).finally(() => window.clearTimeout(id));
  }

  function openModal(modal) {
    modal.hidden = false;
    document.body.classList.add("auth-modal-open");
    const first = modal.querySelector("button:not([disabled]), input:not([disabled])");
    if (first) first.focus();
  }

  function closeModal(modal) {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("auth-modal-open");
  }
})();
