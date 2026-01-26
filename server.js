require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");
const rateLimit = require("express-rate-limit");

const app = express();
module.exports = app;

const PORT = process.env.PORT || 3000;

/* ================== MIDDLEWARE ================== */
app.use(express.json());
app.use(express.static("public"));

// Limiter toutes les requêtes API pour éviter le spam
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // max 20 requêtes par IP
  message: { ok: false, error: "Trop de requêtes, réessayez plus tard." },
});
app.use("/api/", apiLimiter);

/* ================== PAGE PRINCIPALE ================== */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

/* ================== EMAIL ================== */
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // mot de passe application Gmail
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
        "📅 Pour prendre un rendez-vous, cliquez sur **« Prendre un rendez-vous »**.\n" +
        "👤 Pour toute question, cliquez sur **« Parler à un conseiller »**.",
      buttons: [
        "📅 Prendre un rendez-vous",
        "👤 Parler à un conseiller",
        "🏠 Retour aux questions",
      ],
    };
  }

  /* 2️⃣ Parrainage */
  if (m.includes("parrainage") || m.includes("2 véhicules")) {
    return {
      reply:
        "✅ Avec **2 véhicules**, vous bénéficiez de **50 € supplémentaires**.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 3️⃣ Calcul franchise */
  const matchAmount = raw.match(/(\d+)/);
  if (matchAmount && m.includes("franchise")) {
    const franchise = parseInt(matchAmount[1], 10);

    if (franchise > 200) {
      return {
        reply:
          "👉 Pour une franchise supérieure à **200 €**, veuillez contacter un conseiller.",
        buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
      };
    }

    let cheque = 0;
    if (franchise <= 50) cheque = 150;
    else if (franchise === 100) cheque = 100;
    else if (franchise === 150) cheque = 50;
    else if (franchise === 200) cheque = 0;
    else cheque = Math.max(0, 200 - franchise);

    return {
      reply:
        `💶 Franchise : **${franchise} €**\n` +
        `👉 Chèque estimé : **${cheque} €**\n\n` +
        `🎁 Bonus : +50 € avec 2 véhicules`,
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 4️⃣ Chèque 150 € */
  if (m.includes("150") || m.includes("chèque") || m.includes("cheque")) {
    return {
      reply:
        "Oui ✅ le chèque peut aller jusqu’à **150 €** selon votre franchise.",
      buttons: [
        "💶 Donner ma franchise",
        "👤 Parler à un conseiller",
        "🏠 Retour aux questions",
      ],
    };
  }

  /* 5️⃣ Franchise prise en charge */
  if (m.includes("franchise")) {
    return {
      reply:
        "La franchise peut être prise en charge avec l’option **bris de glace**.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 6️⃣ Durée */
  if (m.includes("temps") || m.includes("durée")) {
    return {
      reply:
        "⏱️ L’intervention dure en moyenne **1 à 2 heures**.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 7️⃣ Documents */
  if (m.includes("document") || m.includes("papier")) {
    return {
      reply:
        "📄 Documents requis : **carte grise, assurance et contrôle technique favorable**.",
      buttons: ["👤 Parler à un conseiller", "🏠 Retour aux questions"],
    };
  }

  /* 8️⃣ Conseiller */
  if (m.includes("conseiller") || m.includes("humain")) {
    return {
      reply:
        "👤 Cliquez sur **✉️ Email** pour être contacté par un conseiller.",
      buttons: ["✉️ Email", "🏠 Retour aux questions"],
    };
  }

  /* 9️⃣ Retour */
  if (m.includes("retour")) {
    return {
      reply: "Voici les questions fréquentes 👇",
      buttons: QUICK_QUESTIONS,
    };
  }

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
  res.json(getReply(req.body?.message));
});

app.post("/api/contact-email", async (req, res) => {
  const { nom, tel } = req.body || {};
  if (!nom || !tel) return res.status(400).json({ ok: false, error: "Nom et téléphone requis" });

  // Vérifier format du téléphone
  const telRegex = /^[0-9+\s-]{6,20}$/;
  if (!telRegex.test(tel)) return res.status(400).json({ ok: false, error: "Téléphone invalide" });

  try {
    await transporter.sendMail({
      from: `"Europare Brise +" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: "📩 Nouveau contact",
      text: `Nom : ${nom}\nTéléphone : ${tel}`,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Impossible d'envoyer l'email." });
  }
});

app.post("/api/rdv", async (req, res) => {
  const { nom, tel, modele, motif } = req.body || {};
  if (!nom || !tel || !modele || !motif) {
    return res.status(400).json({ ok: false, error: "Tous les champs sont requis." });
  }

  // Validation téléphone
  const telRegex = /^[0-9+\s-]{6,20}$/;
  if (!telRegex.test(tel)) {
    return res.status(400).json({ ok: false, error: "Téléphone invalide." });
  }

  try {
    await transporter.sendMail({
      from: `"Europare Brise +" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: "📅 Nouveau RDV",
      text: `Nom: ${nom}\nTéléphone: ${tel}\nModèle: ${modele}\nMotif: ${motif}`,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Impossible d'envoyer l'email." });
  }
});

/* ================== EXPORT VERCEL ================== */
module.exports = app;
