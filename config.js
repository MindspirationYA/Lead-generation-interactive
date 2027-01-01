/* =====================================================================
   INTERACTIVE CLIENT ACQUISITION  |  Coach config
   Coach: Mindspiration (Yassi)

   Everything a person reads lives in this one file. The engine
   (index.html) never needs editing to change wording. Rules of the file:
   - No em dashes in anything a person will read.
   - Scores are always 0 to 100 inside rules.
   - A pattern is a pattern, never a grade. Never judge the person.
   - German nouns keep their capital letter, so {low} is never lowercased.
   ===================================================================== */
window.ICA = {

  lang: "de",

  coach: {
    slug: "mindspiration",            // must match COACH_SLUG on Netlify
    name: "Mindspiration",
    owner: "Yassi",
    logo: "",                          // empty = the name shows as a wordmark. Later: "assets/logo.png"
    programLine: "Ich begleite Frauen dabei, Halt in sich selbst zu finden und ihrem Leben eine neue Richtung zu geben. Wenn du dich in deinem Ergebnis wiedererkannt hast, lass uns gemeinsam weitergehen."
  },

  defaultAssessment: "check-in",       // what the bare site address opens
  linkBetweenAssessments: false,

  /* ---------- Every button and small label in the engine ---------- */
  ui: {
    questions: "Fragen",
    privateNote: "Nur für dich",
    start: "Los geht’s",
    resume: "Weitermachen, wo du warst",
    restart: "Neu beginnen",
    back: "← Zurück",
    of: "von",
    next: "Weiter",
    almost: "Fast geschafft",
    allAnswered: "Alle {n} Fragen beantwortet",
    optional: "optional",
    choose: "Bitte wählen",
    errEmail: "Diese E-Mail-Adresse sieht nicht ganz richtig aus.",
    errTel: "Bitte mit Ländervorwahl, zum Beispiel +49.",
    errRequired: "Das brauchen wir kurz von dir.",
    wait: "Einen Moment",
    hello: "{name}, das zeigen deine Antworten.",
    overall: "Gesamt",
    whyPattern: "Dein Muster: {name}",
    whyLowest: "Dein Bereich mit dem meisten Potenzial: {label}",
    whyKeep: "{label} stark halten",
    whyNext: "Als Nächstes: {label}",
    copy: "Ergebnis kopieren",
    retake: "Noch einmal machen",
    copied: "Ergebnis kopiert",
    copyFail: "Kopieren ist hier leider nicht möglich",
    copyText: "Mein Ergebnis bei „{title}“: {name}.",
    copySteps: "Meine Schritte für diese Woche:"
  },

  /* ---------- Lead capture (between the last question and the results) ---------- */
  gate: {
    heading: "Dein Ergebnis ist fertig.",
    body: "Trag deinen Vornamen und deine E-Mail-Adresse ein. Auf der nächsten Seite siehst du dein Muster, deine vier Bereiche und drei kleine Schritte für diese Woche.",
    fields: [
      { key: "name",     label: "Vorname",            type: "text",  required: true,  autocomplete: "given-name" },
      { key: "email",    label: "E-Mail-Adresse",     type: "email", required: true,  autocomplete: "email" },
      { key: "whatsapp", label: "WhatsApp-Nummer",    type: "tel",   required: false, autocomplete: "tel", hint: "Mit Ländervorwahl, zum Beispiel +49 170 1234567." }
    ],
    /* Consent checkbox. Must be ticked before results show. {link} becomes the privacy link. */
    consentCheckbox: true,
    consent: "Ich bin einverstanden, dass Mindspiration meine Angaben und Antworten speichert, um mir mein Ergebnis zu zeigen und mich dazu per E-Mail oder WhatsApp zu kontaktieren. Ich kann das jederzeit widerrufen. Mehr dazu in der {link}.",
    consentLinkText: "Datenschutzerklärung",
    consentUrl: "https://www.mindspiration.co/datenschutz",
    consentError: "Bitte bestätige kurz dein Einverständnis.",
    button: "Mein Ergebnis zeigen",
    note: "Deine Angaben werden nicht weitergegeben oder verkauft."
  },

  /* ---------- Offers at the bottom of every results page ----------
     enabled:false hides one. An empty url hides one too.
     Above the offers, the results page shows the invitation of the person's pattern (patterns.X.invite). */
  offers: {
    heading: "Wie es weitergehen kann",
    items: [
      { id: "call", enabled: true, title: "Kostenloser Wegweiser-Call",
        body: "Wir schauen uns gemeinsam dein Ergebnis an und klären, was dir jetzt wirklich hilft. Kostenlos und unverbindlich.",
        button: "Wegweiser-Call buchen", url: "https://calendly.com/yaaaaaassi/wegweiser-call" }
    ]
  },

  assessments: {

    /* =================================================================
       CHECK-IN: WAS HÄLT DICH GERADE ZURÜCK?
       Four patterns: Die Starke, Die Fürsorgliche, Die Funktionierende,
       Die Festhaltende. They started in Yassi's Advent calendar (door 9)
       and are sharpened with her three personas.
       Eight scenario questions decide the pattern (most picks wins).
       An answer marked null counts for no pattern.
       If two or more patterns are level, one extra question (tie) decides.
       Eight statements score four areas from 0 to 100.
       ================================================================= */
    "check-in": {
      id: "check-in",
      storageVersion: "v2",              // raise this when the questions change, so old saved answers are dropped
      title: "Was hält dich gerade zurück?",
      subtitle: "Ein kurzer, ehrlicher Check-in für Frauen, die ihr Leben verändern wollen.",
      lede: "Beantworte 16 Fragen. Am Ende siehst du dein Muster und deine vier Bereiche: Selbstwert, Grenzen, Energie und Richtung. Dazu bekommst du drei kleine Schritte für diese Woche.",
      minutes: "Etwa 5 Minuten",
      privacy: "Ein Werkzeug zur Selbstreflexion, keine Diagnose.",

      patternKicker: "Dein Muster",
      overall: false,                    // no overall score: this is a pattern, not a grade
      lowestOrder: ["selbstwert", "grenzen", "energie", "richtung"],
      patternOrder: ["S", "F", "U", "H"],   // only used if the extra question was skipped

      /* Extra question, shown only when two or more patterns are level. Only the sentences of those patterns appear. */
      tie: {
        part: "Eine letzte Frage",
        q: "Welcher Satz trifft dich gerade am meisten?",
        hint: "Wähl den Satz, der gerade am stärksten zu dir passt.",
        opts: { S: "Ich muss es allein schaffen.", F: "Ich will niemanden enttäuschen.", U: "Ich funktioniere nur noch.", H: "Ein Teil von mir ist noch bei dem, was war." }
      },

      patterns: {
        S: { name: "Die Starke", tag: "Du trägst alles. Meistens allein.",
          body: "Du bist die, auf die sich alle verlassen können. Du regelst, organisierst und hältst durch, auch wenn es dir selbst nicht gut geht. Nach außen wirkt es leicht. Wie viel es dich kostet, sieht kaum jemand.",
          gave: "Du kannst dich auf dich verlassen. Das hat dich durch vieles getragen.",
          cost: "Niemand weiß, wie es dir wirklich geht. Du weißt, was du kannst, aber nicht mehr, was du brauchst.",
          sign: "„Alles gut“ ist deine Standardantwort. Hilfe anzunehmen fühlt sich wie Schwäche an.",
          sentence: "Du darfst dich auch mal halten lassen.",
          footLabel: "Was dieses Muster schützt", foot: "Meist dein Bedürfnis nach Sicherheit: Wenn du alles selbst machst, kann dich niemand enttäuschen.",
          action: "Bitte diese Woche eine Person um eine Kleinigkeit, die du sonst selbst erledigen würdest. Nimm die Hilfe an, ohne dich dafür zu rechtfertigen.",
          invite: "Du musst das hier nicht auch noch allein sortieren.",
          inviteBody: "Lass uns gemeinsam dein Ergebnis anschauen und herausfinden, was du brauchst, damit du nicht mehr alles allein tragen musst.",
          video: "", pdf: "" },
        F: { name: "Die Fürsorgliche", tag: "Für alle da. Nur nicht für dich.",
          body: "Du spürst sofort, was andere brauchen. Du gibst es ihnen gern und sagst selten Nein, weil du niemanden enttäuschen willst. Wenn dich jemand fragt, was du selbst brauchst, hast du oft keine Antwort darauf.",
          gave: "Menschen fühlen sich bei dir gesehen. Du bist die, die auffängt.",
          cost: "Deine Energie fließt zu anderen. Am Ende des Tages bleibt für dich nichts übrig.",
          sign: "Du sagst Ja und merkst erst später, dass du Nein gemeint hast.",
          sentence: "Heute darfst du zuerst bei dir nachfragen.",
          footLabel: "Was dieses Muster schützt", foot: "Meist dein Bedürfnis nach Verbindung: Wenn alle zufrieden sind, fühlst du dich sicher und gemocht.",
          action: "Frag dich diese Woche vor jedem Ja: Will ich das wirklich? Sag mindestens einmal Nein, ohne es zu erklären.",
          invite: "Ein Gespräch, in dem es einmal nur um dich geht.",
          inviteBody: "Lass uns gemeinsam dein Ergebnis anschauen und daran arbeiten, dass du für andere da sein kannst, aber zuerst für dich selbst.",
          video: "", pdf: "" },
        U: { name: "Die Funktionierende", tag: "Hauptsache, es läuft. Wie es dir geht, kommt später.",
          body: "Von außen läuft alles. Du stehst auf, erledigst, machst weiter. Von innen fühlt es sich an, als würdest du dein Leben abarbeiten, statt es zu leben. Was du fühlst, schiebst du auf später.",
          gave: "Du hast weitergemacht, als es schwer war. Das hat dich getragen.",
          cost: "Du spürst dich kaum noch. Die Tage gleichen sich und du bist nicht richtig Teil davon.",
          sign: "Auf die Frage „Wie geht es dir?“ hast du selbst keine genaue Antwort.",
          sentence: "Du darfst langsamer werden. Es geht trotzdem weiter.",
          footLabel: "Was dieses Muster schützt", foot: "Meist dein Bedürfnis nach Kontrolle: Solange alles läuft, musst du nicht spüren, was gerade schwer ist.",
          action: "Stell dir diese Woche dreimal am Tag einen Wecker und frag dich: Wie geht es mir gerade wirklich? Schreib ein Wort dazu auf. Wenn es kein gutes ist, frag dich als Nächstes: Was würde mir jetzt guttun?",
          invite: "Nimm dir 30 Minuten für dich und schau, wie es dir wirklich geht. Diesmal nicht allein.",
          inviteBody: "Lass uns gemeinsam dein Ergebnis anschauen und herausfinden, wie du wieder spürst, was du willst und was dir guttut.",
          video: "", pdf: "" },
        H: { name: "Die Festhaltende", tag: "Ein Teil von dir ist noch bei dem, was war.",
          body: "Etwas ist zu Ende gegangen: eine Beziehung, ein Job, eine Zeit in deinem Leben. Deine Gedanken kreisen um das, was war, oder um das, was hätte sein können. Für das Jetzt und für das, was kommt, bleibt wenig Platz.",
          gave: "Du kannst dich tief verbinden. Was dir wichtig ist, gibst du nicht leichtfertig auf.",
          cost: "Du lebst mehr im Gestern als im Heute. Eine eigene Zukunft kannst du dir gerade schwer vorstellen.",
          sign: "Wenn es still wird, bist du mit den Gedanken bei früher. Deshalb lenkst du dich lieber ab.",
          sentence: "Du musst die Erinnerungen nicht wegwerfen. Du darfst sie leiser stellen.",
          footLabel: "Was dieses Muster schützt", foot: "Meist dein Bedürfnis nach Halt: Das Bekannte fühlt sich sicherer an als das Neue, auch wenn es wehtut.",
          action: "Schreib diese Woche einen Brief an das, was war. Du musst ihn nicht abschicken. Beende ihn mit einem Satz darüber, was du dir jetzt für dich wünschst.",
          invite: "Lass uns anschauen, was war, damit wieder Platz für dich entsteht.",
          inviteBody: "Wir schauen uns gemeinsam dein Ergebnis an und finden einen Weg, wie du mit dem Vergangenen Frieden schließt und wieder nach vorn schaust.",
          video: "", pdf: "" }
      },

      dimensions: {
        selbstwert: { label: "Selbstwert", sub: "Wie du über dich selbst denkst", group: "bereiche",
          why: "Wenn du an deinem Wert zweifelst, machst du dich klein, damit andere bleiben.",
          action: "Schreib dir diese Woche jeden Abend eine Sache auf, die du heute gut gemacht hast. Kleine Dinge zählen auch.",
          notes: { high: "Du weißt, was du wert bist, auch an schweren Tagen.", mid: "Meistens glaubst du an dich, aber Kritik trifft dich schnell.", low: "Gerade hängt dein Wert stark davon ab, wie andere dich sehen." } },
        grenzen: { label: "Grenzen", sub: "Wie gut du Nein sagen kannst", group: "bereiche",
          why: "Ohne klare Grenzen geben andere den Takt vor und du bleibst auf der Strecke.",
          action: "Such dir diese Woche eine Situation aus, in der du sonst sofort Ja sagst. Antworte stattdessen: Ich überlege es mir und melde mich.",
          notes: { high: "Du sagst Nein, wenn du Nein meinst.", mid: "Manchmal gelingt dir ein Nein, oft mit schlechtem Gewissen.", low: "Ein Nein fühlt sich für dich gerade kaum möglich an." } },
        energie: { label: "Energie", sub: "Wie viel Kraft dir gerade bleibt", group: "bereiche",
          why: "Wenn dein Akku leer ist, fühlt sich jede Veränderung doppelt so schwer an.",
          action: "Plane diese Woche zwei feste Pausen von 20 Minuten nur für dich ein, mit dem Handy in einem anderen Raum.",
          notes: { high: "Du hast gerade genug Kraft für dich und dein Leben.", mid: "An manchen Tagen reicht die Kraft, an anderen nicht.", low: "Du läufst gerade auf Reserve." } },
        richtung: { label: "Richtung", sub: "Wie klar du weißt, wohin du willst", group: "bereiche",
          why: "Ohne Richtung fühlt sich jeder Tag gleich an und Veränderung bleibt ein Wunsch.",
          action: "Nimm dir diese Woche 15 Minuten und beende diesen Satz: In einem Jahr möchte ich mich ... fühlen. Schreib einen ersten kleinen Schritt dazu.",
          notes: { high: "Du kennst deine Richtung und gehst los.", mid: "Du ahnst, was du willst, aber der Weg ist noch unklar.", low: "Gerade fühlt sich die Zukunft eher leer oder verschwommen an." } }
      },

      groups: [
        { id: "bereiche", title: "Deine vier Bereiche", leadLowest: "Im Bereich {low} würde schon ein kleiner Schritt einen großen Unterschied machen.",
          labels: { high: "Gibt dir Halt", mid: "Schwankt noch", low: "Braucht deine Aufmerksamkeit" }, thresholds: [70, 45], lowestFrom: true }
      ],

      /* Priority rules for action two, checked in order. The first that fits wins. */
      rules: [
        { dim: "energie", when: s => s.dims.energie <= 40 && s.dims.grenzen <= 45, why: "Deine Energie und deine Grenzen",
          action: "Schau in deinen Kalender und streich diese Woche eine Verpflichtung, die dir Kraft nimmt. Wenn du sie nicht streichen kannst, kürze sie." },
        { dim: "selbstwert", when: s => s.dims.selbstwert <= 35, why: "Dein Selbstwert braucht gerade Pflege",
          action: "Sag dir diese Woche jeden Morgen einen Satz, den du einer guten Freundin sagen würdest. Laut, auch wenn es sich am Anfang komisch anfühlt." }
      ],

      scenarioHint: "Wähl die Antwort, die deiner ersten Reaktion am nächsten kommt, nicht die, die du dir wünschst.",
      scaleLead: "Wie sehr stimmt dieser Satz für dich?",
      scaleHint: "1 heißt: trifft gar nicht zu. 5 heißt: trifft voll zu.",
      scaleEnds: ["Trifft gar nicht zu", "Trifft voll zu"],

      /* In a scenario, the second value says which pattern the answer counts for. null counts for none. */
      questions: [
        { type: "scenario", part: "Wie du reagierst", q: "Eine Freundin bittet dich spontan, ihr am Wochenende beim Umzug zu helfen. Du bist eigentlich völlig erschöpft. Was tust du?",
          opts: [["Ich sage zu und nehme am besten gleich die Organisation in die Hand.", "S"], ["Ich sage zu, weil ich sie nicht enttäuschen will.", "F"], ["Ich sage zu, ohne groß darüber nachzudenken.", "U"], ["Ich sage zu, um auf andere Gedanken zu kommen.", "H"], ["Ich sage ab, auch wenn es mir schwerfällt.", null], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Selbstwert", key: "selbstwert", q: "Ich mag die Frau, die ich gerade bin." },
        { type: "scenario", part: "Wie du reagierst", q: "Ein Abend, an dem nichts geplant ist. Was passiert meistens?",
          opts: [["Ich erledige endlich die Dinge, die liegen geblieben sind.", "S"], ["Ich melde mich bei anderen und frage, wie es ihnen geht.", "F"], ["Ich scrolle oder schaue Serien, bis ich müde genug zum Schlafen bin.", "U"], ["Ich fühle mich unwohl, weil ich allein bin.", "H"], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Grenzen", key: "grenzen", q: "Ich kann Nein sagen, ohne mich danach schlecht zu fühlen." },
        { type: "scenario", part: "Wie du reagierst", q: "Jemand fragt dich: „Wie geht es dir wirklich?“ Was passiert dann in dir?",
          opts: [["Ich sage „Alles gut“, obwohl es nicht stimmt.", "S"], ["Ich frage schnell zurück, wie es der anderen Person geht.", "F"], ["Ich merke, dass ich die Antwort selbst nicht genau weiß.", "U"], ["Ich verliere mich in Gedanken an das, was mal war.", "H"], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Energie", key: "energie", q: "Am Ende des Tages habe ich noch Kraft für mich selbst." },
        { type: "scenario", part: "Wie du reagierst", q: "Etwas geht schief, das dir wichtig war. Was machst du zuerst?",
          opts: [["Ich löse es allein, am besten bevor es jemand merkt.", "S"], ["Ich frage mich, ob ich jemanden enttäuscht habe.", "F"], ["Ich mache einfach weiter, als wäre nichts gewesen.", "U"], ["Ich spiele immer wieder durch, was ich hätte anders machen können.", "H"], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Richtung", key: "richtung", q: "Ich weiß, wie sich mein Leben in einem Jahr anfühlen soll." },
        { type: "scenario", part: "Wie du reagierst", q: "Du hast einen ganzen Tag nur für dich. Was fühlst du zuerst?",
          opts: [["Unruhe. Ich kann schwer einfach nichts tun.", "S"], ["Ungewohnt. Meine freie Zeit ist sonst für andere da.", "F"], ["Leere. Ich weiß gar nicht mehr genau, was mir Freude macht.", "U"], ["Sehnsucht nach einem Menschen oder einer Zeit, die vorbei ist.", "H"], ["Vorfreude. Ich weiß, was ich mit dem Tag mache.", null], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Selbstwert", key: "selbstwert", q: "Ich fühle mich wertvoll, auch wenn sich jemand von mir abwendet." },
        { type: "scenario", part: "Wie du reagierst", q: "Du stehst vor einer Entscheidung, die nur dich betrifft. Was passiert?",
          opts: [["Ich entscheide schnell und allein. Rat hole ich mir nicht.", "S"], ["Ich überlege zuerst, was die anderen davon halten.", "F"], ["Ich schiebe sie auf, bis ich sie wirklich treffen muss.", "U"], ["Ich bleibe bei dem, was ich kenne, weil es mir Sicherheit gibt.", "H"], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Grenzen", key: "grenzen", q: "Ich nehme mir Zeit für mich, auch wenn andere gerade etwas von mir wollen." },
        { type: "scenario", part: "Wie du reagierst", q: "Es ist Sonntagabend. Was geht dir durch den Kopf?",
          opts: [["Die Liste für die Woche. Ich plane schon alles durch.", "S"], ["Wem ich diese Woche etwas versprochen habe.", "F"], ["Nichts Besonderes. Die nächste Woche wird wie die letzte.", "U"], ["Wie mein Leben früher war und was sich seitdem verändert hat.", "H"], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Energie", key: "energie", q: "Es gibt Dinge in meinem Alltag, die mir Kraft geben." },
        { type: "scenario", part: "Wie du reagierst", q: "Wenn du an die nächsten Monate denkst, welcher Gedanke kommt zuerst?",
          opts: [["Ich schaffe das allein.", "S"], ["Ich will für die Menschen da sein, die mir wichtig sind.", "F"], ["So weit denke ich gerade nicht. Erst mal den Alltag schaffen.", "U"], ["Ich wünschte, manches wäre wieder so wie früher.", "H"], ["Neugier. Ich habe Lust auf das, was kommt.", null], ["Nichts davon trifft es.", null]] },
        { type: "scale", part: "Richtung", key: "richtung", q: "Bei Entscheidungen weiß ich, was ich will." }
      ],

      results: {
        inviteEarly: true,                 // shows the call invitation a second time, right under the pattern
        patternTitle: "Dein Muster im Alltag",
        gaveLabel: "Was es dir gegeben hat",
        costLabel: "Was es dich kostet",
        signLabel: "Woran du es erkennst",
        actionsTitle: "Drei kleine Schritte für diese Woche",
        actionsLead: "Bewusst klein gehalten. Such dir einen aus oder mach alle drei.",
        note: "Veränderung beginnt selten mit dem großen Wurf. Sie beginnt mit einem ehrlichen Blick auf dich selbst. Den hast du gerade gemacht.",
        care: "Wenn beim Beantworten etwas Schweres hochgekommen ist, bleib damit nicht allein. Sprich mit einem Menschen, dem du vertraust, oder hol dir professionelle Unterstützung.",
        videoTitle: "Eine Nachricht von mir zu deinem Muster",
        pdfTitle: "Dein Begleiter zum Mitnehmen",
        pdfBody: "Damit du dich besser kennenlernst und weißt, was deine nächsten Schritte sind. Nur für dich erstellt, mit einer Übung, die dir weiterhilft.",
        pdfButton: "Als PDF herunterladen",
        pdfWait: "Einen Moment",
        pdfDone: "Dein PDF findest du in deinen Downloads.",
        pdfFail: "Das PDF geht hier leider nicht. Kopier dir dein Ergebnis einfach als Text."
      },

      /* The personal PDF (3 pages). It is built in the visitor's browser from her own result. */
      pdf: {
        file: "mein-check-in.pdf",
        footer: "mindspiration.co",
        kicker: "Dein Check-in",
        kickerName: "Dein Check-in, {name}",
        nameLine: "{name},",               // shown above the pattern name on page 1, so it reads: Anna, Die Fürsorgliche
        page1: "Wer du gerade bist",
        areasTitle: "Wo du gerade stehst",
        page2: "Eine kleine Übung für dich",
        page3: "Was du jetzt tun kannst",
        sentenceLabel: "Ein Satz für dich",
        anchorTitle: "Dein Anker",
        anchorLead: "Manchmal verlierst du im Alltag aus den Augen, was dir guttut. Beantworte drei kurze Fragen. Daraus entsteht dein Anker: eine Frage, die du dir stellen kannst, wenn du vor einer Entscheidung stehst.",
        anchorQuestions: [
          { q: "1. Was hat mir in letzter Zeit gutgetan?", hint: "Zum Beispiel: Zeit allein, Zeit mit Menschen, Bewegung, Natur, Schlaf, etwas Kreatives" },
          { q: "2. Wovon möchte ich weniger?", hint: "Zum Beispiel: Druck, Grübeln, Vergleichen, Funktionieren, Erwartungen, Angst" },
          { q: "3. Wovon möchte ich mehr?", hint: "Zum Beispiel: Ruhe, Mut, Freude, Klarheit, Nähe, Freiheit" }
        ],
        anchorIntro: "Wenn du vor einer Entscheidung stehst, frag dich:",
        /* two lines, each ends in a blank to write on. The small text under the blank says which answer goes there. */
        anchorSentence: [["Bringt mich das näher an mehr", "deine Antwort auf Frage 3"], ["oder zurück zu mehr", "deine Antwort auf Frage 2"]],
        anchorTip: "Und wenn du einmal nicht weißt, was du brauchst: Gönn dir mehr von dem, was dir gutgetan hat (Frage 1).",
        when: "Wann mache ich das?",
        callTitle: "Kostenloser Wegweiser-Call",
        callBody: "Wir schauen uns gemeinsam dein Ergebnis an und klären, was dir jetzt wirklich hilft. Kostenlos und unverbindlich.",
        callNote: "Kostenlos und unverbindlich.",
        callButton: "Kostenlosen Wegweiser-Call buchen",
        greeting: ["Fühl dich gedrückt,", "deine Yassi"]
      }
    }
  }
};
