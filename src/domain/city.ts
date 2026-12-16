import type { Memory } from "./memory.ts";

export const PLACES = [
  "the record shop", "the florist", "the cinema", "the bakery", "the bookshop",
  "the café", "the photo studio", "the atelier", "the hotel",
] as const;

// Street coordinates are in the same 1800 × 1000 space as the paintings.
// These addresses are permanent. Shared memories refer to them by index.
export const TOP_ROWS = [540, 462, 540, 618, 540, 462, 540, 462, 540] as const;
export const WINDOWS = TOP_ROWS.flatMap((top, house) =>
  Array.from({ length: 3 * (1 + (696 - top) / 78) }, (_, index) => ({
    x: house * 200 + 38 + (index % 3) * 62,
    y: top + Math.floor(index / 3) * 78,
    house,
  })),
);

export function address(slot: number) {
  return `No. ${String(slot + 1).padStart(2, "0")} · Above ${PLACES[WINDOWS[slot].house]}`;
}

// Original miniature stories. The reader labels them as fiction.
export const STORIES: readonly Memory[] = [
  { slot: 1, color: "yellow", author: "Sol", date: "1998-06-15", text: "The record skipped in the same place every time. We put a little jump in our dance for it." },
  { slot: 3, color: "orange", author: "Ana", date: "2019-02-13", text: "The guy downstairs paid the rent in piano lessons for a year. I still play the first song whenever I move somewhere new." },
  { slot: 8, color: "cyan", author: "Ivo", date: "2010-10-25", text: "We taped the rain for our first album. If you turn the volume all the way up you can hear Mum calling us in for dinner." },
  { slot: 9, color: "orange", author: "Faye", date: "2008-05-09", text: "At closing time the florist used to hand me all the broken stems. Our kitchen was a garden of tiny jam jars." },
  { slot: 14, color: "yellow", author: "Theo", date: "2021-08-20", text: "The first thing I grew on this balcony was a single pea. We split it." },
  { slot: 16, color: "pink", author: "Ada", date: "1983-07-12", text: "When he came to pick me up, he gave a bunch of flowers to my grandmother first. She clutched them through the whole of dinner." },
  { slot: 18, color: "yellow", author: "Jules", date: "2015-03-19", text: "Every spring the swallows come back to the same corner above my window. This morning I heard them arguing over a bit of string." },
  { slot: 23, color: "yellow", author: "Cam", date: "1996-11-02", text: "You could hear the movie through the floorboards. We’d lie there with our ears on the rug and invent the pictures." },
  { slot: 24, color: "violet", author: "Noa", date: "2023-02-10", text: "I finally went to the movies alone. Best seat in the house. Both armrests." },
  { slot: 28, color: "orange", author: "Nell", date: "1974-04-04", text: "On the night shift he let me switch on the marquee. One letter at a time, the whole street turned red." },
  { slot: 30, color: "yellow", author: "Alma", date: "2017-12-24", text: "Our oven broke halfway through Christmas Eve. The baker had already locked up, but he took one look at our trays and found his keys." },
  { slot: 35, color: "green", author: "Pip", date: "2022-01-18", text: "A brown paper bag arrived at the end of a string from upstairs. It held a warm roll and a note asking to borrow the drill." },
  { slot: 36, color: "orange", author: "Rae", date: "1995-09-11", text: "My first library card had my name on it in my own handwriting. I made the R so big there was hardly any space for the rest." },
  { slot: 40, color: "yellow", author: "Eli", date: "2006-11-03", text: "I found a shopping list in a secondhand book. Bread, lemons, two train tickets, a very good pen. I still use it as my bookmark." },
  { slot: 42, color: "pink", author: "Lina", date: "2024-06-30", text: "Tonight she read the whole page to me. I waited until she fell asleep to call my dad and tell him." },
  { slot: 44, color: "yellow", author: "Bruno", date: "2018-08-22", text: "For six summers they kept a stool by the art books for me. Today I saw a kid standing on it, reading the book I drew." },
  { slot: 46, color: "cyan", author: "Mika", date: "2004-10-12", text: "We were too broke for a table so we ate off the windowsill. Soup for two with the best view in the city." },
  { slot: 48, color: "orange", author: "Lou", date: "2020-03-27", text: "He’d lift his coffee cup from the opposite bank every morning at eight. One day I saw him at the market and we both raised an empty hand." },
  { slot: 53, color: "yellow", author: "June", date: "2011-07-06", text: "We got caught in the rain after our last exam. Someone in the café handed us six tea towels and sent us on our way like a tiny parade." },
  { slot: 55, color: "yellow", author: "Niko", date: "2024-02-22", text: "The first morning after I quit my job, I sat here and watched a whole loaf of bread get delivered, sliced and sold." },
  { slot: 59, color: "yellow", author: "Kit", date: "1990-08-16", text: "On the back of every photo Grandma wrote the names of everyone in it, including the dog." },
  { slot: 61, color: "pink", author: "Mara", date: "2016-01-11", text: "The camera timer was too short. In every single family portrait Dad is still running into the frame." },
  { slot: 63, color: "orange", author: "Em", date: "2022-09-17", text: "I developed an old roll from a thrift shop camera. Twenty-four pictures of the same orange cat getting bigger." },
  { slot: 66, color: "yellow", author: "Jay", date: "2023-12-01", text: "The first painting I ever sold is visible from my kitchen. Sometimes I catch the new owner straightening it." },
  { slot: 71, color: "green", author: "Inès", date: "1985-06-21", text: "My sister sewed pockets into my wedding dress. I carried two mints, a key and the three lines I was afraid I’d forget." },
  { slot: 73, color: "orange", author: "Wren", date: "2014-04-03", text: "He drew moustaches on our reflections in the steam on the glass. They reappeared every time I boiled the kettle." },
  { slot: 77, color: "yellow", author: "Tom", date: "2019-05-31", text: "After forty years in the same workshop my grandfather still kept the first crooked chair he made. It held all his coats." },
  { slot: 79, color: "violet", author: "Finn", date: "2000-01-01", text: "When the fireworks ended, one little boy on the bridge kept clapping. Then all the windows joined in." },
  { slot: 81, color: "yellow", author: "Val", date: "2017-07-13", text: "On our first night here, the desk clerk unfolded a map and circled the only place still serving noodles. We ate there every night." },
  { slot: 86, color: "orange", author: "Sam", date: "2021-11-05", text: "On my last shift I found a paper boat in the lost-and-found drawer. At sunrise I slipped it into the canal." },
];

export function sameMemory(a: Memory, b: Memory) {
  return a.text === b.text && a.author === b.author && a.color === b.color && a.date === b.date;
}

export function nearestVacancy(occupied: ReadonlyMap<number, Memory>, x: number, y = 580) {
  let slot: number | null = null;
  let distance = Infinity;
  WINDOWS.forEach((point, index) => {
    const d = (point.x - x) ** 2 + (point.y - y) ** 2;
    if (d < distance && !occupied.has(index)) {
      slot = index;
      distance = d;
    }
  });
  return slot;
}
