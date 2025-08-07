const express = require("express");
const puppeteer = require("puppeteer");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.post("/api/estrai", async (req, res) => {
  const { url } = req.body;
  if (!url) return res.json({ success: false, error: "URL mancante" });

  try {
    const browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 });

    // Trova l'iframe embed
    const iframeSrc = await page.$eval("iframe", el => el.src);
    if (!iframeSrc) throw new Error("Nessun iframe trovato");

    // Vai nella pagina dell'iframe (es. vidplay o simile)
    await page.goto(iframeSrc, { waitUntil: "networkidle2", timeout: 60000 });

    // Cerca file video nel player
    const videoUrl = await page.evaluate(() => {
      const video = document.querySelector("video > source");
      return video ? video.src : null;
    });

    await browser.close();

    if (!videoUrl) return res.json({ success: false, error: "Video non trovato" });

    res.json({ success: true, videoUrl });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: "Errore durante l'estrazione" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server in esecuzione sulla porta " + PORT));
