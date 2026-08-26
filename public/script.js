/* ================== CONFIG ================== */

const messagesEl = document.getElementById("messages");
const buttonsEl = document.getElementById("buttons");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");


/* ================== UTILS ================== */

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function addMessage(who, text, type = "bot") {
  const wrap = document.createElement("div");
  wrap.className = `msg ${type}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  bubble.innerHTML =
    `<span class="who">${escapeHtml(who)} :</span> ${escapeHtml(text)}`;

  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);

  messagesEl.scrollTop = messagesEl.scrollHeight;
}


/* ================== CONTACT MODAL (EMAIL) ================== */

function openContactModal() {
  if (document.getElementById("contact-overlay")) return;

  const overlay = document.createElement("div");

  overlay.id = "contact-overlay";
  overlay.style.position = "fixed";
  overlay.style.inset = 0;
  overlay.style.background = "rgba(0,0,0,0.45)";
  overlay.style.display = "flex";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "center";
  overlay.style.zIndex = 9999;

  const box = document.createElement("div");

  box.style.background = "#fff";
  box.style.borderRadius = "16px";
  box.style.padding = "22px";
  box.style.width = "min(380px, 92vw)";
  box.style.boxShadow = "0 10px 30px rgba(0,0,0,.2)";
  box.style.textAlign = "center";

  box.innerHTML = `
    <img src="images/avatar.jpeg"
         style="width:80px;height:80px;border-radius:50%;border:3px solid #111;margin-bottom:10px" />

    <div style="font-weight:700;font-size:16px;margin-bottom:6px">
      Contacter un conseiller
    </div>

    <div style="font-size:13px;color:#666;margin-bottom:14px">
      Laissez vos coordonnées, nous vous rappellerons rapidement.
    </div>

    <input id="contact_nom"
           type="text"
           maxlength="100"
           placeholder="Votre nom"
           style="width:100%;padding:10px;border:1px solid #ddd;border-radius:10px;margin-bottom:10px" />

    <input id="contact_tel"
           type="tel"
           maxlength="20"
           placeholder="Votre téléphone"
           style="width:100%;padding:10px;border:1px solid #ddd;border-radius:10px;margin-bottom:14px" />

    <div style="display:flex;gap:10px;justify-content:center">

      <button id="contact_cancel"
              style="padding:10px 16px;border-radius:999px;border:1px solid #ddd;background:#fff;cursor:pointer">
        Annuler
      </button>

      <button id="contact_send"
              style="padding:10px 16px;border-radius:999px;border:0;background:#111;color:#fff;cursor:pointer">
        Envoyer
      </button>

    </div>

    <div id="contact_err"
         style="margin-top:10px;color:#b00020;font-size:13px;display:none"></div>
  `;

  const errEl = box.querySelector("#contact_err");

  const showErr = (msg) => {
    errEl.textContent = msg;
    errEl.style.display = "block";
  };

  function close() {
    if (overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  }

  box.querySelector("#contact_cancel").onclick = close;

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      close();
    }
  });

  box.querySelector("#contact_send").onclick = async () => {
    errEl.style.display = "none";

    const nom = box.querySelector("#contact_nom").value.trim();
    const tel = box.querySelector("#contact_tel").value.trim();

    if (!nom) {
      return showErr("Veuillez renseigner votre nom.");
    }

    if (!tel) {
      return showErr("Veuillez renseigner votre téléphone.");
    }

    try {
      const res = await fetch("/api/contact-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          nom,
          tel
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        return showErr(
          data.error || "Impossible d’envoyer votre demande."
        );
      }

      close();

      addMessage(
        "Europare Brise +",
        `✅ Merci ${nom} ! Un conseiller vous contactera au ${tel}.`,
        "bot"
      );

    } catch (error) {
      console.error("Erreur contact :", error);

      showErr("Erreur réseau. Veuillez réessayer.");
    }
  };

  overlay.appendChild(box);
  document.body.appendChild(overlay);
}


/* ================== FRANCHISE MODAL ================== */

function openFranchiseModal() {
  if (document.getElementById("franchise-overlay")) return;

  const overlay = document.createElement("div");

  overlay.id = "franchise-overlay";
  overlay.style.position = "fixed";
  overlay.style.inset = 0;
  overlay.style.background = "rgba(0,0,0,0.45)";
  overlay.style.display = "flex";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "center";
  overlay.style.zIndex = 9999;

  const box = document.createElement("div");

  box.style.background = "#fff";
  box.style.borderRadius = "16px";
  box.style.padding = "20px";
  box.style.width = "min(360px, 92vw)";
  box.style.textAlign = "center";

  box.innerHTML = `
    <div style="font-size:24px;font-weight:800;margin-bottom:12px">
      💵 Donner ma franchise
    </div>

    <input id="franchise_input"
      type="number"
      min="0"
      placeholder="Montant en €"
      style="width:100%;padding:10px;border:1px solid #ddd;border-radius:10px;margin-bottom:12px;font-size:16px" />

    <button id="franchise_send"
      style="padding:12px 20px;border-radius:999px;border:0;background:#111;color:#fff;font-size:16px;cursor:pointer;font-weight:700">
      Valider
    </button>

    <div id="franchise_result"
      style="margin-top:14px;font-size:16px;font-weight:700;color:green"></div>
  `;

  function close() {
    if (overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  }

  box.querySelector("#franchise_send").onclick = () => {
    const value = parseInt(
      box.querySelector("#franchise_input").value,
      10
    );

    const resultEl = box.querySelector("#franchise_result");

    if (isNaN(value) || value < 0) {
      resultEl.style.color = "#b00020";
      resultEl.textContent = "❌ Montant invalide";
      return;
    }

    if (value > 200) {
      close();

      addMessage(
        "Europare Brise +",
        "👉 Pour une franchise supérieure à 200 €, veuillez contacter un conseiller.",
        "bot"
      );

      return;
    }

    let cheque;

    if (value <= 50) {
      cheque = 150;
    } else if (value === 100) {
      cheque = 50;
    } else if (value === 200) {
      cheque = 0;
    } else {
      cheque = 200 - value;
    }

    resultEl.style.color = "green";
    resultEl.textContent = `✅ Chèque estimé : ${cheque} €`;
  };

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      close();
    }
  });

  overlay.appendChild(box);
  document.body.appendChild(overlay);
}


/* ================== RDV MODAL ================== */

function openRdvModal() {
  if (document.getElementById("rdv-overlay")) return;

  const overlay = document.createElement("div");

  overlay.id = "rdv-overlay";
  overlay.style.position = "fixed";
  overlay.style.inset = 0;
  overlay.style.background = "rgba(0,0,0,0.45)";
  overlay.style.display = "flex";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "center";
  overlay.style.zIndex = 9999;

  const box = document.createElement("div");

  box.style.background = "#fff";
  box.style.borderRadius = "18px";
  box.style.padding = "22px";
  box.style.width = "min(400px, 94vw)";
  box.style.boxShadow = "0 15px 35px rgba(0,0,0,.25)";
  box.style.textAlign = "center";

  box.innerHTML = `
    <img src="images/avatar.jpeg"
      style="width:90px;height:90px;border-radius:50%;
      border:4px solid #111;margin-bottom:12px" />

    <div style="font-size:20px;font-weight:800;margin-bottom:6px">
      📅 Prendre un rendez-vous
    </div>

    <div style="font-size:13px;color:#666;margin-bottom:14px">
      Merci de remplir les informations ci-dessous
    </div>

    <input id="rdv_nom"
      type="text"
      maxlength="100"
      placeholder="Votre nom"
      style="width:100%;padding:10px;border-radius:10px;border:1px solid #ddd;margin-bottom:8px" />

    <input id="rdv_tel"
      type="tel"
      maxlength="20"
      placeholder="Votre téléphone"
      style="width:100%;padding:10px;border-radius:10px;border:1px solid #ddd;margin-bottom:8px" />

    <input id="rdv_modele"
      type="text"
      maxlength="100"
      placeholder="Modèle du véhicule"
      style="width:100%;padding:10px;border-radius:10px;border:1px solid #ddd;margin-bottom:8px" />

    <select id="rdv_motif"
      style="width:100%;padding:10px;border-radius:10px;border:1px solid #ddd;margin-bottom:14px">

      <option value="">Motif d’intervention</option>
      <option value="Pare-brise">Pare-brise</option>
      <option value="Vitre latérale">Vitre latérale</option>
      <option value="Lunette arrière">Lunette arrière</option>
      <option value="Lentille de phare">Lentille de phare</option>

    </select>

    <button id="rdv_send"
      style="padding:12px 20px;border-radius:999px;border:0;
      background:#111;color:#fff;font-weight:700;cursor:pointer">
      Envoyer la demande
    </button>

    <div id="rdv_err"
      style="color:#b00020;margin-top:10px;display:none"></div>
  `;

  const rdvSendBtn = box.querySelector("#rdv_send");
  const err = box.querySelector("#rdv_err");

  rdvSendBtn.onclick = async () => {
    err.style.display = "none";

    const nom = box.querySelector("#rdv_nom").value.trim();
    const tel = box.querySelector("#rdv_tel").value.trim();
    const modele = box.querySelector("#rdv_modele").value.trim();
    const motif = box.querySelector("#rdv_motif").value;

    if (!nom || !tel || !modele || !motif) {
      err.textContent = "Veuillez remplir tous les champs.";
      err.style.display = "block";
      return;
    }

    rdvSendBtn.disabled = true;
    rdvSendBtn.textContent = "Envoi...";

    try {
      const res = await fetch("/api/rdv", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          nom,
          tel,
          modele,
          motif
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        err.textContent =
          data.error || "Impossible d'envoyer votre demande.";

        err.style.display = "block";

        rdvSendBtn.disabled = false;
        rdvSendBtn.textContent = "Envoyer la demande";

        return;
      }

      overlay.remove();

      addMessage(
        "Europare Brise +",
        `📅 Merci ${nom}, votre demande de rendez-vous a bien été envoyée.`,
        "bot"
      );

    } catch (error) {
      console.error("Erreur RDV :", error);

      err.textContent =
        "Erreur réseau. Veuillez réessayer.";

      err.style.display = "block";

      rdvSendBtn.disabled = false;
      rdvSendBtn.textContent = "Envoyer la demande";
    }
  };

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      overlay.remove();
    }
  });

  overlay.appendChild(box);
  document.body.appendChild(overlay);
}


/* ================== BOUTONS RAPIDES ================== */

function setButtons(list) {

  // Supprime les anciens boutons
  buttonsEl.innerHTML = "";

  if (!Array.isArray(list) || list.length === 0) {
    return;
  }

  list.forEach((text) => {

    const btn = document.createElement("button");

    btn.type = "button";
    btn.textContent = text;

    btn.addEventListener("click", () => {

      /* ---------- RENDEZ-VOUS ---------- */

      if (
        text.includes("Prendre un rendez-vous") ||
        text.includes("rendez-vous")
      ) {
        openRdvModal();
        return;
      }


      /* ---------- CONSEILLER ---------- */

      if (text.includes("Parler à un conseiller")) {
        openContactModal();
        return;
      }


      /* ---------- FRANCHISE ---------- */

      if (text.includes("Donner ma franchise")) {
        openFranchiseModal();
        return;
      }


      /* ---------- EMAIL ---------- */

      if (text.includes("Email")) {
        openContactModal();
        return;
      }


      /* ---------- RETOUR ---------- */

      if (text.includes("Retour aux questions")) {
        sendMessage("Retour aux questions");
        return;
      }


      /* ---------- QUESTION NORMALE ---------- */

      sendMessage(text);
    });

    buttonsEl.appendChild(btn);
  });
}


/* ================== CHAT ================== */

async function sendMessage(text = null) {

  const msg = (text ?? inputEl.value).trim();

  if (!msg) return;

  addMessage(
    "Vous",
    msg,
    "user"
  );

  inputEl.value = "";

  try {

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: msg
      })
    });

    const data = await res.json().catch(() => ({}));

    addMessage(
      "Europare Brise +",
      data.reply || "Je n’ai pas de réponse pour le moment.",
      "bot"
    );

    setButtons(data.buttons || []);

  } catch (error) {

    console.error("Erreur chat :", error);

    addMessage(
      "Europare Brise +",
      "Erreur de connexion au serveur.",
      "bot"
    );
  }
}


/* ================== INIT ================== */

async function init() {

  try {

    const res = await fetch("/api/quick-questions");

    if (!res.ok) {
      throw new Error(
        `Erreur API quick-questions : ${res.status}`
      );
    }

    const data = await res.json();

    addMessage(
      "Europare Brise +",
      "Bonjour 👋 Je suis l’assistant Europare Brise +. Comment puis-je vous aider ?",
      "bot"
    );

    setButtons(data.questions || []);

  } catch (error) {

    console.error(
      "Erreur chargement questions rapides :",
      error
    );

    addMessage(
      "Europare Brise +",
      "Bonjour 👋 (Questions rapides indisponibles)",
      "bot"
    );
  }
}


/* ================== EVENTS ================== */

sendBtn.addEventListener("click", () => {
  sendMessage();
});

inputEl.addEventListener("keydown", (e) => {

  if (e.key === "Enter") {
    sendMessage();
  }

});


/* ================== START ================== */

init();