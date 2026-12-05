import { describe, expect, it } from 'vitest';
import { formatAmount, isBlank, trimText } from '../../src/model/java-text.js';

// Непомітні символи задано кодами, щоб їх було видно в тексті тесту
const NBSP = String.fromCodePoint(0xA0);
const EM_SPACE = String.fromCodePoint(0x2003);
const FIGURE_SPACE = String.fromCodePoint(0x2007);
const UNIT_SEPARATOR = String.fromCodePoint(0x1F);
const IDEOGRAPHIC_SPACE = String.fromCodePoint(0x3000);

describe('formatAmount як String.format(Locale.ROOT, "%.2f") у Java', () => {
    // Очікувані значення отримано запуском Java 21 (specs/005-typescript-port/research.md, R7)
    it.each([
        [150, '150.00'],
        [140, '140.00'],
        [1.005, '1.01'],
        [2.675, '2.68'],
        [0.125, '0.13'],
        [99.995, '100.00'],
        [1e-7, '0.00'],
        [123456.785, '123456.79'],
        [0.045, '0.05'],
        [12.5, '12.50'],
        [1.115, '1.12'],
        [8.345, '8.35'],
        [0.1, '0.10'],
        [1e21, '1000000000000000000000.00'],
        [1234567890123.455, '1234567890123.46'],
    ])('%s → %s', (value, expected) => {
        expect(formatAmount(value)).toBe(expected);
    });

    it('там, де toFixed(2) розходиться з Java, результат як у Java', () => {
        expect((1.005).toFixed(2)).toBe('1.00');
        expect(formatAmount(1.005)).toBe('1.01');
    });
});

describe('isBlank і trimText як String.isBlank() і String.trim() у Java', () => {
    it.each([
        ['  Борщ  ', false, 'Борщ'],
        [NBSP, false, NBSP],
        [NBSP + 'Борщ', false, NBSP + 'Борщ'],
        [EM_SPACE, true, EM_SPACE],
        [EM_SPACE + 'Борщ', false, EM_SPACE + 'Борщ'],
        ['\tБорщ\n', false, 'Борщ'],
        [FIGURE_SPACE, false, FIGURE_SPACE],
        [UNIT_SEPARATOR, true, ''],
        [IDEOGRAPHIC_SPACE, true, IDEOGRAPHIC_SPACE],
        ['', true, ''],
    ])('%j: isBlank=%s, trim=%j', (value, blank, trimmed) => {
        expect(isBlank(value)).toBe(blank);
        expect(trimText(value)).toBe(trimmed);
    });
});
