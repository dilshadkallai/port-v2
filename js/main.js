/* The Edit — interactions. No dependencies. */
{
  // Fill these in once and every page picks them up.
  const LINKS = {
    email: "Dilshadkallaii@gmail.com",
    linkedin: "",  // "https://www.linkedin.com/in/..."
    resume: "",    // "assets/resume.pdf"
  };

  // The headline settles on "I make complicated things easier to understand."
  // and the pen then keeps changing one word. Keep these about as short as
  // "things"; leave only "things" in the list to stop the loop.
  const WORDS = ["things", "sites", "apps", "brands", "forms", "ideas"];

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const plural = (n) => `${n} word${n === 1 ? "" : "s"}`;

  /* ---------- Contact links ---------- */
  for (const a of $$("[data-link]")) {
    const value = LINKS[a.dataset.link];
    if (value) a.href = a.dataset.link === "email" ? `mailto:${value}` : value;
  }

  /* ---------- Mobile menu ---------- */
  const nav = $(".nav");
  const btn = $(".menu-btn");
  const setMenu = (open) => {
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open);
    btn.textContent = open ? "Close" : "Menu";
    document.body.style.overflow = open ? "hidden" : "";
  };
  btn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  $(".links").addEventListener("click", () => setMenu(false));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width: 721px)").addEventListener("change", () => setMenu(false));

  /* ---------- Red pen ----------
     Gives each <del> a duration by its length and a delay after the one
     before it, so one pen appears to travel through the sentence. */
  const pen = (el, total) => {
    const cuts = $$("del", el);
    const chars = cuts.reduce((n, d) => n + d.textContent.length, 0) || 1;
    let t = 0;
    for (const d of cuts) {
      const dur = (total * d.textContent.length) / chars;
      d.style.setProperty("--d", `${t.toFixed(3)}s`);
      d.style.setProperty("--t", `${dur.toFixed(3)}s`);
      t += dur;
    }
    $$(".note", el).forEach((n, i) => n.style.setProperty("--d", `${total + 0.05 + i * 0.25}s`));
  };

  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      seen.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -18% 0px" });

  for (const el of $$(".edit:not(.draft)")) {
    pen(el, Math.min(1.4, 0.3 + $$("del", el).reduce((n, d) => n + d.textContent.length, 0) / 90));
    seen.observe(el);
  }

  /* ---------- Hero: first draft, red pen, what's left ----------
     About three seconds. Scrolling hurries it along. */
  const swapWords = async (el) => {
    const slot = el.parentElement;
    let visible = true, held = false;
    const watch = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    watch.observe(slot);
    slot.addEventListener("pointerenter", () => { held = true; });
    slot.addEventListener("pointerleave", () => { held = false; });
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--ink").trim(), pale = css.getPropertyValue("--cut").trim();
    const ease = "cubic-bezier(.3,0,.2,1)";
    const play = (node, frames, duration, easing = "ease-out") =>
      node.animate(frames, { duration, easing, fill: "forwards" }).finished;
    // Widths are kept in em so they survive a window resize.
    const em = () => el.offsetWidth / parseFloat(getComputedStyle(el).fontSize);

    for (let i = 1; ; i = (i + 1) % WORDS.length) {
      await wait(1700);
      while (!visible || held || document.hidden) await wait(250); // rest on hover and offscreen
      // Strike it out...
      await play(el, [{ backgroundSize: "0 .05em", color: ink }, { backgroundSize: "100% .05em", color: pale }], 380, "cubic-bezier(.5,0,.2,1)");
      await wait(260);
      await play(el, [{ opacity: 1 }, { opacity: 0 }], 160);
      // ...and write the next one, while the rest of the line closes up around it.
      const from = em();
      el.textContent = WORDS[i];
      const to = em();
      slot.style.width = `${to}em`;
      slot.animate([{ width: `${from}em` }, { width: `${to}em` }], { duration: 420, easing: ease });
      const written = play(el, [{ clipPath: "inset(-30% 105% -30% -5%)" }, { clipPath: "inset(-30% -5% -30% -5%)" }], 520, ease);
      el.getAnimations().slice(0, -1).forEach((a) => a.cancel());
      await written;
      el.getAnimations().forEach((a) => a.cancel());
    }
  };

  const hero = $(".hero");
  if (hero && !calm) {
    const draft = $(".draft", hero);
    const final = $(".final", hero);
    let skip;
    const hurried = new Promise((r) => { skip = r; });
    const beat = (ms) => Promise.race([wait(ms), hurried]);
    addEventListener("scroll", () => scrollY > 24 && skip(), { passive: true });

    const run = async () => {
      await document.fonts.ready;
      pen(draft, 1.2);
      await beat(700);
      draft.classList.add("in");
      await beat(2300);

      // Move the surviving words from where they were to where they land.
      const words = $$(".draft [data-w]", hero);
      const from = words.map((w) => w.getBoundingClientRect());
      const stage = $(".stage", hero);
      const fromH = stage.offsetHeight;
      hero.classList.add("done");
      const toH = stage.offsetHeight;
      const opts = { duration: 850, easing: "cubic-bezier(.7,0,.15,1)", fill: "backwards" };
      $$(":scope > span", final).forEach((s, i) => {
        const to = s.getBoundingClientRect();
        const k = from[i].width / to.width;
        // Compare vertical centres: the two settings have different line heights.
        const dy = from[i].top + from[i].height / 2 - (to.top + (to.height * k) / 2);
        s.animate(
          [{ transform: `translate(${from[i].left - to.left}px, ${dy}px) scale(${k})` }, { transform: "none" }],
          { ...opts, delay: i * 35 },
        );
      });
      stage.animate([{ height: `${fromH}px` }, { height: `${toH}px` }], opts);
      // The cut words fade in place.
      const ghost = draft.cloneNode(true);
      $$("[data-w], .note", ghost).forEach((n) => (n.style.visibility = "hidden"));
      ghost.style.visibility = "visible";
      draft.after(ghost);
      await ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished;
      ghost.remove();
      await wait(800);
      if (WORDS.length > 1) swapWords($(".swap b", final));
    };
    run();
  } else if (hero) {
    hero.classList.add("done");
  }

  /* ---------- Paste your worst sentence ----------
     Four states, as drawn: empty, pasted, cutting, done. */
  const sheet = $(".sheet");
  if (sheet) {
    const input = $("textarea", sheet);
    const out = $(".edit", sheet);
    const button = $("#cut");
    const note = $("#count");
    const again = $("#again");
    const SAMPLE = input.value;
    let state = "cutting", words = [], timer;

    // Whole phrases that never earn their place.
    const PHRASES = [
      "at the end of the day", "at this point in time", "at your earliest convenience", "please do not hesitate to",
      "do not hesitate to", "don't hesitate to", "feel free to", "it is important to note that", "it's important to note that",
      "needless to say", "in order", "in today's fast-paced world", "in today's world", "in the world of", "when it comes to",
      "for all intents and purposes", "as a matter of fact", "the fact that", "with that being said", "that being said",
      "on a daily basis", "on a regular basis", "moving forward", "going forward", "and every", "first and foremost",
                  "are proud to", "are excited to",
      "am excited to", "are thrilled to", "am thrilled to", "are pleased to", "strive to",       "are here to", "a wide range of", "a wide variety of", "a variety of", "a number of", "a suite of", "the power of",
      "the process of", "are designed to", "that allows you to",
      "that enables you to", "that empowers you to", "that helps you", "touch base and", "circle back and", "reach out to",
      "take it to the next level", "to the next level", "like never before", "and much more", "and more", "and beyond",
      "out of the box", "end to end", "best in class", "state of the art", "one stop", "i think that", "i believe that",
      "we believe that", "just wanted to", "i just wanted to", "i wanted to", "kind of", "sort of", "a bit", "as well as",
    ];
    // Single words that only add volume.
    const FLUFF = new Set(`very really quite rather just actually basically literally simply truly totally absolutely
      innovative innovation seamless seamlessly robust holistic scalable dynamic agile strategic synergy synergies synergistic
      cutting-edge world-class next-generation next-gen leading premier premium bespoke curated artisanal unique exceptional
      unparalleled unprecedented unrivalled unrivaled unmatched revolutionary disruptive transformative transformational
      groundbreaking game-changing impactful meaningful powerful comprehensive extensive diverse vibrant exciting amazing awesome
      incredible outstanding extraordinary remarkable stunning beautiful elegant sophisticated intuitive compelling engaging
      immersive actionable optimal optimised optimized tailored personalised personalized customised customized integrated
      multidisciplinary proven trusted renowned respective various numerous overall key core crucial vital
      ecosystem ecosystems paradigm paradigms landscape journey journeys methodologies methodology stakeholders deliverables
      learnings value-add solutions offerings touchpoints verticals bandwidth thought-leadership excellence modern digital`.split(/\s+/));
    const KEEP_LY = new Set("only early family apply reply supply fly rely july italy daily weekly monthly yearly belly jelly bully rally ally tally assembly anomaly multiply comply imply".split(" "));
    const COMPOUND = /-(based|centric|driven|class|edge|generation|focused|oriented|powered|enabled|style|led|first|obsessed|seeking|minded|changing|leading|quality|end|friendly|ready|tech|touch|level|scale)$/;
    const JOIN = new Set(["and", "or", "&", "but", "yet"]);

    const bare = (w) => w.toLowerCase().replace(/’/g, "'").replace(/^[^a-z0-9&]+|[^a-z0-9&]+$/g, "");

    /** Returns [{ text, cut, n }] for each word. It mostly just removes. */
    const editSentence = (text) => {
      const words = text.trim().split(/\s+/).map((t) => ({ text: t, key: bare(t), cut: false }));
      const keys = words.map((w) => w.key);
      const ends = (w) => /[.!?;:]["”’)]?$/.test(w.text);

      for (const phrase of PHRASES) {
        const p = phrase.split(" ");
        for (let i = 0; i + p.length <= keys.length; i++) {
          if (p.every((k, j) => keys[i + j] === k) && !words.slice(i, i + p.length - 1).some(ends))
            for (let j = 0; j < p.length; j++) words[i + j].cut = true;
        }
      }
      for (const w of words) {
        const ly = /.{3,}ly$/.test(w.key) && !KEEP_LY.has(w.key);
        if (FLUFF.has(w.key) || ly || COMPOUND.test(w.key)) w.cut = true;
      }
      // "are committed to providing" → the pen writes "make"
      for (let i = 0; i + 3 < keys.length; i++) {
        if (/^(am|are|is) (passionate about|committed to|dedicated to) (delivering|providing|creating|offering|building)$/.test(keys.slice(i, i + 4).join(" "))) {
          for (let j = i; j < i + 4; j++) words[j].cut = true;
          words[i + 3].write = keys[i] === "is" ? "makes" : "make";
        }
      }
      // "leverage our methodologies to make" → "make"
      words.forEach((w, i) => {
        if (!/^(leverag|utili[sz]|harness)(e|es|ing)?$/.test(w.key)) return;
        const to = keys.slice(i, i + 7).indexOf("to");
        if (to > 0 && !words.slice(i, i + to).some(ends)) for (let j = i; j <= i + to; j++) words[j].cut = true;
      });
      // Joining words left with nothing to join.
      words.forEach((w, i) => {
        if (!JOIN.has(w.key) || w.cut) return;
        const prev = words[i - 1], next = words[i + 1];
        const tail = [];
        for (let j = i + 1; j < words.length; j++) { tail.push(words[j]); if (/[,.!?;:]/.test(words[j].text)) break; }
        if (!next || (prev && prev.cut) || tail.every((t) => t.cut) || (next.cut && words[i + 2]?.cut)) w.cut = true;
      });
      // Articles and prepositions stranded before a full stop or the end.
      for (let i = words.length - 1; i >= 0; i--) {
        const w = words[i];
        if (w.cut || !/^(a|an|the|of|for|with|in|to|our|your|their|its|by|through|via|from)$/.test(w.key)) continue;
        let j = i, hit = false;
        while (++j < words.length && words[j].cut) if (ends(words[j])) hit = true;
        if (j > i + 1 && (j === words.length || hit)) w.cut = true;
      }
      // Never cut everything: hand the last real word back.
      if (words.length && words.every((w) => w.cut)) words[words.length - 1].cut = false;
      // "an innovative tool" → "a tool"
      words.forEach((w, i) => {
        if (w.cut || !/^an?$/.test(w.key) || !words[i + 1]?.cut) return;
        const next = words.slice(i + 1).find((x) => !x.cut);
        if (!next) return;
        const vowel = /^[aeiou]/.test(next.key) && !/^(uni|use|usa|euro|one)/.test(next.key);
        if (vowel && w.key === "a") w.n = "add";
        if (!vowel && w.key === "an") w.n = "drop";
      });
      // Tidy the ends: a capital to start, the full stop back at the finish.
      const first = words.findIndex((w) => !w.cut);
      if (first > 0 && /^[A-Z]/.test(words[0].text) && /^[a-z]/.test(words[first].text)) words[first].cap = true;
      const last = words.findLastIndex((w) => !w.cut);
      const stop = words.at(-1).text.match(/[.!?]$/);
      if (last < words.length - 1 && stop) { words[last].text = words[last].text.replace(/[,;:]$/, ""); words[last].stop = stop[0]; }
      return words;
    };

    const render = () => {
      out.replaceChildren();
      const add = (tag, text) => { const el = document.createElement(tag); el.textContent = text; out.append(el); };
      let run = [];
      const flush = () => { if (run.length) add("del", run.join(" ")); run = []; };
      words.forEach((w, i) => {
        if (w.cut) {
          if (!run.length && i) out.append(" ");
          run.push(w.text);
          if (w.write) { flush(); out.append(" "); add("ins", w.write); }
          return;
        }
        flush();
        if (i) out.append(" ");
        if (w.n === "drop") { out.append(w.text.slice(0, -1)); add("del", w.text.slice(-1)); return; }
        if (w.cap) add("ins", w.text[0].toUpperCase());
        out.append(w.cap ? w.text.slice(1) : w.text);
        if (w.n === "add") add("ins", "n");
        if (w.stop) add("ins", w.stop);
      });
      flush();
    };

    const result = () => words.filter((w) => !w.cut || w.write).map((w) => {
      if (w.write) return w.write;
      let t = w.n === "drop" ? w.text.slice(0, -1) : w.text;
      if (w.cap) t = t[0].toUpperCase() + t.slice(1);
      return t + (w.n === "add" ? "n" : "") + (w.stop || "");
    }).join(" ");

    const analyse = () => {
      const text = input.value.trim();
      words = text === SAMPLE.trim()
        ? text.split(/\s+/).map((t) => ({ text: t, cut: !["We", "make", "pizza."].includes(t) }))
        : editSentence(text);
    };
    const kept = () => words.filter((w) => !w.cut || w.write).length;

    const say = () => {
      const n = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
      if (state === "editing") note.textContent = n ? `${plural(n)}. Ready when you are.` : "Nothing is saved or sent.";
      if (state === "cutting") note.textContent = `Cutting: ${plural(words.length - kept())} can go.`;
      if (state === "done") note.textContent = `${plural(words.length)} in, ${plural(kept())} out.`;
      button.textContent = state === "done" ? "Copy it" : "Cut it";
      again.hidden = state !== "done";
      sheet.classList.toggle("editing", state === "editing");
    };

    const edit = () => {
      clearTimeout(timer);
      state = "editing";
      out.classList.remove("go");
      out.textContent = `${input.value}\u200b`; // hidden, but it keeps the box as tall as the text
      say();
    };

    const finish = async () => {
      clearTimeout(timer);
      state = "done";
      out.classList.add("in", "go");
      say();
      await wait(calm ? 0 : 260);
      if (state !== "done") return;
      out.classList.remove("go");
      out.textContent = result();
    };

    const cut = () => {
      if (!input.value.trim()) { input.focus(); return; }
      analyse();
      render();
      state = "cutting";
      input.blur();
      const time = Math.min(1.4, 0.25 + (words.length - kept()) * 0.07);
      out.classList.remove("in", "go");
      pen(out, time);
      out.getBoundingClientRect(); // start the strike from zero
      out.classList.add("in");
      say();
      timer = setTimeout(finish, words.length === kept() ? 200 : time * 1000 + 700);
    };

    analyse();
    say();
    input.addEventListener("focus", () => { if (state !== "editing") { edit(); input.select(); } });
    input.addEventListener("input", edit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); cut(); } });
    sheet.addEventListener("click", () => input.focus());
    again.addEventListener("click", () => { input.value = ""; edit(); input.focus(); });
    button.addEventListener("click", async () => {
      if (state === "editing") cut();
      else if (state === "cutting") finish();
      else {
        try { await navigator.clipboard.writeText(result()); note.textContent = "Copied."; }
        catch { note.textContent = "Your browser blocked copying. Select the sentence instead."; out.style.pointerEvents = "auto"; }
      }
    });
  }

  /* ---------- Contact form ----------
     Nothing is sent from here: it writes an email in the visitor's own app. */
  const form = $("#contact-form");
  if (form) {
    const write = $("#write"), ready = $("#ready");
    const problem = form.elements.problem, err = $("#problem-error");
    const check = () => {
      const bad = !problem.value.trim();
      problem.setAttribute("aria-invalid", bad);
      err.hidden = !bad;
      return !bad;
    };
    problem.addEventListener("input", () => { if (!err.hidden) check(); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!check()) { problem.focus(); return; }
      const name = form.elements.name.value.trim(), city = form.elements.city.value.trim();
      const who = [name, city].filter(Boolean).join(", ");
      const subject = who ? `Hello from ${who}` : "Hello";
      const body = [problem.value.trim(), who].filter(Boolean).join("\n\n");
      location.href = `mailto:${LINKS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      write.hidden = true;
      ready.hidden = false;
      scrollTo({ top: 0, behavior: "instant" });
      $("h1", ready).focus({ preventScroll: true });
    });
    $("#change").addEventListener("click", () => {
      ready.hidden = true;
      write.hidden = false;
      problem.focus();
    });
  }
}
