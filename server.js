require("dotenv").config();

const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");
const rateLimit = require("express-rate-limit");

const app = express();

app.set("trust proxy", 1);

const PORT = process.env.PORT || 3000;

/* ================== MIDDLEWARE ================== */

app.use(express.json({ limit: "10kb" }));
app.use(express.static("public"));

/* ================== RATE LIMIT ================== */

// Chat : plus souple car un utilisateur peut poser plusieurs questions
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: "Trop de requêtes, réessayez plus tard.",
  },
});

// Email : beaucoup plus strict car chaque requête peut déclencher un email
const emailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: "Trop de demandes, réessayez plus tard.",
  },
});

// RDV : même protection que l'email
const rdvLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: "Trop de demandes, réessayez plus tard.",
  },
});

/* ================== PAGE PRINCIPALE ================== */

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

/* ================== EMAIL ================== */

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

console.log("EMAIL_USER présent :", !!process.env.EMAIL_USER);
console.log("EMAIL_PASS présent :", !!process.env.EMAIL_PASS);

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
      buttons: [
        "👤 Parler à un conseiller",
        "🏠 Retour aux questions",
      ],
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
        buttons: [
          "👤 Parler à un conseiller",
          "🏠 Retour aux questions",
        ],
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
      buttons: [
        "👤 Parler à un conseiller",
        "🏠 Retour aux questions",
      ],
    };
  }

  /* 4️⃣ Chèque 150 € */
  if (
    m.includes("150") ||
    m.includes("chèque") ||
    m.includes("cheque")
  ) {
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
      buttons: [
        "👤 Parler à un conseiller",
        "🏠 Retour aux questions",
      ],
    };
  }

  /* 6️⃣ Durée */
  if (m.includes("temps") || m.includes("durée")) {
    return {
      reply:
        "⏱️ L’intervention dure en moyenne **1 à 2 heures**.",
      buttons: [
        "👤 Parler à un conseiller",
        "🏠 Retour aux questions",
      ],
    };
  }

  /* 7️⃣ Documents */
  if (m.includes("document") || m.includes("papier")) {
    return {
      reply:
        "📄 Documents requis : **carte grise, assurance et contrôle technique favorable**.",
      buttons: [
        "👤 Parler à un conseiller",
        "🏠 Retour aux questions",
      ],
    };
  }

  /* 8️⃣ Conseiller */
  if (m.includes("conseiller") || m.includes("humain")) {
    return {
      reply:
        "👤 Cliquez sur **✉️ Email** pour être contacté par un conseiller.",
      buttons: [
        "✉️ Email",
        "🏠 Retour aux questions",
      ],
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

/* ---------- QUESTIONS RAPIDES ---------- */

app.get("/api/quick-questions", (req, res) => {
  res.json({
    questions: QUICK_QUESTIONS,
  });
});

/* ---------- CHAT ---------- */

app.post("/api/chat", chatLimiter, (req, res) => {
  const message = req.body?.message;

  if (typeof message !== "string") {
    return res.status(400).json({
      ok: false,
      error: "Message invalide.",
    });
  }

  const cleanMessage = message.trim();

  if (!cleanMessage) {
    return res.status(400).json({
      ok: false,
      error: "Message vide.",
    });
  }

  if (cleanMessage.length > 500) {
    return res.status(400).json({
      ok: false,
      error: "Message trop long.",
    });
  }

  return res.json(getReply(cleanMessage));
});

/* ---------- CONTACT EMAIL ---------- */

app.post("/api/contact-email", emailLimiter, async (req, res) => {
  const { nom, tel } = req.body || {};

  // Vérification des types
  if (typeof nom !== "string" || typeof tel !== "string") {
    return res.status(400).json({
      ok: false,
      error: "Données invalides.",
    });
  }

  const cleanNom = nom.trim();
  const cleanTel = tel.trim();

  // Champs obligatoires
  if (!cleanNom || !cleanTel) {
    return res.status(400).json({
      ok: false,
      error: "Nom et téléphone requis.",
    });
  }

  // Limites de longueur
  if (cleanNom.length > 100) {
    return res.status(400).json({
      ok: false,
      error: "Nom trop long.",
    });
  }

  if (cleanTel.length > 20) {
    return res.status(400).json({
      ok: false,
      error: "Téléphone trop long.",
    });
  }

  // Validation téléphone
  const telRegex = /^[0-9+\s().-]{6,20}$/;

  if (!telRegex.test(cleanTel)) {
    return res.status(400).json({
      ok: false,
      error: "Téléphone invalide.",
    });
  }

  try {
    await transporter.sendMail({
      from: `"Europare Brise +" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: "📩 Nouveau contact",
      text:
        `Nom : ${cleanNom}\n` +
        `Téléphone : ${cleanTel}`,
    });

    return res.json({
      ok: true,
    });
  } catch (err) {
    console.error("Erreur envoi email :", err);

    return res.status(500).json({
      ok: false,
      error: "Impossible d'envoyer l'email.",
    });
  }
});

/* ---------- RDV ---------- */

app.post("/api/rdv", rdvLimiter, async (req, res) => {
  const { nom, tel, modele, motif } = req.body || {};

  // Vérification des types
  if (
    typeof nom !== "string" ||
    typeof tel !== "string" ||
    typeof modele !== "string" ||
    typeof motif !== "string"
  ) {
    return res.status(400).json({
      ok: false,
      error: "Données invalides.",
    });
  }

  const cleanNom = nom.trim();
  const cleanTel = tel.trim();
  const cleanModele = modele.trim();
  const cleanMotif = motif.trim();

  // Champs obligatoires
  if (!cleanNom || !cleanTel || !cleanModele || !cleanMotif) {
    return res.status(400).json({
      ok: false,
      error: "Tous les champs sont requis.",
    });
  }

  // Limites de longueur
  if (cleanNom.length > 100) {
    return res.status(400).json({
      ok: false,
      error: "Nom trop long.",
    });
  }

  if (cleanTel.length > 20) {
    return res.status(400).json({
      ok: false,
      error: "Téléphone trop long.",
    });
  }

  if (cleanModele.length > 100) {
    return res.status(400).json({
      ok: false,
      error: "Modèle trop long.",
    });
  }

  if (cleanMotif.length > 50) {
    return res.status(400).json({
      ok: false,
      error: "Motif invalide.",
    });
  }

  // Validation téléphone
  const telRegex = /^[0-9+\s().-]{6,20}$/;

  if (!telRegex.test(cleanTel)) {
    return res.status(400).json({
      ok: false,
      error: "Téléphone invalide.",
    });
  }

  // Motifs autorisés
  const motifsAutorises = [
    "Pare-brise",
    "Vitre latérale",
    "Lunette arrière",
    "Lentille de phare",
  ];

  if (!motifsAutorises.includes(cleanMotif)) {
    return res.status(400).json({
      ok: false,
      error: "Motif invalide.",
    });
  }

  try {
    await transporter.sendMail({
      from: `"Europare Brise +" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: "📅 Nouveau RDV",
      text:
        `Nom : ${cleanNom}\n` +
        `Téléphone : ${cleanTel}\n` +
        `Modèle : ${cleanModele}\n` +
        `Motif : ${cleanMotif}`,
    });

    return res.json({
      ok: true,
    });
  } catch (err) {
    console.error("Erreur envoi RDV :", err);

    return res.status(500).json({
      ok: false,
      error: "Impossible d'envoyer l'email.",
    });
  }
});

/* ================== EXPORT VERCEL ================== */

module.exports = app;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Serveur local démarré sur http://localhost:${PORT}`);
  });
}