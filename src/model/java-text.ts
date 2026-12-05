/**
 * Правила тексту й форматування сум, які мають збігатися з Java-версією.
 * Вбудовані trim(), \s і toFixed(2) JavaScript дають інший результат
 * (див. specs/005-typescript-port/research.md, R7), тому модель користується цими функціями.
 */

// Символи, для яких Java Character.isWhitespace() істинне: керівні U+0009–U+000D, U+001C–U+001F
// і пробіли Unicode, крім нерозривних U+00A0, U+2007, U+202F
const JAVA_WHITESPACE_ONLY = /^[\t\n\u{B}\f\r\u{1C}-\u{1F}\u{20}\u{1680}\u{2000}-\u{2006}\u{2008}-\u{200A}\u{2028}\u{2029}\u{205F}\u{3000}]*$/u;

/** Як String.isBlank() у Java: рядок порожній або складається лише з пробільних символів. */
export function isBlank(value: string): boolean {
    return JAVA_WHITESPACE_ONLY.test(value);
}

/** Як String.trim() у Java: відкидає по краях лише символи з кодами до U+0020. */
export function trimText(value: string): string {
    let start = 0;
    let end = value.length;
    while (start < end && value.charCodeAt(start) <= 0x20) {
        start++;
    }
    while (end > start && value.charCodeAt(end - 1) <= 0x20) {
        end--;
    }
    return value.slice(start, end);
}

/**
 * Як String.format(Locale.ROOT, "%.2f", value) у Java: найкоротший десятковий запис числа
 * округлюється до двох знаків за правилом «половина вгору», роздільник - крапка.
 */
export function formatAmount(value: number): string {
    if (!Number.isFinite(value)) {
        return String(value);
    }
    const sign = value < 0 ? '-' : '';
    const [integerPart, fractionPart] = splitDecimal(String(Math.abs(value)));
    const firstDigits = (fractionPart + '000').slice(0, 3);
    let cents = BigInt(integerPart + firstDigits.slice(0, 2));
    if (firstDigits[2] >= '5') {
        cents += 1n;
    }
    const digits = cents.toString().padStart(3, '0');
    return sign + digits.slice(0, -2) + '.' + digits.slice(-2);
}

// Розкладає запис числа (зокрема з експонентою, наприклад 1e+21 чи 1e-7) на цілу й дробову частини
function splitDecimal(text: string): [string, string] {
    const [mantissa, exponentText] = text.toLowerCase().split('e');
    const point = mantissa.indexOf('.');
    const digits = mantissa.replace('.', '');
    const pointPosition = (point === -1 ? mantissa.length : point) + Number(exponentText ?? 0);
    if (pointPosition <= 0) {
        return ['0', '0'.repeat(-pointPosition) + digits];
    }
    if (pointPosition >= digits.length) {
        return [digits + '0'.repeat(pointPosition - digits.length), ''];
    }
    return [digits.slice(0, pointPosition), digits.slice(pointPosition)];
}

/** Як Objects.requireNonNull у Java: TypeError (у Java - NullPointerException) з поясненням. */
export function requireNonNull<T>(value: T | null | undefined, message: string): T {
    if (value == null) {
        throw new TypeError(message);
    }
    return value;
}
