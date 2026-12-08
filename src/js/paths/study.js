// paths/study.js — "How to Study": the first step of the main route.
// Learning how to learn makes every other path faster. Based on learning research
// (retrieval practice, spacing, the Feynman technique, interleaving, worked examples).

export const STUDY_PATH = {
  id: "study", title: "How to Study", icon: "◎", color: "#c084fc", es: "Cómo estudiar",
  goal: "Learn how your memory works and the study techniques that actually work — then use them in every path.",
  skills: ["Use active recall instead of re-reading", "Plan reviews with spaced repetition", "Explain any term in your own words (Feynman)", "Mix topics and learn from worked examples"],
  project: "A one-week study plan for a real school exam, using active recall, spacing and the Feynman technique — and a short note on how it went.",
  sell: "Not a service — a superpower: it makes everything else you learn faster and longer-lasting.",
  units: [{
    id: "study-u1", title: "Learning how to learn", es: "Aprender a aprender",
    lessons: [
      {
        id: "study-1-1", title: "Active recall and spacing", es: "Recuerdo activo y repaso espaciado", subject: "Other", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Re-reading feels good — and doesn't work well", body: "Reading your notes again feels easy, so it feels like learning. But your brain learns most when it has to **pull information out** of memory.\n\n**Active recall** means testing yourself: close the book and try to answer, explain or write what you remember. Then check.", es: "Releer se siente bien pero sirve poco. El recuerdo activo (ponerte a prueba) es lo que más fija la memoria." },
          { type: "choice", q: "Which is **active recall**?", options: ["Reading the chapter three times", "Highlighting the important lines", "Closing the notebook and writing what you remember", "Watching the same video again"], answer: 2, why: "Only this one makes you **retrieve** the information. The others are passive." },
          { type: "learn", title: "The forgetting curve", body: "Without review, you forget most of a new topic in a few days. Each time you review **just before forgetting**, the memory lasts longer: 1 day → 3 days → a week → a month.\n\nThat's **spaced repetition** — exactly what StudyLab's flashcards do for you.", es: "Si repasas justo antes de olvidar, el recuerdo dura cada vez más. Eso es repetición espaciada." },
          { type: "order", q: "Order these reviews from first to last (spaced repetition).", items: ["Learn the topic", "Review the next day", "Review 3 days later", "Review a week later", "Review a month later"], why: "Each gap is longer than the last one." },
          { type: "choice", q: "Your exam is in 10 days. What works best?", options: ["Study 5 hours the night before", "Study 30 minutes on several days, testing yourself each time", "Read the notes once today", "Only do the homework"], answer: 1, why: "Same total time, but **spaced** and **active** — much better memory than cramming." },
        ],
        terms: [
          { term: "active recall", definition: "Studying by testing yourself — trying to remember before looking at the answer.", translation: "recuerdo activo", example: "Flashcards are a form of active recall." },
          { term: "spaced repetition", definition: "Reviewing at growing intervals, right before you would forget.", translation: "repetición espaciada", example: "Spaced repetition made the vocabulary stick." },
          { term: "forgetting curve", definition: "How fast memory fades over time when you don't review.", translation: "curva del olvido", example: "Reviewing on day 2 flattens the forgetting curve." },
        ],
      },
      {
        id: "study-1-2", title: "The Feynman technique", es: "La técnica Feynman", subject: "Other", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "If you can't explain it simply…", body: "The physicist Richard Feynman used a simple test: **explain the idea in plain words, as if to a 12-year-old**. Where you get stuck or use words you can't explain, there's a gap in your understanding. Go back, study that part, and explain again.\n\nThat's why every term in the Tech Dictionary has *Explain it in your own words*.", es: "Explica la idea con palabras simples. Donde te trabas, ahí está lo que no entiendes." },
          { type: "order", q: "Order the steps of the Feynman technique.", items: ["Choose a concept", "Explain it in simple words, as to a child", "Find where you got stuck", "Study that part again", "Explain it again, simpler"], why: "It's a loop: explain → find gaps → fill them → explain again." },
          { type: "choice", q: "Which explanation of **localhost** shows real understanding?", options: ["Localhost is the loopback interface 127.0.0.1.", "Localhost is your own computer acting as a server, so you can test a website before publishing it.", "Localhost is a type of internet.", "Localhost is localhost."], answer: 1, why: "It uses simple words and says **what** it is and **what it's for**. The first is correct but only repeats technical words." },
          { type: "type", q: "Feynman's test: explain it as if to a child of what age? (a number)", answers: ["12", "twelve"], placeholder: "age…", why: "The usual version says a 12-year-old: no jargon allowed." },
        ],
        terms: [
          { term: "Feynman technique", definition: "Learning by explaining an idea in simple words and fixing the parts you can't explain.", translation: "técnica Feynman", example: "Use the Feynman technique with every new term." },
          { term: "jargon", definition: "Special technical words that people outside the field don't understand.", translation: "jerga técnica", example: "Explain it without jargon." },
        ],
      },
      {
        id: "study-1-3", title: "Mixing topics and worked examples", es: "Mezclar temas y ejemplos resueltos", subject: "Other", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Interleaving", body: "Practicing one type of problem 20 times in a row feels fast, but in the exam problems come **mixed**. **Interleaving** — mixing different types — is harder at first, but teaches you to recognize **which method** each problem needs.\n\nStudyLab's *Mixed practice* in Math does this for you.", es: "Mezclar tipos de problemas es más difícil al principio, pero enseña a reconocer qué método usar." },
          { type: "learn", title: "Worked examples", body: "When a topic is new, **study a solved example step by step** before trying alone. Then complete an example where only the last step is missing. Then solve on your own.\n\nThis is how every Math topic in StudyLab is built: example → complete → practice.", es: "Con un tema nuevo: estudia un ejemplo resuelto, completa uno, y luego resuelve solo." },
          { type: "match", q: "Match each technique with what it does.", pairs: [["active recall", "pulls information out of memory"], ["spaced repetition", "reviews right before you forget"], ["interleaving", "mixes different types of problems"], ["worked example", "shows a solution step by step"]] },
          { type: "choice", q: "You will study 1 hour today. Which plan uses the techniques best?", options: ["1 hour re-reading one chapter", "Review due flashcards, learn new terms explaining them in your words, then mixed math practice", "1 hour of videos", "Copy the notes again neatly"], answer: 1, why: "Recall + spacing (cards), Feynman (explain) and interleaving (mixed practice) in one session." },
        ],
        terms: [
          { term: "interleaving", definition: "Mixing different types of problems or topics in one study session.", translation: "práctica intercalada", example: "Interleaving helped him choose the right method in the exam." },
          { term: "worked example", definition: "A problem solved step by step, used to learn the method before practicing alone.", translation: "ejemplo resuelto", example: "Study the worked example, then try one yourself." },
        ],
      },
    ],
  }],
};
