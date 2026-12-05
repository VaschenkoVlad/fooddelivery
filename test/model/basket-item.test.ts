import { describe, expect, it } from 'vitest';
import { BasketItem } from '../../src/model/basket-item.js';

const NBSP = String.fromCodePoint(0xA0);

describe('BasketItem: правила R1–R3 у конструкторі (К2)', () => {
    it('створює позицію й відкидає пробіли по краях назви', () => {
        const item = new BasketItem('  Борщ український  ', 2, 150);
        expect(item.dishName).toBe('Борщ український');
        expect(item.quantity).toBe(2);
        expect(item.unitPrice).toBe(150);
    });

    it.each(['', '   ', '\t\n'])('R1: назва %j відхиляється', name => {
        expect(() => new BasketItem(name, 1, 150)).toThrow(new RangeError('Назва страви не може бути порожньою.'));
    });

    it('R1: нерозривний пробіл, як і в Java, не вважається порожньою назвою', () => {
        expect(new BasketItem(NBSP, 1, 150).dishName).toBe(NBSP);
    });

    it.each([0, -1, 2.5, Number.NaN])('R2: кількість %s відхиляється', quantity => {
        expect(() => new BasketItem('Борщ', quantity, 150))
            .toThrow(new RangeError('Кількість має бути цілим числом, більшим за 0.'));
    });

    it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY])('R3: ціна %s відхиляється', price => {
        expect(() => new BasketItem('Борщ', 1, price))
            .toThrow(new RangeError('Ціна одиниці має бути числом, більшим за 0.'));
    });

    it('правила перевіряються в порядку R1, R2, R3', () => {
        expect(() => new BasketItem('', 0, 0)).toThrow('Назва страви не може бути порожньою.');
        expect(() => new BasketItem('Борщ', 0, 0)).toThrow('Кількість має бути цілим числом, більшим за 0.');
    });
});
