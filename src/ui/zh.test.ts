import { describe, expect, it } from 'vitest';
import type { PatternType } from '../scoring';
import { zh } from './zh';

describe('Chinese catalog', () => {
  it.each<[PatternType, string]>([
    ['TRICK_HAND', '詐糊'],
    ['CHICKEN_HAND', '雞糊'],
    ['SELF_PICK_WITHOUT_EXTRA_FAAN', '自摸'],
    ['PREVAILING_WIND', '圈風'],
    ['SEAT_WIND', '門風'],
    ['FLOWER_OF_OWN_WIND', '正花'],
    ['NO_FLOWERS', '無花'],
    ['SELF_PICK', '自摸'],
    ['WIN_FROM_WALL', '門前清'],
    ['WIN_BY_LAST_CATCH', '海底撈月'],
    ['ROBBING_KONG', '搶槓'],
    ['WIN_BY_KONG', '槓上自摸'],
    ['COMMON_HAND', '平糊'],
    ['MIXED_ORPHANS', '花么'],
    ['ONE_DRAGON', '三元牌刻子'],
    ['ALL_FLOWERS', '一檯花'],
    ['FLOWER_HANDS', '花糊'],
    ['ALL_IN_TRIPLETS', '對對糊'],
    ['MIXED_ONE_SUIT', '混一色'],
    ['SMALL_DRAGON', '小三元'],
    ['SMALL_WINDS', '小四喜'],
    ['GREAT_DRAGON', '大三元'],
    ['ALL_ONE_SUIT', '清一色'],
    ['GREAT_FLOWERS', '大花糊'],
    ['WIN_BY_DOUBLE_KONG', '槓上槓自摸'],
    ['SELF_TRIPLETS', '坎坎糊'],
    ['ALL_HONOR_TILES', '字一色'],
    ['NINE_GATES', '九子連環'],
    ['ORPHANS', '清么'],
    ['GREAT_WINDS', '大四喜'],
    ['THIRTEEN_ORPHANS', '十三么'],
    ['ALL_KONGS', '十八羅漢'],
  ])('names %s %s', (type, name) => {
    expect(zh.patterns[type]).toBe(name);
  });

  it('asks for two Kongs when Win by Double Kong has too few', () => {
    expect(zh.errors.winByDoubleKong).toBe('槓上槓自摸時翻面必需有最少兩組槓子');
  });
});
