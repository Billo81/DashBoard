// ============================================
// IMPOSTAZIONI: cambia solo queste due righe
// ============================================
const LATITUDINE = 45.1174;   // Almese
const LONGITUDINE = 7.395;   // Almese
const NOME_LOCALITA = "Almese";   // Nome della località da mostrare nella pagina
// ============================================
// Traduce il codice numerico del meteo in icona + testo
// ============================================
function decodificaMeteo(codice) {
  if (codice === 0) return ["☀️", "Sereno"];
  if (codice === 1 || codice === 2) return ["🌤️", "Poco nuvoloso"];
  if (codice === 3) return ["☁️", "Coperto"];
  if (codice === 45 || codice === 48) return ["🌫️", "Nebbia"];
  if (codice >= 51 && codice <= 57) return ["🌦️", "Pioggerella"];
  if (codice >= 61 && codice <= 67) return ["🌧️", "Pioggia"];
  if (codice >= 71 && codice <= 77) return ["❄️", "Neve"];
  if (codice >= 80 && codice <= 82) return ["🌦️", "Rovesci"];
  if (codice === 85 || codice === 86) return ["🌨️", "Rovesci di neve"];
  if (codice >= 95) return ["⛈️", "Temporale"];
  return ["❔", "N/D"];
}

// Estrae l'ora (es. "07:35") da un testo come "2026-12-02T07:35"
function soloOra(testoData) {
  return testoData.slice(11, 16);
}

// Ricava il nome del giorno (es. "mer") da una data come "2026-12-02"
function nomeGiorno(testoData, indice) {
  if (indice === 0) return "Oggi";
  return new Date(testoData + "T12:00").toLocaleDateString("it-IT", { weekday: "short" });
}

// ============================================
// Scarica i dati e li mostra nella pagina
// ============================================
async function aggiornaMeteo() {
  const indirizzo =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=" + LATITUDINE +
    "&longitude=" + LONGITUDINE +
    "&current=temperature_2m,apparent_temperature,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min," +
    "precipitation_probability_max,sunrise,sunset" +
    "&timezone=Europe%2FRome&forecast_days=7";

  const contenitore = document.getElementById("meteo");

  try {
    const risposta = await fetch(indirizzo);
    const dati = await risposta.json();

    const adesso = dati.current;
    const giorni = dati.daily;
    const [iconaOra, testoOra] = decodificaMeteo(adesso.weather_code);

    // Costruisce la riga dei 7 giorni
    let htmlGiorni = "";
    for (let i = 0; i < giorni.time.length; i++) {
      const [icona] = decodificaMeteo(giorni.weather_code[i]);
      htmlGiorni += `
        <div class="giorno">
          <div class="nome-giorno">${nomeGiorno(giorni.time[i], i)}</div>
          <div class="icona-giorno">${icona}</div>
          <div class="temp-max">${Math.round(giorni.temperature_2m_max[i])}°</div>
          <div class="temp-min">${Math.round(giorni.temperature_2m_min[i])}°</div>
          <div class="pioggia">💧 ${giorni.precipitation_probability_max[i]}%</div>
        </div>`;
    }

    // Scrive tutto dentro la sezione "meteo"
    contenitore.innerHTML = `
      <div class="meteo-sopra">
        <div class="localita">📍 ${NOME_LOCALITA}</div>
        <div class="adesso">
          <div class="icona-grande">${iconaOra}</div>
          <div>
            <div class="temp-grande">${Math.round(adesso.temperature_2m)}°</div>
            <div class="descrizione">${testoOra} · percepita ${Math.round(adesso.apparent_temperature)}°</div>
          </div>
        </div>
        <div class="sole">
          <div>🌅 Alba <strong>${soloOra(giorni.sunrise[0])}</strong></div>
          <div>🌇 Tramonto <strong>${soloOra(giorni.sunset[0])}</strong></div>
        </div>
      </div>
      <div class="settimana">${htmlGiorni}</div>`;
  } catch (errore) {
    contenitore.innerHTML = "<p>Meteo non disponibile, riprovo tra poco…</p>";
    console.error("Errore meteo:", errore);
  }
}

// ============================================
// Avvio: carica subito, poi ripete ogni 30 minuti
// ============================================
aggiornaMeteo();
setInterval(aggiornaMeteo, 30 * 60 * 1000);

// ============================================
// Orologio e data: si aggiorna ogni minuto
// ============================================
function aggiornaOrologio() {
  const ora = new Date();
  const orario = ora.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  const data = ora.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("orologio-ora").textContent = orario;
  document.getElementById("orologio-data").textContent = data;
}

aggiornaOrologio();
setInterval(aggiornaOrologio, 60 * 1000);

// ============================================
// DETTAGLI METEO: oggi e domani con grafici
// ============================================

// Trasforma "2026-12-02T07:35" in ora decimale (7.58)
function oraDecimale(testoData) {
  return parseInt(testoData.slice(11, 13)) + parseInt(testoData.slice(14, 16)) / 60;
}

// Trasforma ore decimali in testo "9h 02m"
function formattaDurata(oreDecimali) {
  const ore = Math.floor(oreDecimali);
  const minuti = Math.round((oreDecimali - ore) * 60);
  return ore + "h " + String(minuti).padStart(2, "0") + "m";
}

// Disegna un grafico a linee e restituisce il codice SVG
function disegnaGrafico(valori, o) {
  const W = 400, H = 150, sx = 36, dx = 10, su = 18, giu = 22;
  const larg = W - sx - dx, alt = H - su - giu;
  const x = (ora) => sx + (ora / 23) * larg;
  const y = (v) => su + alt - ((v - o.minY) / (o.maxY - o.minY)) * alt;

  let svg = `<svg viewBox="0 0 ${W} ${H}" class="grafico">`;

  // Linee orizzontali di riferimento con i valori a sinistra
  for (let k = 0; k <= 2; k++) {
    const v = o.minY + ((o.maxY - o.minY) * k) / 2;
    svg += `<line x1="${sx}" x2="${W - dx}" y1="${y(v)}" y2="${y(v)}" stroke="#444" stroke-width="0.5"/>`;
    svg += `<text x="${sx - 4}" y="${y(v) + 3}" text-anchor="end" fill="#888" font-size="10">${Math.round(v)}</text>`;
  }

  // Etichette delle ore sotto il grafico
  for (let h = 0; h < 24; h++) {
       // linea verticale di griglia: più marcata ogni 6 ore, sottilissima nelle altre
    const marcata = h % 6 === 0;
        svg += `<line x1="${x(h)}" x2="${x(h)}" y1="${su}" y2="${su + alt + 3}" stroke="${marcata ? "#888" : "#5c5c61"}" stroke-width="${marcata ? 1 : 0.7}"/>`;
    // numero dell'ora: più evidente ogni 6 ore (0, 6, 12, 18)
    const evidenziata = h % 6 === 0;
    svg += `<text x="${x(h)}" y="${H - 6}" text-anchor="middle" fill="${evidenziata ? "#ccc" : "#888"}" font-size="8" ${evidenziata ? 'font-weight="600"' : ""}>${h}</text>`;
  }

  // Linea dei valori (e area colorata sotto, se richiesta)
  const punti = valori.map((v, i) => x(i).toFixed(1) + "," + y(v).toFixed(1));
  if (o.riempi) {
    svg += `<polygon points="${x(0)},${y(o.minY)} ${punti.join(" ")} ${x(23)},${y(o.minY)}" fill="${o.colore}" opacity="0.25"/>`;
  }
  svg += `<polyline points="${punti.join(" ")}" fill="none" stroke="${o.colore}" stroke-width="2" stroke-linejoin="round"/>`;

  // Linee verticali tratteggiate (alba e tramonto)
  (o.linee || []).forEach((l) => {
    svg += `<line x1="${x(l.ora)}" x2="${x(l.ora)}" y1="${su}" y2="${su + alt}" stroke="#f5c542" stroke-width="1" stroke-dasharray="3,3"/>`;
    svg += `<text x="${x(l.ora)}" y="${su - 4}" text-anchor="middle" fill="#f5c542" font-size="10">${l.etichetta}</text>`;
  });

  // Massimo e minimo con il valore scritto
  if (o.picchi) {
    const iMax = valori.indexOf(Math.max(...valori));
    const iMin = valori.indexOf(Math.min(...valori));
    svg += `<text x="${x(iMax)}" y="${y(valori[iMax]) - 6}" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">${Math.round(valori[iMax])}°</text>`;
    svg += `<text x="${x(iMin)}" y="${y(valori[iMin]) + 14}" text-anchor="middle" fill="#9cc9ff" font-size="11" font-weight="600">${Math.round(valori[iMin])}°</text>`;
  }

  // Punto "adesso" (solo per il grafico di oggi)
  if (o.oraAttuale !== null && o.oraAttuale !== undefined) {
    const h = o.oraAttuale;
    svg += `<line x1="${x(h)}" x2="${x(h)}" y1="${su}" y2="${su + alt}" stroke="#fff" stroke-width="1" opacity="0.5"/>`;
    svg += `<circle cx="${x(h)}" cy="${y(valori[h])}" r="4" fill="#fff"/>`;
  }

  return svg + "</svg>";
}

// Scarica i dati e costruisce le due schede (oggi e domani)
async function aggiornaDettagli() {
  const indirizzo =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=" + LATITUDINE +
    "&longitude=" + LONGITUDINE +
    "&hourly=temperature_2m,shortwave_radiation" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min," +
    "precipitation_probability_max,precipitation_sum,wind_speed_10m_max," +
    "uv_index_max,sunrise,sunset" +
    "&timezone=Europe%2FRome&forecast_days=2";

  const contenitore = document.getElementById("dettagli");

  try {
    const risposta = await fetch(indirizzo);
    const dati = await risposta.json();
    const g = dati.daily;
    const h = dati.hourly;
    const oraCorrente = new Date().getHours();

    let html = "";
    for (let d = 0; d < 2; d++) {
      // Prende le 24 ore del giorno d (0 = oggi, 1 = domani)
      const temperature = h.temperature_2m.slice(d * 24, d * 24 + 24);
      const sole = h.shortwave_radiation.slice(d * 24, d * 24 + 24);

      const alba = oraDecimale(g.sunrise[d]);
      const tramonto = oraDecimale(g.sunset[d]);
      const [icona, testo] = decodificaMeteo(g.weather_code[d]);
      const titolo = d === 0 ? "Oggi" : "Domani";

      const graficoTemp = disegnaGrafico(temperature, {
        minY: Math.floor(Math.min(...temperature)) - 1,
        maxY: Math.ceil(Math.max(...temperature)) + 1,
        colore: "#ff9f43",
        picchi: true,
        oraAttuale: d === 0 ? oraCorrente : null,
      });

      const graficoSole = disegnaGrafico(sole, {
        minY: 0,
        maxY: Math.max(100, Math.ceil(Math.max(...sole) / 100) * 100),
        colore: "#f5c542",
        riempi: true,
        linee: [
          { ora: alba, etichetta: "🌅 " + soloOra(g.sunrise[d]) },
          { ora: tramonto, etichetta: "🌇 " + soloOra(g.sunset[d]) },
        ],
        oraAttuale: d === 0 ? oraCorrente : null,
      });

      html += `
        <div class="scheda-giorno">
          <div class="scheda-titolo">
            <span>${titolo}</span>
            <span class="scheda-meteo">${icona} ${testo}</span>
          </div>
          <div class="dati-giorno">
            <div>🌡️ <strong>${Math.round(g.temperature_2m_max[d])}°</strong> / ${Math.round(g.temperature_2m_min[d])}°</div>
            <div>💧 ${g.precipitation_probability_max[d]}% · ${g.precipitation_sum[d]} mm</div>
            <div>💨 ${Math.round(g.wind_speed_10m_max[d])} km/h</div>
            <div>🕶️ UV ${Math.round(g.uv_index_max[d])}</div>
            <div>☀️ ${formattaDurata(tramonto - alba)} di luce</div>
          </div>
          <div class="titolo-grafico">Temperature (°C)</div>
          ${graficoTemp}
          <div class="titolo-grafico">Intensità del sole (W/m²)</div>
          ${graficoSole}
        </div>`;
    }

    contenitore.innerHTML = html;
  } catch (errore) {
    contenitore.innerHTML = "<p>Dettagli meteo non disponibili, riprovo tra poco…</p>";
    console.error("Errore dettagli:", errore);
  }
}

aggiornaDettagli();
setInterval(aggiornaDettagli, 30 * 60 * 1000);