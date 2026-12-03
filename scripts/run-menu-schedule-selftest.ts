/**
 * Self-test: disponibilidad por menu_schedule (sin DB ni UI).
 */
import {
  evaluateMenuSchedule,
  isTimeWithinRange,
  parseMenuSchedule,
  parseTimeToMinutes,
} from "../src/lib/menuSchedule.ts";

let failed = 0;

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error("FAIL:", msg);
    failed++;
  } else {
    console.log("ok:", msg);
  }
}

/** Date local: y, m(0-based), d, h, min — weekday via getDay(). */
function at(y: number, m: number, d: number, h: number, min: number): Date {
  return new Date(y, m, d, h, min, 0, 0);
}

console.log("\n=== menu_schedule self-test ===\n");

assert(parseMenuSchedule(null) === null, "null → null");
assert(parseMenuSchedule("") === null, "vacío → null");
assert(parseMenuSchedule("{") === null, "JSON roto → null");
assert(parseMenuSchedule('{"days":[],"from":"11:00","to":"15:00"}') === null, "días vacíos → null");
assert(parseMenuSchedule('{"days":[1],"from":"25:00","to":"15:00"}') === null, "hora inválida → null");

const ok = parseMenuSchedule('{"days":[1,2],"from":"11:00","to":"15:00"}');
assert(!!ok && ok.from === "11:00" && ok.to === "15:00", "parse OK");
assert(parseTimeToMinutes("11:00") === 11 * 60, "11:00 → minutos");
assert(parseTimeToMinutes("9:05") === 9 * 60 + 5, "9:05 acepta un dígito");

assert(isTimeWithinRange(11 * 60, 11 * 60, 15 * 60) === true, "borde from inclusivo");
assert(isTimeWithinRange(15 * 60, 11 * 60, 15 * 60) === false, "borde to exclusivo");
assert(isTimeWithinRange(14 * 60 + 59, 11 * 60, 15 * 60) === true, "1 min antes del cierre");
assert(isTimeWithinRange(12 * 60, 22 * 60, 2 * 60) === false, "cruzando medianoche: mediodía no");
assert(isTimeWithinRange(23 * 60, 22 * 60, 2 * 60) === true, "cruzando medianoche: 23:00 sí");
assert(isTimeWithinRange(1 * 60, 22 * 60, 2 * 60) === true, "cruzando medianoche: 01:00 sí");
assert(isTimeWithinRange(2 * 60, 22 * 60, 2 * 60) === false, "cruzando medianoche: 02:00 exclusive");
assert(isTimeWithinRange(12 * 60, 12 * 60, 12 * 60) === false, "from===to → nunca");

// Miércoles 2026-11-25 es miércoles = getDay() 3
const wedNoon = at(2026, 10, 25, 12, 0);
assert(wedNoon.getDay() === 3, "fixture miércoles");

const lunch = JSON.stringify({ days: [1, 2, 3, 4, 5], from: "11:00", to: "15:00" });
assert(evaluateMenuSchedule(lunch, wedNoon).available === true, "mié 12:00 dentro");
assert(evaluateMenuSchedule(lunch, at(2026, 10, 25, 10, 59)).available === false, "10:59 fuera");
assert(evaluateMenuSchedule(lunch, at(2026, 10, 25, 15, 0)).available === false, "15:00 exclusive");
assert(evaluateMenuSchedule(lunch, at(2026, 10, 22, 12, 0)).available === false, "domingo fuera de días");

const overnight = JSON.stringify({ days: [5], from: "22:00", to: "02:00" });
// Viernes 2026-11-27 = getDay 5; sábado 28 = 6
assert(at(2026, 10, 27, 23, 0).getDay() === 5, "fixture viernes");
assert(evaluateMenuSchedule(overnight, at(2026, 10, 27, 23, 30)).available === true, "vie 23:30 en overnight");
assert(evaluateMenuSchedule(overnight, at(2026, 10, 28, 1, 0)).available === true, "sáb 01:00 cuenta viernes (apertura)");
assert(evaluateMenuSchedule(overnight, at(2026, 10, 28, 2, 0)).available === false, "sáb 02:00 exclusive");
assert(evaluateMenuSchedule(overnight, at(2026, 10, 28, 23, 30)).available === false, "sáb noche sin día 6");

const bad = evaluateMenuSchedule('{"days":[1],"from":"xx","to":"15:00"}', wedNoon);
assert(bad.available === true && bad.invalid === true, "inválido no oculta");

const empty = evaluateMenuSchedule(null, wedNoon);
assert(empty.available === true && empty.scheduled === false, "sin schedule → vende");

if (failed) {
  console.error(`\n${failed} fallos\n`);
  process.exit(1);
}
console.log("\n=== menu_schedule OK ===\n");
