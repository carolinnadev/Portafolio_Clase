// =====================================================
// 1. ELEMENTOS DEL DOM
// =====================================================

const matchForm = document.getElementById("matchForm");

const setupSection = document.getElementById("setupSection");
const scoreboardSection = document.getElementById("scoreboardSection");

const playerOneInput = document.getElementById("playerOne");
const playerTwoInput = document.getElementById("playerTwo");

const pointOneButton = document.getElementById("pointOneButton");
const pointTwoButton = document.getElementById("pointTwoButton");

const undoButton = document.getElementById("undoButton");
const resetButton = document.getElementById("resetButton");
const newMatchButton = document.getElementById("newMatchButton");
const finishMatchButton = document.getElementById("finishMatchButton");


// =====================================================
// 2. VARIABLES DEL PARTIDO
// =====================================================

let match = null;

// GUARDAR LOS ESTADOS ANTERIORES PARA CORREGIR PUNTOS

let history = [];

// PUNTUACIÓN TRADICIONAL DEL TENIS

const POINTS = [0, 15, 30, 40];

// VALIDAR NOMBRES: LETRAS, TILDES, Ñ Y ESPACIOS

const NAME_REGEX = /^[\p{L}]+(?:\s+[\p{L}]+)*$/u;


// =====================================================
// 3. VALIDACIÓN DE NOMBRES
// =====================================================

// COMPROBAR QUE EL NOMBRE SEA VÁLIDO

function isValidName(name) {

    return NAME_REGEX.test(name.trim());

}


// =====================================================
// 4. CONFIGURACIÓN INICIAL
// =====================================================

function createMatch(playerOne, playerTwo, format) {

    return {

        players: [playerOne, playerTwo],

        format: Number(format),

        sets: [0, 0],

        games: [0, 0],

        points: [0, 0],

        // JUGADOR QUE REALIZA EL SAQUE

        server: 0,

        // ESTADO DEL DESEMPATE

        tieBreak: false,

        tieBreakPoints: [0, 0],

        tieBreakFirstServer: null,

        // HISTORIAL DE SETS FINALIZADOS

        setsHistory: [],

        // ESTADO FINAL DEL PARTIDO

        finished: false,

        winner: null,

        // TIPO DE FINALIZACIÓN DEL PARTIDO

        finishReason: null

    };

}



// =====================================================
// 5. INICIAR PARTIDO
// =====================================================

matchForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const playerOne = playerOneInput.value.trim();
    const playerTwo = playerTwoInput.value.trim();

    const format = document.getElementById("matchFormat").value;


    // VALIDAR CAMPOS VACÍOS

    if (!playerOne || !playerTwo) {

        Swal.fire({

            icon: "warning",

            title: "Faltan jugadores",

            text: "Debes registrar los nombres de ambos jugadores.",

            confirmButtonText: "Entendido",

            confirmButtonColor: "#A855F7",

            background: "#191D33",

            color: "#FFFFFF"

        });

        return;

    }


    // IDENTIFICAR NOMBRES INVÁLIDOS

    const invalidPlayerOne = !isValidName(playerOne);
    const invalidPlayerTwo = !isValidName(playerTwo);


    // VALIDAR QUE SOLO SE INGRESEN LETRAS Y ESPACIOS

    if (invalidPlayerOne || invalidPlayerTwo) {

        const result = await Swal.fire({

            icon: "warning",

            title: "Nombre no válido",

            text: "Solo se permiten letras, tildes, la letra ñ y espacios. No puedes utilizar números ni símbolos.",

            confirmButtonText: "Corregir",

            confirmButtonColor: "#A855F7",

            background: "#191D33",

            color: "#FFFFFF"

        });


        // LIMPIAR NÚMEROS Y SÍMBOLOS AL PULSAR CORREGIR

        if (result.isConfirmed) {

            playerOneInput.value = playerOneInput.value.replace(
                /[^\p{L}\s]/gu,
                ""
            );

            playerTwoInput.value = playerTwoInput.value.replace(
                /[^\p{L}\s]/gu,
                ""
            );


            // ENFOCAR EL PRIMER CAMPO QUE NECESITA CORRECCIÓN

            if (invalidPlayerOne) {

                playerOneInput.focus();

            } else {

                playerTwoInput.focus();

            }

        }

        return;

    }


    // EVITAR NOMBRES REPETIDOS

    if (playerOne.toLowerCase() === playerTwo.toLowerCase()) {

        Swal.fire({

            icon: "warning",

            title: "Nombres repetidos",

            text: "Los dos jugadores deben tener nombres diferentes.",

            confirmButtonText: "Entendido",

            confirmButtonColor: "#A855F7",

            background: "#191D33",

            color: "#FFFFFF"

        });

        return;

    }


    // CREAR NUEVO PARTIDO

    match = createMatch(playerOne, playerTwo, format);

    history = [];

    setupSection.hidden = true;

    scoreboardSection.hidden = false;


    // ANIMACIÓN DE ENTRADA

    scoreboardSection.classList.add(
        "animate__animated",
        "animate__fadeInUp"
    );

    updateScoreboard();


    // CONFIRMAR INICIO

    Swal.fire({

        icon: "success",

        title: "¡Partido iniciado!",

        text: `${playerOne} vs ${playerTwo}`,

        confirmButtonText: "¡A jugar!",

        confirmButtonColor: "#A855F7",

        background: "#191D33",

        color: "#FFFFFF"

    });


    scoreboardSection.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

});


// =====================================================
// 6. REGISTRAR PUNTOS
// =====================================================

// JUGADOR 1

pointOneButton.addEventListener("click", function () {

    addPoint(0);

});


// JUGADOR 2

pointTwoButton.addEventListener("click", function () {

    addPoint(1);

});


// =====================================================
// 7. LÓGICA PRINCIPAL DE PUNTUACIÓN
// =====================================================

function addPoint(player) {

    if (!match || match.finished) return;


    // GUARDAR ESTADO ANTERIOR PARA PODER CORREGIRLO

    history.push(JSON.stringify(match));

    let setWinner = null;


    // COMPROBAR SI SE ESTÁ JUGANDO UN DESEMPATE

    if (match.tieBreak) {

        match.tieBreakPoints[player]++;

        const pointsOne = match.tieBreakPoints[0];

        const pointsTwo = match.tieBreakPoints[1];


        // GANAR DESEMPATE: MÍNIMO 7 PUNTOS Y DOS DE VENTAJA

        if (pointsOne >= 7 && pointsOne - pointsTwo >= 2) {

            setWinner = finishTieBreak(0);

        } else if (pointsTwo >= 7 && pointsTwo - pointsOne >= 2) {

            setWinner = finishTieBreak(1);

        }

    } else {

        // SUMAR PUNTO NORMAL

        match.points[player]++;

        const pointsOne = match.points[0];

        const pointsTwo = match.points[1];


        // COMPROBAR SI SE GANÓ EL JUEGO

        if (
            match.points[player] >= 4 &&
            match.points[player] - match.points[1 - player] >= 2
        ) {

            setWinner = finishGame(player);

        }

    }


    // ACTUALIZAR MARCADOR

    updateScoreboard();


    // NOTIFICAR SET GANADO

    if (setWinner !== null && !match.finished) {

        showSetWinner(setWinner);

    }


    // COMPROBAR FINAL DEL PARTIDO

    if (match.finished) {

        showMatchWinner();

    }

}


// =====================================================
// 8. FINALIZAR JUEGO
// =====================================================

function finishGame(winner) {

    // SUMAR UN JUEGO AL GANADOR

    match.games[winner]++;


    // REINICIAR PUNTOS

    match.points = [0, 0];


    // CAMBIAR TURNO DE SAQUE

    match.server = 1 - match.server;

    const gamesOne = match.games[0];

    const gamesTwo = match.games[1];


    // COMPROBAR SI SE GANÓ EL SET

    if (
        match.games[winner] >= 6 &&
        match.games[winner] - match.games[1 - winner] >= 2
    ) {

        return finishSet(winner, null);

    }


    // COMPROBAR SI SE LLEGÓ A 6 - 6

    if (gamesOne === 6 && gamesTwo === 6) {

        startTieBreak();

    }

    return null;

}


// =====================================================
// 9. INICIAR DESEMPATE
// =====================================================

function startTieBreak() {

    match.tieBreak = true;

    match.tieBreakPoints = [0, 0];


    // EL JUGADOR QUE DEBÍA SACAR EN EL SIGUIENTE JUEGO
    // REALIZA EL PRIMER SAQUE DEL DESEMPATE

    match.tieBreakFirstServer = match.server;

}


// =====================================================
// 10. FINALIZAR DESEMPATE
// =====================================================

function finishTieBreak(winner) {

    const tieBreakScore = [...match.tieBreakPoints];


    // EL GANADOR OBTIENE EL SET 7 - 6

    match.games[winner] = 7;


    // AL TERMINAR EL DESEMPATE SACA QUIEN RECIBIÓ
    // EL PRIMER PUNTO DEL DESEMPATE

    match.server = 1 - match.tieBreakFirstServer;

    match.tieBreak = false;

    return finishSet(winner, tieBreakScore);

}


// =====================================================
// 11. FINALIZAR SET
// =====================================================

function finishSet(winner, tieBreakScore) {

    // GUARDAR RESULTADO DEL SET

    match.setsHistory.push({

        setNumber: match.setsHistory.length + 1,

        score: [...match.games],

        tieBreakScore: tieBreakScore

    });


    // SUMAR SET AL GANADOR

    match.sets[winner]++;


    // COMPROBAR CUÁNTOS SETS SE NECESITAN PARA GANAR

    const requiredSets = Math.ceil(match.format / 2);

    if (match.sets[winner] === requiredSets) {

        match.finished = true;

        match.winner = winner;

        match.finishReason = "normal";

        return winner;

    }


    // PREPARAR SIGUIENTE SET

    match.games = [0, 0];

    match.points = [0, 0];

    match.tieBreakPoints = [0, 0];

    match.tieBreakFirstServer = null;

    return winner;

}


// =====================================================
// 12. OBTENER PUNTUACIÓN ACTUAL
// =====================================================

function getPointLabel(player) {

    // DURANTE EL DESEMPATE SE MUESTRAN PUNTOS NUMÉRICOS

    if (match.tieBreak) {

        return match.tieBreakPoints[player];

    }

    const pointsOne = match.points[0];

    const pointsTwo = match.points[1];


    // IGUALES

    if (
        pointsOne >= 3 &&
        pointsTwo >= 3 &&
        pointsOne === pointsTwo
    ) {

        return "IGUALES";

    }


    // VENTAJA DEL JUGADOR 1

    if (pointsOne >= 4 && pointsOne > pointsTwo) {

        return player === 0 ? "VENTAJA" : "40";

    }


    // VENTAJA DEL JUGADOR 2

    if (pointsTwo >= 4 && pointsTwo > pointsOne) {

        return player === 1 ? "VENTAJA" : "40";

    }


    return POINTS[match.points[player]];

}


// =====================================================
// 13. OBTENER JUGADOR QUE SACA
// =====================================================

function getCurrentServer() {

    // PARTIDO NORMAL

    if (!match.tieBreak) {

        return match.server;

    }


    // DURANTE EL DESEMPATE

    const totalPoints =
        match.tieBreakPoints[0] + match.tieBreakPoints[1];

    const firstServer = match.tieBreakFirstServer;

    if (totalPoints === 0) {

        return firstServer;

    }

    const servingBlock = Math.floor((totalPoints - 1) / 2);

    if (servingBlock % 2 === 0) {

        return 1 - firstServer;

    }

    return firstServer;

}


// =====================================================
// 14. ACTUALIZAR MARCADOR
// =====================================================

function updateScoreboard() {

    if (!match) return;


    // NOMBRES

    document.getElementById("playerOneName").textContent = match.players[0];

    document.getElementById("playerTwoName").textContent = match.players[1];


    // SETS

    document.getElementById("playerOneSets").textContent = match.sets[0];

    document.getElementById("playerTwoSets").textContent = match.sets[1];


    // JUEGOS

    document.getElementById("playerOneGames").textContent = match.games[0];

    document.getElementById("playerTwoGames").textContent = match.games[1];


    // PUNTOS

    document.getElementById("playerOnePoints").textContent = getPointLabel(0);

    document.getElementById("playerTwoPoints").textContent = getPointLabel(1);


    // TURNO DE SAQUE

    const currentServer = getCurrentServer();

    document.getElementById("serveOne").classList.toggle(
        "serving",
        currentServer === 0
    );

    document.getElementById("serveTwo").classList.toggle(
        "serving",
        currentServer === 1
    );


    // RESALTAR JUGADOR QUE SACA

    document.getElementById("playerOneRow").classList.toggle(
        "active-player",
        currentServer === 0
    );

    document.getElementById("playerTwoRow").classList.toggle(
        "active-player",
        currentServer === 1
    );


    // NOMBRES EN LOS BOTONES

    pointOneButton.textContent =
        `+ PUNTO ${match.players[0].toUpperCase()}`;

    pointTwoButton.textContent =
        `+ PUNTO ${match.players[1].toUpperCase()}`;


    // HISTORIAL

    updateSetsHistory();


    // ESTADO DE LOS BOTONES

    pointOneButton.disabled = match.finished;

    pointTwoButton.disabled = match.finished;

    undoButton.disabled = history.length === 0;

    finishMatchButton.disabled = match.finished;


    // ESTADO DEL PARTIDO

    const liveIndicator = document.querySelector(".live-indicator");

    liveIndicator.replaceChildren();

    if (match.finished) {

        liveIndicator.textContent = "✓ PARTIDO FINALIZADO";

        liveIndicator.style.color = "#34D399";

    } else if (match.tieBreak) {

        liveIndicator.textContent = "DESEMPATE";

        liveIndicator.style.color = "#38BDF8";

    } else {

        const statusDot = document.createElement("span");

        statusDot.classList.add("status-dot");

        statusDot.setAttribute("aria-hidden", "true");

        liveIndicator.appendChild(statusDot);

        liveIndicator.appendChild(
            document.createTextNode(" EN JUEGO")
        );

        liveIndicator.style.color = "#34D399";

    }


    // ANIMAR PUNTUACIÓN

    animatePoints();

}


// =====================================================
// 15. HISTORIAL DE SETS
// =====================================================

function updateSetsHistory() {

    const container = document.getElementById("setsHistory");

    container.replaceChildren();


    // MENSAJE CUANDO NO HAY SETS FINALIZADOS

    if (match.setsHistory.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "El partido todavía no tiene sets finalizados.";

        container.appendChild(message);

        return;

    }


    // MOSTRAR CADA SET

    match.setsHistory.forEach(function (set) {

        const item = document.createElement("div");

        item.classList.add("set-history-item");

        const title = document.createElement("span");

        title.textContent = `SET ${set.setNumber}`;

        const result = document.createElement("strong");

        result.textContent =
            `${set.score[0]} - ${set.score[1]}`;


        // MOSTRAR RESULTADO DEL DESEMPATE

        if (set.tieBreakScore) {

            result.textContent +=
                ` (DESEMPATE ${set.tieBreakScore[0]}-${set.tieBreakScore[1]})`;

        }

        item.appendChild(title);

        item.appendChild(result);

        container.appendChild(item);

    });

}


// =====================================================
// 16. ANIMACIONES DE PUNTUACIÓN
// =====================================================

function animatePoints() {

    const pointsOne = document.getElementById("playerOnePoints");

    const pointsTwo = document.getElementById("playerTwoPoints");

    [pointsOne, pointsTwo].forEach(function (element) {

        element.classList.remove(
            "animate__animated",
            "animate__pulse"
        );


        // REINICIAR ANIMACIÓN

        void element.offsetWidth;

        element.classList.add(
            "animate__animated",
            "animate__pulse"
        );

    });

}


// =====================================================
// 17. ALERTA DE SET GANADO
// =====================================================

function showSetWinner(winner) {

    Swal.fire({

        toast: true,

        position: "top-end",

        icon: "success",

        title: `${match.players[winner]} ganó el set`,

        showConfirmButton: false,

        timer: 2500,

        timerProgressBar: true,

        background: "#191D33",

        color: "#FFFFFF"

    });

}


// =====================================================
// 18. ALERTA DE PARTIDO GANADO
// =====================================================

function showMatchWinner() {

    const winnerName = match.players[match.winner];

    const finalScore = `${match.sets[0]} - ${match.sets[1]}`;

    Swal.fire({

        title: "¡TENEMOS UN GANADOR!",

        html: `
            <div style="padding: 15px 0;">

                <div style="font-size: 55px; margin-bottom: 15px;">
                    🏆
                </div>

                <h2 style="color: #A855F7; margin-bottom: 12px;">
                    ${escapeHTML(winnerName)}
                </h2>

                <p style="color: #9298B5;">
                    ¡Ha ganado el partido!
                </p>

                <div style="
                    margin-top: 20px;
                    padding: 15px;
                    background: #111426;
                    border-radius: 10px;
                ">

                    <span style="color: #9298B5;">
                        RESULTADO FINAL
                    </span>

                    <h2 style="color: white; margin-top: 8px;">
                        ${finalScore}
                    </h2>

                </div>

            </div>
        `,

        confirmButtonText: "¡Excelente partido!",

        confirmButtonColor: "#A855F7",

        background: "#191D33",

        color: "#FFFFFF",

        allowOutsideClick: false,

        showClass: {
            popup: "animate__animated animate__zoomIn"
        },

        hideClass: {
            popup: "animate__animated animate__fadeOut"
        }

    });

}


// =====================================================
// 19. PROTEGER TEXTO HTML
// =====================================================

function escapeHTML(text) {

    const element = document.createElement("div");

    element.textContent = text;

    return element.innerHTML;

}


// =====================================================
// 20. CORREGIR ÚLTIMO PUNTO
// =====================================================

undoButton.addEventListener("click", function () {

    if (history.length === 0) return;


    // RECUPERAR ESTADO ANTERIOR

    match = JSON.parse(history.pop());

    updateScoreboard();


    // CONFIRMAR CORRECCIÓN

    Swal.fire({

        toast: true,

        position: "top-end",

        icon: "info",

        title: "Último punto corregido",

        showConfirmButton: false,

        timer: 1800,

        background: "#191D33",

        color: "#FFFFFF"

    });

});


// =====================================================
// 21. TERMINAR PARTIDO ANTICIPADAMENTE
// =====================================================

finishMatchButton.addEventListener("click", finishMatchEarly);


async function finishMatchEarly() {

    if (!match || match.finished) return;


    // CONFIRMAR LA ACCIÓN

    const confirmation = await Swal.fire({

        title: "¿Terminar el partido?",

        text: "El partido finalizará con el marcador que tiene actualmente.",

        icon: "warning",

        showCancelButton: true,

        confirmButtonText: "Sí, terminar",

        cancelButtonText: "Continuar jugando",

        confirmButtonColor: "#A855F7",

        cancelButtonColor: "#41445A",

        background: "#191D33",

        color: "#FFFFFF"

    });

    if (!confirmation.isConfirmed) return;


    // COMPARAR PRIMERO LOS SETS

    let winner = null;

    if (match.sets[0] > match.sets[1]) {

        winner = 0;

    } else if (match.sets[1] > match.sets[0]) {

        winner = 1;

    } else {

        // SI LOS SETS ESTÁN IGUALADOS, COMPARAR LOS JUEGOS

        if (match.games[0] > match.games[1]) {

            winner = 0;

        } else if (match.games[1] > match.games[0]) {

            winner = 1;

        }

    }


    // MARCAR EL PARTIDO COMO FINALIZADO

    match.finished = true;

    match.winner = winner;

    match.finishReason = "manual";


    // ACTUALIZAR INTERFAZ

    updateScoreboard();


    // RESULTADOS ACTUALES

    const setsScore = `${match.sets[0]} - ${match.sets[1]}`;

    const gamesScore = `${match.games[0]} - ${match.games[1]}`;


    // MOSTRAR RESULTADO SI HAY UN GANADOR

    if (winner !== null) {

        Swal.fire({

            title: "Partido finalizado",

            html: `
                <div style="padding: 15px 0;">

                    <div style="font-size: 48px; margin-bottom: 15px;">
                        🏆
                    </div>

                    <h2 style="color: #A855F7; margin-bottom: 12px;">
                        ${escapeHTML(match.players[winner])}
                    </h2>

                    <p style="color: #9298B5;">
                        Va ganando el partido al momento de finalizarlo.
                    </p>

                    <div style="
                        margin-top: 20px;
                        padding: 15px;
                        background: #111426;
                        border-radius: 10px;
                    ">

                        <p style="color: #9298B5;">
                            SETS
                        </p>

                        <h2 style="color: white; margin: 5px 0 15px;">
                            ${setsScore}
                        </h2>

                        <p style="color: #9298B5;">
                            JUEGOS DEL SET ACTUAL
                        </p>

                        <h2 style="color: white; margin-top: 5px;">
                            ${gamesScore}
                        </h2>

                    </div>

                </div>
            `,

            confirmButtonText: "Aceptar",

            confirmButtonColor: "#A855F7",

            background: "#191D33",

            color: "#FFFFFF",

            allowOutsideClick: false

        });

    } else {

        // SI SETS Y JUEGOS ESTÁN IGUALADOS, NO HAY GANADOR

        Swal.fire({

            title: "Partido finalizado",

            html: `
                <div style="padding: 15px 0;">

                    <div style="font-size: 48px; margin-bottom: 15px;">
                        🤝
                    </div>

                    <h2 style="color: #38BDF8; margin-bottom: 12px;">
                        ¡Partido empatado!
                    </h2>

                    <p style="color: #9298B5;">
                        Ambos jugadores tienen el mismo resultado
                        al momento de finalizar el partido.
                    </p>

                    <div style="
                        margin-top: 20px;
                        padding: 15px;
                        background: #111426;
                        border-radius: 10px;
                    ">

                        <p style="color: #9298B5;">
                            SETS
                        </p>

                        <h2 style="color: white; margin: 5px 0 15px;">
                            ${setsScore}
                        </h2>

                        <p style="color: #9298B5;">
                            JUEGOS DEL SET ACTUAL
                        </p>

                        <h2 style="color: white; margin-top: 5px;">
                            ${gamesScore}
                        </h2>

                    </div>

                </div>
            `,

            confirmButtonText: "Aceptar",

            confirmButtonColor: "#A855F7",

            background: "#191D33",

            color: "#FFFFFF",

            allowOutsideClick: false

        });

    }

}


// =====================================================
// 22. REINICIAR PARTIDO
// =====================================================

resetButton.addEventListener("click", async function () {

    if (!match) return;

    const result = await Swal.fire({

        title: "¿Reiniciar partido?",

        text: "Se perderán el marcador y el historial actual.",

        icon: "warning",

        showCancelButton: true,

        confirmButtonText: "Sí, reiniciar",

        cancelButtonText: "Cancelar",

        confirmButtonColor: "#A855F7",

        cancelButtonColor: "#41445A",

        background: "#191D33",

        color: "#FFFFFF"

    });

    if (!result.isConfirmed) return;


    // CONSERVAR JUGADORES Y MODALIDAD

    match = createMatch(
        match.players[0],
        match.players[1],
        match.format
    );

    history = [];

    updateScoreboard();


    // CONFIRMAR REINICIO

    await Swal.fire({

        icon: "success",

        title: "Partido reiniciado",

        text: "El marcador vuelve a cero.",

        confirmButtonText: "Aceptar",

        confirmButtonColor: "#A855F7",

        background: "#191D33",

        color: "#FFFFFF"

    });

});


// =====================================================
// 23. NUEVO PARTIDO
// =====================================================

newMatchButton.addEventListener("click", async function () {

    const result = await Swal.fire({

        title: "¿Crear otro partido?",

        text: "Volverás al formulario de registro.",

        icon: "question",

        showCancelButton: true,

        confirmButtonText: "Nuevo partido",

        cancelButtonText: "Continuar aquí",

        confirmButtonColor: "#A855F7",

        cancelButtonColor: "#41445A",

        background: "#191D33",

        color: "#FFFFFF"

    });

    if (!result.isConfirmed) return;


    // ELIMINAR PARTIDO ACTUAL

    match = null;

    history = [];


    // VOLVER AL FORMULARIO

    scoreboardSection.hidden = true;

    setupSection.hidden = false;

    matchForm.reset();


    // QUITAR ANIMACIONES ANTERIORES

    scoreboardSection.classList.remove(
        "animate__animated",
        "animate__fadeInUp"
    );


    // REGRESAR AL INICIO

    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

});