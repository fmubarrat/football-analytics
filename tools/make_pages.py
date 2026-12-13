"""Writes the eleven match report pages from one template. Content is rendered by assets/js/detail.js."""
import os
# (internal id, display number, slug, title); the Leeds paper is shown first
PAGES = [("02", "01", "01-match-emotion-leeds", "Match Minute-by-Minute Emotion: Leeds United"),
         ("01", "02", "02-sentiment-benchmark", "Football Fan Sentiment Benchmark"),
         ("03", "03", "03-sentiment-attendance", "Does Fan Sentiment Predict Attendance?"),
         ("04", "04", "04-ticket-price-66", "Ticket Price Protest Event Study: Manchester United £66"),
         ("05", "05", "05-club-pulse", "Club Pulse Dashboard"),
         ("07", "07", "07-workload-fatigue", "How Running Output Changes Across a Match"),
         ("08", "08", "08-fresh-substitutes", "Fresh Legs: Substitutes Against Tired Starters"),
         ("09", "09", "09-goalkeeper-position", "Where the Goalkeeper Stands"),
         ("10", "10", "10-penalties-under-pressure", "Penalties Under Pressure"),
         ("11", "11", "11-technique-late-in-matches", "Does Technique Hold Up Late in Matches?"),
         ("06", "06", "06-privacy-safe-linking", "Privacy-Safe Fan Data Linking")]
T = """<!DOCTYPE html>
<!-- © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Original design, code and text; see LICENSE. -->
<html lang="en-GB">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Match {no}: {title} · Fayek Jamee</title>
  <meta name="description" content="Match {no} of an independent football analytics season by Md Fayek Mubarrat Jamee: {title}.">
  <meta name="author" content="Md Fayek Mubarrat Jamee">
  <meta name="copyright" content="© 2026 Md Fayek Mubarrat Jamee. All rights reserved.">
  <meta name="theme-color" content="#040806">
  <link rel="icon" href="../assets/img/crest.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=Barlow:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/site.css?v=20261211a">
  <link rel="stylesheet" href="../assets/css/film.css?v=20261213a">
  <script data-goatcounter="https://fayekportfolio.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body data-id="{id}">
  <a class="skip" href="#report">Skip to the report</a>
  <header class="nav">
    <div class="wrap">
      <a class="crest-link" href="../" aria-label="Fayek Jamee, football analytics, home">
        <img class="crest" src="../assets/img/crest.svg" alt="">
        <span><b>Fayek Jamee</b><small>FOOTBALL ANALYTICS</small></span>
      </a>
      <button class="menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links">☰</button>
      <nav class="nav-links" id="nav-links" aria-label="Main">
        <a href="../#matchday">Matchday</a>
        <a href="../#season">Projects</a>
        <a href="../#lab">Analytics Lab</a>
        <a href="../#method">Methodology</a>
        <a href="../#about">About</a>
        <a href="../#contact">Contact</a>
      </nav>
    </div>
  </header>
  <main id="report"></main>
  <footer class="foot">
    <div class="wrap">
      <span>© 2026 Md Fayek Mubarrat Jamee. All rights reserved. The design, code, text, charts and games on this site are original work and may not be copied or republished without written permission; please credit and link back when citing a result. Independent football analytics research, not affiliated with the Premier League, the EFL or any club; club names are used descriptively.</span>
      <span><a href="mailto:fmubarrat@gmail.com">fmubarrat@gmail.com</a></span>
    </div>
  </footer>
  <script src="../data/season.js?v=20261211a"></script>
  <script src="../assets/js/charts.js?v=20261211a"></script>
  <script src="../assets/js/season.js?v=20261211a"></script>
  <script src="../assets/js/main.js?v=20261211a"></script>
  <script src="../assets/js/sound.js?v=20261211a"></script>
  <script src="../assets/js/card.js?v=20261213b"></script>
  <script src="../assets/js/detail.js?v=20261213a"></script>
  <script src="../assets/js/games.js?v=20261211a"></script>
</body>
</html>
"""
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "matches")
for i, no, slug, title in PAGES:
    open(os.path.join(here, slug + ".html"), "w", encoding="utf-8").write(T.format(id=i, no=no, title=title))
print("wrote", len(PAGES), "pages")
