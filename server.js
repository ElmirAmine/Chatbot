require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");

const app = express();
const PORT = 3000;

/* ================== MIDDLEWARE ================== */
app.use(express.json());
app.use(express.static("public"));

/* ================== EMAIL ================== */
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // mot de passe APPLICATION
  },
});

/* ================== QUESTIONS ================== */
const QUICK_QUESTIONS = [
  "La franchise est-elle prise en charge ?",
  "Combien de temps dure l’intervention ?",
  "Je veux prendre un rendez-vous",
  "Quels documents faut-il ?",
  "Parrainage : ramener 2 véhicules",
  "Parler à un conseiller",
  "Gagne-t-on réellement 150 € ?",
];

/* ================== CHAT LOGIC ================== */
function getReply(message) {
  const raw = message || "";
  const m = raw.toLowerCase().trim();

  /* 1️⃣ RDV */
  if (m.includes("rendez") || m.includes("rdv")) {
    return {
      reply:
        "Pour prendre un rendez-vous, il est nécessaire de contacter un conseiller.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 2️⃣ Parrainage */
  if (
    m.includes("parrainage") ||
    m.includes("2 véhicules") ||
    m.includes("deux véhicules")
  ) {
    return {
      reply:
        "Oui ✅\n\nAvec **2 véhicules**, vous gagnez **50 € supplémentaires**.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 3️⃣ Donner ma franchise / calcul chèque */
  const matchAmount = raw.match(/(\d+)/);
  if (matchAmount && m.includes("franchise")) {
    const franchise = parseInt(matchAmount[1], 10);

    // ➕ Plus de 200 €
    if (franchise > 200) {
      return {
        reply:
          "👉 Pour une franchise supérieure à **200 €**, un conseiller doit étudier votre dossier.",
        buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
      };
    }

    let cheque = 0;

    if (franchise <= 50) {
      cheque = 150;
    } else if (franchise === 100) {
      cheque = 100;
    } else if (franchise === 150) {
      cheque = 50;
    } else if (franchise === 200) {
      cheque = 0;
    } else {
      cheque = Math.max(0, 200 - franchise);
    }

    return {
      reply:
        `Pour une franchise de **${franchise} €**,` +
        `\n👉 le montant de votre chèque est de **${cheque} €**.\n\n` +
        `💡 Astuce : avec **2 véhicules**, vous gagnez **50 € en plus**.`,
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 4️⃣ Question 150 € */
  if (m.includes("150") || m.includes("chèque") || m.includes("cheque")) {
    return {
      reply:
        "Oui ✅ le chèque peut aller jusqu’à **150 €**, selon votre franchise.",
      buttons: ["💶 Donner ma franchise", "👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 5️⃣ Franchise prise en charge */
  if (m.includes("franchise")) {
    return {
      reply:
        "La franchise peut être prise en charge si vous avez l’option **bris de glace**.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 6️⃣ Durée */
  if (m.includes("temps") || m.includes("durée")) {
    return {
      reply:
        "Le remplacement du pare-brise dure généralement entre **1 et 2 heures**.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 7️⃣ Documents */
  if (m.includes("document") || m.includes("papier")) {
    return {
      reply:
        "Documents nécessaires : carte grise, assurance, contrôle technique.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 8️⃣ Conseiller */
  if (m.includes("conseiller") || m.includes("humain")) {
    return {
      reply:
        "Pour être mis en relation avec un conseiller, cliquez sur **✉️ Email**.",
      buttons: ["✉️ Email", "🏠 Retour aux questions"],
    };
  }

  /* 9️⃣ Retour */
  if (m.includes("retour")) {
    return {
      reply: "Voici les questions fréquentes :",
      buttons: QUICK_QUESTIONS,
    };
  }

  /* 🔁 Fallback */
  return {
    reply: "Choisissez une question ci-dessous 👇",
    buttons: QUICK_QUESTIONS,
  };
}

/* ================== ROUTES ================== */
app.get("/api/quick-questions", (req, res) => {
  res.json({ questions: QUICK_QUESTIONS });
});

app.post("/api/chat", (req, res) => {
  const { message } = req.body || {};
  res.json(getReply(message));
});

/* ================== CONTACT EMAIL ================== */
app.post("/api/contact-email", async (req, res) => {
  const { nom, tel } = req.body || {};

  if (!nom || !tel) {
    return res.status(400).json({ ok: false });
  }

  try {
    await transporter.sendMail({
      from: `"Europare Brise +" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: "📩 Nouveau contact",
      text: `Nom : ${nom}\nTéléphone : ${tel}`,
    });

    console.log("📩 Nouveau contact :", nom, tel);
    res.json({ ok: true });
  } catch (err) {
    console.error("❌ Erreur email :", err);
    res.status(500).json({ ok: false });
  }
});

/* ================== START ================== */
app.listen(PORT, () => {
  console.log(`✅ Serveur lancé : http://localhost:${PORT}`);
});
