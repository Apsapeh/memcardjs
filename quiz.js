// var theme;
// var all_questions;
// var questions;
// var question_i = 0;
// var right_answers = [];
// var all_answ = [];
//
// var wrong_questions = [];
//
// document.addEventListener("DOMContentLoaded", async function () {
//     console.log("Hello");
//     theme = await getData("test.json");
//     console.log(theme);
//
//     all_questions = theme["questions"];
//
//     const params = new URLSearchParams(window.location.search);
//     const cardsCount = parseInt(params.get('count'), 10) || 10;
//     const safeCount = Math.max(1, Math.min(cardsCount, all_questions.length));
//
//     shuffle(all_questions);
//     questions = all_questions.slice(0, safeCount);
//
//     drawQuestion(0); 
// });
//
// async function getData(file) {
//   const url = "themes/" + file;
//   try {
//     const response = await fetch(url);
//     if (!response.ok) {
//       throw new Error(`Response status: ${response.status}`);
//     }
//
//     const result = await response.json();
//     // console.log(result);
//     return result;
//   } catch (error) {
//     console.error(error.message);
//   }
//     return {};
// }
//
// function drawQuestion(qi) {
//     quest = questions[qi];
//
//     const title = document.getElementById("question_title");
//     title.innerText = quest["question"];
//
//     const quest_count = document.getElementById("quest_count");
//     quest_count.innerText = (qi + 1) + " / " + (questions.length);
//
//     const answers_div = document.getElementById("question_answers");
//     answers_div.innerHTML = "";
//
//     right_answers = [];
//     all_answ = [];
//     quest["rightAnswers"].forEach(ra => { 
//         indiv = addAnswer(all_answ, ra);
//         right_answers.push(indiv);
//     }); 
//
//     quest["wrongAnswers"].forEach(wa => { 
//         indiv = addAnswer(all_answ, wa);
//     });
//
//     quest["randomWrongAnswers"].forEach(ra => {
//         var f = ra["from"];
//         var t = ra["to"];
//         console.log(`${f} ${t}`);
//         for (let i = 0; i < 5; ++i) {
//             var val = String(getRandomInt(f, t));
//             var it_has = false;
//             all_answ.forEach(element => {
//                 var in_t = element.innerText;
//                 if (in_t === val) {
//                     it_has = true;
//                     console.log(`${val}, ${in_t}`);
//                 }
//             });
//
//             if (it_has === false) {
//                 indiv = addAnswer(all_answ, val);
//                 break;
//             }
//         }
//     });
//
//     shuffle(all_answ);
//     all_answ.forEach(element => {
//        answers_div.appendChild(element); 
//     });
// }
//
// function onClickAnswer(indiv) {
//     quest = questions[question_i];
//     mode = quest["mode"];
//
//     if (mode == "s") {
//         all_answ.forEach(element => {
//
//         });
//     } else if (mode == "a") {
//
//     }
//
//     if (right_answers.includes(indiv)) {
//         indiv.className += " question_answ_right";
//     } else {
//         indiv.className += " question_answ_wrong";
//         right_answers.forEach(element => {
//            element.className += " question_answ_right"; 
//         });
//     }
// }
//
// function addAnswer(par, val) {
//     var indiv = document.createElement("div");
//     indiv.className = "question_answ";
//     indiv.innerText = val;
//     indiv.addEventListener("click", () => {
//         onClickAnswer(indiv);
//     });
//     par.push(indiv);
//     return indiv;
// }
//
// function shuffle(array) {
//   let currentIndex = array.length;
//
//   // While there remain elements to shuffle...
//   while (currentIndex != 0) {
//
//     // Pick a remaining element...
//     let randomIndex = Math.floor(Math.random() * currentIndex);
//     currentIndex--;
//
//     // And swap it with the current element.
//     [array[currentIndex], array[randomIndex]] = [
//       array[randomIndex], array[currentIndex]];
//   }
// }
//
// /**
//  * Returns a random number between min (inclusive) and max (exclusive)
//  */
// function getRandomArbitrary(min, max) {
//     return Math.random() * (max - min) + min;
// }
//
// /**
//  * Returns a random integer between min (inclusive) and max (inclusive).
//  * The value is no lower than min (or the next integer greater than min
//  * if min isn't an integer) and no greater than max (or the next integer
//  * lower than max if max isn't an integer).
//  * Using Math.round() will give you a non-uniform distribution!
//  */
// function getRandomInt(min, max) {
//     min = Math.ceil(min);
//     max = Math.floor(max);
//     return Math.floor(Math.random() * (max - min + 1)) + min;
// }


"use strict";

const THEMES_DIR = "themes/";
const DEFAULT_THEME = "test.json";
const DEFAULT_COUNT = 10;
const RANDOM_ATTEMPTS = 20;

const CLS = {
    answer: "question_answ",
    selected: "question_answ_selected",
    right: "question_answ_right",
    wrong: "question_answ_wrong",
    missed: "question_answ_missed",
};

const HINTS = {
    s: "Выберите один ответ",
    a: "Выберите все правильные ответы",
};

const dom = {};
let state;

document.addEventListener("DOMContentLoaded", init);

// ---------- инициализация ----------

async function init() {
    cacheDom();

    const params = new URLSearchParams(window.location.search);
    const theme = await loadTheme(params.get("theme") || DEFAULT_THEME);
    if (!theme) {
        dom.title.textContent = "Не удалось загрузить тему";
        return;
    }

    const count = parseInt(params.get("count"), 10) || DEFAULT_COUNT;
    startQuiz(theme.questions, count);
}

function cacheDom() {
    dom.title = document.getElementById("question_title");
    dom.counter = document.getElementById("quest_count");
    dom.answers = document.getElementById("question_answers");

    dom.hint = document.createElement("div");
    dom.hint.className = "question_hint";
    dom.answers.before(dom.hint);

    const controls = document.createElement("div");
    controls.className = "question_controls";
    dom.answers.after(controls);

    dom.checkBtn = makeButton(controls, "Проверить", submitAnswer);
    dom.nextBtn = makeButton(controls, "Дальше", nextQuestion);
    dom.retryBtn = makeButton(controls, "Повторить ошибки", () => {
        startQuiz(state.mistakes, state.mistakes.length);
    });
    dom.restartBtn = makeButton(controls, "Пройти заново", () => {
        startQuiz(state.pool, state.count);
    });
}

function makeButton(parent, text, onClick) {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.hidden = true;
    btn.addEventListener("click", onClick);
    parent.appendChild(btn);
    return btn;
}

async function loadTheme(file) {
    try {
        const response = await fetch(THEMES_DIR + file);
        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error(error.message);
        return null;
    }
}

// ---------- ход викторины ----------

function startQuiz(pool, count) {
    const size = Math.max(1, Math.min(count, pool.length));

    state = {
        pool,
        count: size,
        questions: shuffle([...pool]).slice(0, size),
        index: 0,
        score: 0,
        mistakes: [],
        options: [],
        selected: new Set(),
        answered: false,
    };

    renderQuestion();
}

function currentQuestion() {
    return state.questions[state.index];
}

function renderQuestion() {
    const question = currentQuestion();

    state.options = buildOptions(question);
    state.selected.clear();
    state.answered = false;

    dom.title.textContent = question.question;
    dom.counter.textContent = `${state.index + 1} / ${state.questions.length}`;
    dom.hint.textContent = HINTS[question.mode] ?? "";

    dom.answers.replaceChildren();
    for (const option of state.options) {
        option.el = createOptionElement(option);
        dom.answers.appendChild(option.el);
    }

    dom.checkBtn.hidden = question.mode !== "a";
    dom.nextBtn.hidden = true;
    dom.retryBtn.hidden = true;
    dom.restartBtn.hidden = true;
}

function buildOptions(question) {
    const options = [
        ...question.rightAnswers.map(text => ({ text, correct: true })),
        ...question.wrongAnswers.map(text => ({ text, correct: false })),
    ];

    const used = new Set(options.map(option => option.text));
    for (const range of question.randomWrongAnswers ?? []) {
        const text = pickUniqueNumber(range.from, range.to, used);
        if (text !== null) {
            used.add(text);
            options.push({ text, correct: false });
        }
    }

    return shuffle(options);
}

function pickUniqueNumber(from, to, used) {
    for (let i = 0; i < RANDOM_ATTEMPTS; i++) {
        const text = String(getRandomInt(from, to));
        if (!used.has(text)) {
            return text;
        }
    }
    return null;
}

function createOptionElement(option) {
    const el = document.createElement("div");
    el.className = CLS.answer;
    el.textContent = option.text;
    el.addEventListener("click", () => onOptionClick(option));
    return el;
}

// ---------- ответы ----------

function onOptionClick(option) {
    if (state.answered) {
        return;
    }

    if (currentQuestion().mode === "s") {
        state.selected.add(option);
        submitAnswer();
        return;
    }

    toggleSelection(option);
}

function toggleSelection(option) {
    const isSelected = !state.selected.has(option);
    if (isSelected) {
        state.selected.add(option);
    } else {
        state.selected.delete(option);
    }
    option.el.classList.toggle(CLS.selected, isSelected);
}

function submitAnswer() {
    if (state.answered) {
        return;
    }
    state.answered = true;

    let isCorrect = true;
    for (const option of state.options) {
        const chosen = state.selected.has(option);
        if (chosen !== option.correct) {
            isCorrect = false;
        }
        markOption(option, chosen);
    }

    if (isCorrect) {
        state.score++;
    } else {
        state.mistakes.push(currentQuestion());
    }

    dom.checkBtn.hidden = true;
    dom.nextBtn.hidden = false;
    dom.nextBtn.textContent =
        state.index === state.questions.length - 1 ? "Результат" : "Дальше";
}

function markOption(option, chosen) {
    const classes = option.el.classList;
    classes.remove(CLS.selected);

    if (option.correct) {
        classes.add(chosen ? CLS.right : CLS.missed);
    } else if (chosen) {
        classes.add(CLS.wrong);
    }
}

function nextQuestion() {
    if (state.index === state.questions.length - 1) {
        showResults();
        return;
    }
    state.index++;
    renderQuestion();
}

function showResults() {
    dom.title.textContent = "Готово!";
    dom.counter.textContent = "";
    dom.hint.textContent = "";
    dom.answers.textContent =
        `Правильно: ${state.score} из ${state.questions.length}`;

    dom.checkBtn.hidden = true;
    dom.nextBtn.hidden = true;
    dom.retryBtn.hidden = state.mistakes.length === 0;
    dom.restartBtn.hidden = false;
}

// ---------- утилиты ----------

/** Перемешивает массив на месте (Фишер — Йейтс) и возвращает его. */
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

/** Случайное целое от min до max включительно. */
function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
