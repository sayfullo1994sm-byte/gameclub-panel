import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// ==== SIMPLE IN-MEMORY STORAGE ====
// Mana shu massiv ichida barcha o'yinchilar turadi.
// Server o'chirilsa tozalanadi.
let players = [];

// ==== STATIC / VIEWS SETUP ====

// Rasm papkasi
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)){
  fs.mkdirSync(uploadsDir);
}

// Statik fayllar (css va h.k.)
app.use("/public", express.static(path.join(__dirname, "public")));

// Yuklangan rasmni tashqaridan ko'rish uchun
app.use("/uploads", express.static(uploadsDir));

// EJS templater sozlash
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Body parserlar
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==== MULTER (fayl yuklash) ====
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // fayl nomini xavfsiz qilish
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext);
    const safeBase = base.replace(/[^a-z0-9_\-]/gi, "_");
    cb(null, safeBase + "_" + Date.now() + ext);
  }
});
const upload = multer({ storage });

// ==== PAGES ====

// Public sahifa (reyting ko'rinishi)
app.get("/", (req, res) => {
  // score bo'yicha sort yuqoridan
  const sorted = [...players].sort((a,b)=>{
    const as = typeof a.score === "number" && !isNaN(a.score) ? a.score : -1;
    const bs = typeof b.score === "number" && !isNaN(b.score) ? b.score : -1;
    return bs - as;
  });

  res.render("public", {
    players: sorted,
    lastUpdate: new Date().toLocaleString()
  });
});

// Admin panel sahifasi
app.get("/admin", (req, res) => {
  res.render("admin", {
    players
  });
});

// ==== API ====

// Rasm yuklash
app.post("/upload-avatar", upload.single("avatarFile"), (req, res) => {
  if (!req.file){
    return res.status(400).json({ ok:false, error:"no_file" });
  }
  // Masalan: /uploads/filename.jpg
  const fileUrl = `/uploads/${req.file.filename}`;
  return res.json({
    ok: true,
    url: fileUrl
  });
});

// GET barcha o'yinchilar
app.get("/api/players", (req,res)=>{
  res.json(players);
});

// POST yangi o'yinchi
app.post("/api/players", (req,res)=>{
  const {
    fullName,
    nick,
    phone,
    countryTag,
    weapon,
    role,
    aim,
    score,
    avatar,
    device
  } = req.body;

  const newPlayer = {
    id: Date.now().toString(),
    fullName: fullName?.trim() || "",
    nick: nick?.trim() || "",
    phone: phone?.trim() || "",
    countryTag: countryTag?.trim() || "",
    weapon: weapon?.trim() || "",
    role: role?.trim() || "",
    aim: aim?.trim() || "",
    score: (score === "" || score === undefined || score === null)
      ? null
      : parseFloat(score),
    avatar: avatar?.trim() || "",
    device: device?.trim() || ""
  };

  players.push(newPlayer);
  res.json({ ok:true, player:newPlayer });
});

// PUT tahrirlash
app.put("/api/players/:id", (req,res)=>{
  const { id } = req.params;
  const idx = players.findIndex(p => p.id === id);
  if (idx === -1){
    return res.status(404).json({ok:false, error:"not_found"});
  }

  const {
    fullName,
    nick,
    phone,
    countryTag,
    weapon,
    role,
    aim,
    score,
    avatar,
    device
  } = req.body;

  players[idx] = {
    ...players[idx],
    fullName: fullName ?? players[idx].fullName,
    nick: nick ?? players[idx].nick,
    phone: phone ?? players[idx].phone,
    countryTag: countryTag ?? players[idx].countryTag,
    weapon: weapon ?? players[idx].weapon,
    role: role ?? players[idx].role,
    aim: aim ?? players[idx].aim,
    score: (score === "" || score === undefined || score === null)
      ? null
      : parseFloat(score),
    avatar: avatar ?? players[idx].avatar,
    device: device ?? players[idx].device
  };

  res.json({ ok:true, player:players[idx] });
});

// DELETE o'yinchi
app.delete("/api/players/:id", (req,res)=>{
  const { id } = req.params;
  const idx = players.findIndex(p => p.id === id);
  if (idx === -1){
    return res.status(404).json({ok:false, error:"not_found"});
  }
  players.splice(idx,1);
  res.json({ ok:true });
});

app.listen(PORT, ()=>{
  console.log(`Server http://localhost:${PORT}`);
});
